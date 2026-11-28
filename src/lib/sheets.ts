import {
  Database,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductCategory,
} from '@/types';
import { ensureDatabase, mutateDatabase } from './db';
import crypto from 'node:crypto';

const VALID_CATEGORIES: ProductCategory[] = [
  'JEWELLERY',
  'BANGLES',
  'EARRINGS',
  'NECKLACES',
  'RINGS',
  'HOME_DECOR',
  'CANDLES',
  'VASES',
  'WALL_ART',
  'TABLESCAPE',
];

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'PENDING_PAYMENT',
  'PAID',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
];

const VALID_PAYMENT_STATUSES: PaymentStatus[] = [
  'PENDING',
  'PAID',
  'FAILED',
  'REFUNDED',
];

function slugifyLocal(input: string): string {
  return input
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * Ready-to-paste 2-Way Google Apps Script for automatic 24/7 Order Push + Site Pull
 */
export const BIDIRECTIONAL_APPS_SCRIPT = `function ensureTabs(ss) {
  var orders = ss.getSheetByName('Orders') || ss.insertSheet('Orders');
  if (orders.getLastRow() === 0) {
    orders.appendRow([
      'Order #', 'Date Placed (IST)', 'Status', 'Payment Status', 'Payment Method',
      'Customer Name', 'Phone', 'Email', 'Items Summary', 'Subtotal (₹)',
      'Discount (₹)', 'Shipping Fee (₹)', 'Total Amount (₹)', 'Courier',
      'Tracking Number', 'Delivery Address', 'Customer Notes', 'Admin Notes'
    ]);
  }
  var inv = ss.getSheetByName('Products & Inventory') || ss.insertSheet('Products & Inventory');
  if (inv.getLastRow() === 0) {
    inv.appendRow([
      'Product ID', 'Product Name', 'Category', 'Sub Category', 'Price (₹)',
      'Compare Price (₹)', 'Cost Price (₹)', 'Stock Count', 'Anti-Tarnish',
      'New Arrival', 'Bestseller', 'Active in Store', 'Material / Finish', 'Short Description'
    ]);
  }
  return { orders: orders, inv: inv };
}

function doGet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tabs = ensureTabs(ss);
  return ContentService.createTextOutput(JSON.stringify({
    ok: true,
    orders: tabs.orders.getDataRange().getValues(),
    inventory: tabs.inv.getDataRange().getValues()
  })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var tabs = ensureTabs(ss);
    var data = JSON.parse(e.postData.contents);

    if (data.action === 'sync_inventory' && Array.isArray(data.rows)) {
      tabs.inv.clearContents();
      tabs.inv.getRange(1, 1, data.rows.length, data.rows[0].length).setValues(data.rows);
      return ContentService.createTextOutput(JSON.stringify({ status: 'success' })).setMimeType(ContentService.MimeType.JSON);
    }

    var row = [
      data.order_number, data.created_at, data.order_status || 'PAID',
      data.payment_status, data.payment_method, data.customer_name,
      "'" + data.customer_phone, data.customer_email || '', data.items,
      data.subtotal, data.discount_amount, data.shipping_fee, data.total_amount,
      data.courier || '', data.tracking_number || '', data.shipping_address,
      data.notes || '', data.admin_notes || ''
    ];

    // Upsert by Order # so status/tracking updates modify existing row
    var values = tabs.orders.getDataRange().getValues();
    var foundRow = -1;
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0]).trim() === String(data.order_number).trim()) {
        foundRow = i + 1;
        break;
      }
    }
    if (foundRow > 0) {
      tabs.orders.getRange(foundRow, 1, 1, row.length).setValues([row]);
    } else {
      tabs.orders.appendRow(row);
    }

    return ContentService.createTextOutput(JSON.stringify({ status: 'success' })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: String(err) })).setMimeType(ContentService.MimeType.JSON);
  }
}`;

/**
 * Automatically pushes new OR updated orders to Google Sheets via Webhook.
 */
export async function syncOrderToGoogleSheets(
  order: Order,
  webhookUrl?: string,
): Promise<boolean> {
  const url = (webhookUrl || process.env.GOOGLE_SHEETS_WEBHOOK_URL || '').trim();
  if (!url || !url.startsWith('http')) {
    return false;
  }

  try {
    const itemsSummary = order.items
      .map((i) => `${i.name} (Qty: ${i.qty}) - ₹${i.total}`)
      .join(' | ');

    const address = [
      order.shipping_address?.line1,
      order.shipping_address?.line2,
      order.shipping_address?.city,
      order.shipping_address?.state,
      order.shipping_address?.pincode,
      order.shipping_address?.country,
    ]
      .filter(Boolean)
      .join(', ');

    const payload = {
      action: 'upsert_order',
      order_number: order.order_number,
      created_at: new Date(order.created_at).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
      }),
      order_status: order.status,
      payment_status: order.payment_status,
      payment_method: order.payment_method,
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      customer_email: order.customer_email || '',
      items: itemsSummary,
      subtotal: order.subtotal,
      discount_amount: order.discount_amount,
      discount_code: order.discount_code || '',
      shipping_fee: order.shipping_fee,
      total_amount: order.total_amount,
      courier: order.courier || '',
      tracking_number: order.tracking_number || '',
      shipping_address: address,
      notes: order.notes || '',
      admin_notes: order.admin_notes || '',
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });
    return res.ok;
  } catch (err) {
    console.error('Google Sheets order webhook warning:', err);
    return false;
  }
}

/**
 * Pushes full product inventory table to the Apps Script Webhook if configured.
 */
export async function pushInventoryToWebhook(
  products: Product[],
  webhookUrl?: string,
): Promise<boolean> {
  const url = (webhookUrl || process.env.GOOGLE_SHEETS_WEBHOOK_URL || '').trim();
  if (!url || !url.startsWith('http')) return false;

  const headers = [
    'Product ID',
    'Product Name',
    'Category',
    'Sub Category',
    'Price (₹)',
    'Compare Price (₹)',
    'Cost Price (₹)',
    'Stock Count',
    'Anti-Tarnish',
    'New Arrival',
    'Bestseller',
    'Active in Store',
    'Material / Finish',
    'Short Description',
  ];

  const rows = products.map((p) => [
    p.id,
    p.name,
    p.category,
    p.sub_category || '',
    p.price,
    p.compare_at_price || '',
    p.cost_price,
    p.stock,
    p.is_anti_tarnish ? 'Yes' : 'No',
    p.is_new_arrival ? 'Yes' : 'No',
    p.is_bestseller ? 'Yes' : 'No',
    p.is_active ? 'Yes' : 'Hidden',
    [p.material, p.finish].filter(Boolean).join(', '),
    p.description_short,
  ]);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sync_inventory', rows: [headers, ...rows] }),
      redirect: 'follow',
    });
    return res.ok;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ *
 *  Pulling Data FROM Google Sheets -> Website + Upstash Cloud
 * ------------------------------------------------------------------ */

function parseGvizJsonToRows(rawText: string): string[][] | null {
  try {
    const startIdx = rawText.indexOf('{');
    const endIdx = rawText.lastIndexOf('}');
    if (startIdx < 0 || endIdx <= startIdx) return null;
    const json = JSON.parse(rawText.slice(startIdx, endIdx + 1)) as {
      table?: {
        cols?: { label?: string }[];
        rows?: { c?: ({ v?: unknown; f?: string } | null)[] }[];
      };
    };
    if (!json.table) return null;
    const headers = (json.table.cols || []).map((c) => String(c.label || '').trim());
    const dataRows = (json.table.rows || []).map((r) =>
      (r.c || []).map((cell) => {
        if (!cell) return '';
        if (cell.v !== undefined && cell.v !== null) return String(cell.v);
        if (cell.f !== undefined && cell.f !== null) return String(cell.f);
        return '';
      }),
    );
    if (headers.some(Boolean)) {
      return [headers, ...dataRows];
    }
    return dataRows;
  } catch {
    return null;
  }
}

export async function fetchSheetRowsWithoutOAuth(opts: {
  webhookUrl?: string;
  spreadsheetId?: string;
}): Promise<{
  orders?: string[][];
  inventory?: string[][];
  source?: 'webhook' | 'public_sheet';
} | null> {
  const webhook = (opts.webhookUrl || process.env.GOOGLE_SHEETS_WEBHOOK_URL || '').trim();

  // 1. Try Apps Script doGet endpoint first (works on private sheets!)
  if (webhook && webhook.startsWith('http')) {
    try {
      const res = await fetch(webhook, {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as {
          orders?: unknown[][];
          inventory?: unknown[][];
        };
        if (Array.isArray(data.orders) || Array.isArray(data.inventory)) {
          return {
            orders: Array.isArray(data.orders)
              ? data.orders.map((r) => r.map((c) => String(c ?? '')))
              : undefined,
            inventory: Array.isArray(data.inventory)
              ? data.inventory.map((r) => r.map((c) => String(c ?? '')))
              : undefined,
            source: 'webhook',
          };
        }
      }
    } catch {
      // Fall through to public sheet read
    }
  }

  // 2. Try direct Google Sheet gviz endpoint (works when sheet is link-shared as Viewer)
  const sheetId = (opts.spreadsheetId || '').trim();
  if (sheetId) {
    try {
      const [invRes, ordRes] = await Promise.all([
        fetch(
          `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent('Products & Inventory')}`,
          { cache: 'no-store' },
        ),
        fetch(
          `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent('Orders')}`,
          { cache: 'no-store' },
        ),
      ]);

      const inventory = invRes.ok ? parseGvizJsonToRows(await invRes.text()) || undefined : undefined;
      const orders = ordRes.ok ? parseGvizJsonToRows(await ordRes.text()) || undefined : undefined;

      if (inventory || orders) {
        return { inventory, orders, source: 'public_sheet' };
      }
    } catch {
      return null;
    }
  }

  return null;
}

function parseBoolCell(val: string, defaultVal: boolean): boolean {
  const v = val.trim().toLowerCase();
  if (!v) return defaultVal;
  if (['yes', 'true', '1', 'active', 'visible', 'y'].includes(v)) return true;
  if (['no', 'false', '0', 'hidden', 'inactive', 'n'].includes(v)) return false;
  return defaultVal;
}

function parseNumCell(val: string): number | undefined {
  const cleaned = val.replace(/[₹,\s]/g, '').trim();
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Merges rows pulled from Google Sheets into the Database object (without touching
 * Homepage Sections, Banners, Collections, or Store Settings).
 */
export function mergeSheetDataIntoDatabase(
  db: Database,
  data: { inventory?: string[][]; orders?: string[][] },
): { productsUpdated: number; productsCreated: number; ordersUpdated: number } {
  let productsUpdated = 0;
  let productsCreated = 0;
  let ordersUpdated = 0;
  const now = new Date().toISOString();

  // 1. Sync Products & Inventory from Sheet
  if (Array.isArray(data.inventory) && data.inventory.length > 1) {
    const headers = data.inventory[0].map((h) => String(h || '').trim().toLowerCase());
    const col = (names: string[]) =>
      headers.findIndex((h) => names.some((n) => h.includes(n)));

    const idxId = col(['product id', 'id', 'sku']);
    const idxName = col(['product name', 'name', 'title']);
    const idxCat = col(['category']);
    const idxSub = col(['sub category', 'sub-category', 'style']);
    const idxPrice = headers.findIndex(
      (h) => h.includes('price') && !h.includes('compare') && !h.includes('cost'),
    );
    const idxCompare = col(['compare', 'mrp']);
    const idxCost = col(['cost']);
    const idxStock = col(['stock', 'qty', 'quantity']);
    const idxAnti = col(['anti-tarnish', 'anti tarnish']);
    const idxNew = col(['new arrival', 'new']);
    const idxBest = col(['bestseller', 'best seller']);
    const idxActive = col(['active', 'visible', 'status']);
    const idxDesc = col(['short description', 'description']);

    for (let r = 1; r < data.inventory.length; r++) {
      const row = data.inventory[r];
      if (!row || row.every((c) => !String(c || '').trim())) continue;

      const rawId = idxId >= 0 ? String(row[idxId] || '').trim() : '';
      const rawName = idxName >= 0 ? String(row[idxName] || '').trim() : '';
      if (!rawId && !rawName) continue;

      const existing = db.products.find(
        (p) =>
          (rawId && p.id === rawId) ||
          (rawName && p.name.toLowerCase() === rawName.toLowerCase()),
      );

      const rawCat = idxCat >= 0 ? String(row[idxCat] || '').trim().toUpperCase().replace(/\s+/g, '_') : '';
      const validCat = VALID_CATEGORIES.includes(rawCat as ProductCategory)
        ? (rawCat as ProductCategory)
        : undefined;

      const price = idxPrice >= 0 ? parseNumCell(String(row[idxPrice] || '')) : undefined;
      const comparePrice = idxCompare >= 0 ? parseNumCell(String(row[idxCompare] || '')) : undefined;
      const costPrice = idxCost >= 0 ? parseNumCell(String(row[idxCost] || '')) : undefined;
      const stock = idxStock >= 0 ? parseNumCell(String(row[idxStock] || '')) : undefined;

      if (existing) {
        let changed = false;
        if (rawName && existing.name !== rawName) {
          existing.name = rawName;
          changed = true;
        }
        if (validCat && existing.category !== validCat) {
          existing.category = validCat;
          changed = true;
        }
        if (idxSub >= 0) {
          const nextSub = String(row[idxSub] || '').trim() || undefined;
          if (existing.sub_category !== nextSub) {
            existing.sub_category = nextSub;
            changed = true;
          }
        }
        if (price !== undefined && existing.price !== price) {
          existing.price = price;
          changed = true;
        }
        if (idxCompare >= 0 && existing.compare_at_price !== comparePrice) {
          existing.compare_at_price = comparePrice;
          changed = true;
        }
        if (costPrice !== undefined && existing.cost_price !== costPrice) {
          existing.cost_price = costPrice;
          changed = true;
        }
        if (stock !== undefined && existing.stock !== stock) {
          existing.stock = Math.max(0, Math.round(stock));
          changed = true;
        }
        if (idxAnti >= 0) {
          const v = parseBoolCell(String(row[idxAnti] || ''), existing.is_anti_tarnish);
          if (existing.is_anti_tarnish !== v) {
            existing.is_anti_tarnish = v;
            changed = true;
          }
        }
        if (idxNew >= 0) {
          const v = parseBoolCell(String(row[idxNew] || ''), existing.is_new_arrival);
          if (existing.is_new_arrival !== v) {
            existing.is_new_arrival = v;
            changed = true;
          }
        }
        if (idxBest >= 0) {
          const v = parseBoolCell(String(row[idxBest] || ''), existing.is_bestseller);
          if (existing.is_bestseller !== v) {
            existing.is_bestseller = v;
            changed = true;
          }
        }
        if (idxActive >= 0) {
          const v = parseBoolCell(String(row[idxActive] || ''), existing.is_active);
          if (existing.is_active !== v) {
            existing.is_active = v;
            changed = true;
          }
        }
        if (idxDesc >= 0) {
          const nextDesc = String(row[idxDesc] || '').trim();
          if (nextDesc && existing.description_short !== nextDesc) {
            existing.description_short = nextDesc;
            changed = true;
          }
        }
        if (changed) {
          existing.updated_at = now;
          productsUpdated++;
        }
      } else if (rawName && price !== undefined) {
        // Brand-new product row added directly inside Google Sheets!
        const baseSlug = slugifyLocal(rawName) || `item-${Date.now().toString(36)}`;
        let slug = baseSlug;
        let n = 2;
        while (db.products.some((p) => p.slug === slug)) {
          slug = `${baseSlug}-${n++}`;
        }
        db.products.unshift({
          id: rawId || crypto.randomUUID(),
          slug,
          name: rawName,
          description_short: idxDesc >= 0 ? String(row[idxDesc] || '').trim() : '',
          description_long: '',
          category: validCat || 'JEWELLERY',
          sub_category: idxSub >= 0 ? String(row[idxSub] || '').trim() || undefined : undefined,
          price,
          compare_at_price: comparePrice,
          cost_price: costPrice ?? Math.round(price * 0.45),
          images: ['/editorial/editorial-1.jpg'],
          size_options: [],
          stock: stock !== undefined ? Math.max(0, Math.round(stock)) : 10,
          is_anti_tarnish: idxAnti >= 0 ? parseBoolCell(String(row[idxAnti] || ''), true) : true,
          is_new_arrival: idxNew >= 0 ? parseBoolCell(String(row[idxNew] || ''), true) : true,
          is_bestseller: idxBest >= 0 ? parseBoolCell(String(row[idxBest] || ''), false) : false,
          collection_ids: [],
          tags: [],
          rating_avg: 0,
          rating_count: 0,
          is_active: idxActive >= 0 ? parseBoolCell(String(row[idxActive] || ''), true) : true,
          created_at: now,
          updated_at: now,
        });
        productsCreated++;
      }
    }
  }

  // 2. Sync Order Status / Tracking / Payment updates from Sheet
  if (Array.isArray(data.orders) && data.orders.length > 1) {
    const headers = data.orders[0].map((h) => String(h || '').trim().toLowerCase());
    const col = (names: string[]) =>
      headers.findIndex((h) => names.some((n) => h === n || h.includes(n)));

    const idxOrderNo = col(['order #', 'order_number', 'order']);
    const idxStatus = headers.findIndex((h) => h === 'status' || h === 'order status');
    const idxPayStatus = col(['payment status']);
    const idxCourier = col(['courier']);
    const idxTracking = col(['tracking']);
    const idxAdminNotes = col(['admin notes']);

    for (let r = 1; r < data.orders.length; r++) {
      const row = data.orders[r];
      if (!row || idxOrderNo < 0) continue;
      const orderNo = String(row[idxOrderNo] || '').trim();
      if (!orderNo) continue;

      const order = db.orders.find(
        (o) =>
          o.order_number === orderNo ||
          o.order_number === `#${orderNo.replace(/^#/, '')}`,
      );
      if (!order) continue;

      let changed = false;

      if (idxStatus >= 0) {
        const rawSt = String(row[idxStatus] || '')
          .trim()
          .toUpperCase()
          .replace(/\s+/g, '_');
        if (
          VALID_ORDER_STATUSES.includes(rawSt as OrderStatus) &&
          order.status !== rawSt
        ) {
          order.status = rawSt as OrderStatus;
          order.status_history.push({
            status: rawSt as OrderStatus,
            timestamp: now,
            note: 'Synced from Google Sheets',
          });
          changed = true;
        }
      }

      if (idxPayStatus >= 0) {
        const rawPay = String(row[idxPayStatus] || '')
          .trim()
          .toUpperCase();
        if (
          VALID_PAYMENT_STATUSES.includes(rawPay as PaymentStatus) &&
          order.payment_status !== rawPay
        ) {
          order.payment_status = rawPay as PaymentStatus;
          changed = true;
        }
      }

      if (idxCourier >= 0) {
        const nextCourier = String(row[idxCourier] || '').trim() || undefined;
        if (nextCourier && order.courier !== nextCourier) {
          order.courier = nextCourier;
          changed = true;
        }
      }

      if (idxTracking >= 0) {
        const nextTrack = String(row[idxTracking] || '').trim() || undefined;
        if (nextTrack && order.tracking_number !== nextTrack) {
          order.tracking_number = nextTrack;
          changed = true;
        }
      }

      if (idxAdminNotes >= 0) {
        const nextNotes = String(row[idxAdminNotes] || '').trim() || undefined;
        if (nextNotes !== undefined && order.admin_notes !== nextNotes) {
          order.admin_notes = nextNotes;
          changed = true;
        }
      }

      if (changed) {
        order.updated_at = now;
        ordersUpdated++;
      }
    }
  }

  return { productsUpdated, productsCreated, ordersUpdated };
}

let lastAutoSheetCheck = 0;
const AUTO_SYNC_INTERVAL_MS = 45_000;

/**
 * Throttled background check: if Google Sheets auto-sync is enabled and a sheet/webhook
 * is configured, pulls any edited stock/prices/order-statuses into Upstash Cloud.
 */
export async function autoSyncFromSheetsIfDue(): Promise<void> {
  const nowMs = Date.now();
  if (nowMs - lastAutoSheetCheck < AUTO_SYNC_INTERVAL_MS) return;
  lastAutoSheetCheck = nowMs;

  try {
    const db = await ensureDatabase();
    if (db.settings.google_sheets_auto_sync === false) return;
    const webhookUrl = db.settings.google_sheets_webhook_url;
    const spreadsheetId = db.settings.google_sheets_spreadsheet_id;
    if (!webhookUrl && !spreadsheetId) return;

    const pulled = await fetchSheetRowsWithoutOAuth({ webhookUrl, spreadsheetId });
    if (!pulled) return;

    await mutateDatabase((liveDb) => {
      const stats = mergeSheetDataIntoDatabase(liveDb, pulled);
      if (stats.productsUpdated > 0 || stats.productsCreated > 0 || stats.ordersUpdated > 0) {
        liveDb.settings.google_sheets_last_synced = new Date().toISOString();
      }
    });
  } catch {
    // Non-blocking background sync
  }
}
