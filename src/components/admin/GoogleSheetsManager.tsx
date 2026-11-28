'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  initAuth,
  googleSignIn,
  getAccessToken,
  logoutGoogle,
} from '@/lib/google-auth';
import { User } from 'firebase/auth';
import {
  FileSpreadsheet,
  CheckCircle2,
  ExternalLink,
  Plus,
  Link as LinkIcon,
  AlertCircle,
  Unlink,
  LogOut,
  ShoppingBag,
  Gem,
  Mail,
  ArrowDownToLine,
  ArrowUpFromLine,
  Copy,
  Check,
  Zap,
} from 'lucide-react';
import { Card } from '@/components/admin/ui';
import { formatDateTime } from '@/lib/format';

const BIDIRECTIONAL_APPS_SCRIPT = `function ensureTabs(ss) {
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

interface SheetsStatus {
  spreadsheet_id: string | null;
  spreadsheet_name: string | null;
  last_synced: string | null;
  auto_sync: boolean;
  orders_count: number;
  products_count: number;
  messages_count: number;
  subscribers_count: number;
  webhook_url: string | null;
}

export default function GoogleSheetsManager() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginBusy, setLoginBusy] = useState(false);

  const [status, setStatus] = useState<SheetsStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [linkInput, setLinkInput] = useState('');
  const [showLinkForm, setShowLinkForm] = useState(false);

  const [webhookInput, setWebhookInput] = useState('');
  const [autoSync, setAutoSync] = useState(true);
  const [showScript, setShowScript] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  const fetchStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/sheets', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as SheetsStatus;
        setStatus(data);
        setWebhookInput(data.webhook_url || '');
        setAutoSync(data.auto_sync ?? true);
      }
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    const unsubscribe = initAuth(
      (currentUser, currentToken) => {
        setUser(currentUser);
        setToken(currentToken);
        setAuthLoading(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setAuthLoading(false);
      },
    );
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [fetchStatus]);

  const handleSignIn = async () => {
    setLoginBusy(true);
    setErrorMsg(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        setSuccessMsg(`Signed in as ${res.user.email}`);
      }
    } catch (err: unknown) {
      setErrorMsg(`Sign-in failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoginBusy(false);
    }
  };

  const handleSignOut = async () => {
    await logoutGoogle();
    setUser(null);
    setToken(null);
    setSuccessMsg('Signed out of Google');
  };

  const saveWebhookSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/admin/sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_webhook',
          webhook_url: webhookInput.trim(),
          auto_sync: autoSync,
        }),
      });
      if (!res.ok) throw new Error('Failed to save webhook');
      setSuccessMsg('24/7 Automatic Google Sheets Webhook saved & synced to Upstash Cloud!');
      await fetchStatus();
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setActionBusy(false);
    }
  };

  const handlePullFromSheets = async () => {
    setActionBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const currentToken = token || (await getAccessToken());
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (currentToken) headers.Authorization = `Bearer ${currentToken}`;

      const res = await fetch('/api/admin/sheets', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'pull' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not pull from Google Sheets');

      const s = data.summary || {};
      setSuccessMsg(
        `Synced FROM Google Sheets → Website & Upstash Cloud! (${s.productsUpdated || 0} products updated, ${s.productsCreated || 0} new products imported, ${s.ordersUpdated || 0} orders updated)`,
      );
      await fetchStatus();
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Pull failed');
    } finally {
      setActionBusy(false);
    }
  };

  const handlePushToSheets = async (scope: 'all' | 'orders' | 'inventory' | 'inquiries') => {
    setActionBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const currentToken = token || (await getAccessToken());
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (currentToken) headers.Authorization = `Bearer ${currentToken}`;

      const res = await fetch('/api/admin/sheets', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'sync', scope }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Push to Sheets failed');
      setSuccessMsg('Pushed latest store data to Google Sheets!');
      await fetchStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCreateNewSheet = async () => {
    if (!token) {
      setErrorMsg('Please sign in with Google first');
      return;
    }
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/sheets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'create' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create sheet');
      setSuccessMsg(`Created & synced Google Sheet: "${data.spreadsheet_name}"`);
      await fetchStatus();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleLinkSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setErrorMsg('Please sign in with Google first');
      return;
    }
    if (!linkInput.trim()) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/sheets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'link', spreadsheet_id: linkInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to link sheet');
      setSuccessMsg(`Linked to "${data.spreadsheet_name}" & saved to Upstash Cloud!`);
      setLinkInput('');
      setShowLinkForm(false);
      await fetchStatus();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleUnlink = async () => {
    if (!window.confirm('Disconnect this Google Sheet from the boutique?')) return;
    setActionBusy(true);
    try {
      await fetch('/api/admin/sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'unlink' }),
      });
      setSuccessMsg('Google Sheet disconnected');
      await fetchStatus();
    } finally {
      setActionBusy(false);
    }
  };

  const copyAppsScript = async () => {
    try {
      await navigator.clipboard.writeText(BIDIRECTIONAL_APPS_SCRIPT);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      // ignore
    }
  };

  const spreadsheetUrl = status?.spreadsheet_id
    ? `https://docs.google.com/spreadsheets/d/${status.spreadsheet_id}/edit`
    : null;

  return (
    <div className="space-y-6">
      {errorMsg ? (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-800">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <p className="flex-1">{errorMsg}</p>
          <button onClick={() => setErrorMsg(null)}>Dismiss</button>
        </div>
      ) : null}

      {successMsg ? (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <p className="flex-1">{successMsg}</p>
          <button onClick={() => setSuccessMsg(null)}>Dismiss</button>
        </div>
      ) : null}

      {/* QUICK TWO-WAY SYNC BAR */}
      <Card className="rounded-xl bg-white">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-serif text-2xl text-brand-charcoal">
              Two-Way Google Sheets Bridge
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-brand-charcoal/65">
              • <strong>Orders → Sheets:</strong> Every checkout &amp; order update pushes automatically to Google Sheets.<br />
              • <strong>Sheets → Website:</strong> Price, stock, new product rows &amp; tracking edits in Sheets sync back into your website &amp; Upstash Cloud.
            </p>
            {status?.last_synced ? (
              <p className="mt-2 text-[11px] font-medium text-emerald-700">
                Last synced: {formatDateTime(status.last_synced)}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={actionBusy}
              onClick={handlePullFromSheets}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-burgundy px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-brand-charcoal disabled:opacity-50 sm:flex-none"
            >
              <ArrowDownToLine className="h-4 w-4 text-brand-gold" />
              {actionBusy ? 'Syncing…' : 'Pull FROM Sheets to Site'}
            </button>
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => handlePushToSheets('all')}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-brand-burgundy bg-white px-5 py-3 text-xs font-semibold uppercase tracking-wider text-brand-burgundy hover:bg-brand-burgundy hover:text-white disabled:opacity-50 sm:flex-none"
            >
              <ArrowUpFromLine className="h-4 w-4" />
              Push Site to Sheets
            </button>
          </div>
        </div>
      </Card>

      {/* OPTION A: 24/7 AUTOMATIC APPS SCRIPT WEBHOOK (NO GOOGLE POPUP NEEDED!) */}
      <Card className="rounded-xl bg-white">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-burgundy">
            <Zap className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="font-serif text-xl text-brand-charcoal">
              24/7 Automatic Live Order &amp; Sheet Sync (Recommended)
            </h3>
            <p className="mt-1 text-xs text-brand-charcoal/65">
              Paste your Google Apps Script Web App URL below so new customer orders
              appear in your Google Sheet instantly 24/7 — even when you are logged out —
              and sheet edits sync back automatically.
            </p>

            <form onSubmit={saveWebhookSettings} className="mt-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={webhookInput}
                  onChange={(e) => setWebhookInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className="flex-1 rounded-lg border border-brand-champagne bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-burgundy"
                />
                <button
                  type="submit"
                  disabled={actionBusy}
                  className="rounded-lg bg-brand-burgundy px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-brand-charcoal disabled:opacity-50"
                >
                  Save &amp; Sync Cloud
                </button>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-brand-charcoal/75">
                <input
                  type="checkbox"
                  checked={autoSync}
                  onChange={(e) => setAutoSync(e.target.checked)}
                />
                Automatically sync product prices, stock &amp; order tracking from Google Sheets every minute
              </label>
            </form>

            <div className="mt-3">
              <button
                type="button"
                onClick={() => setShowScript((v) => !v)}
                className="text-xs font-semibold text-brand-burgundy underline underline-offset-4"
              >
                {showScript ? 'Hide 2-Way Apps Script Code' : 'Get 2-Way Google Apps Script Code (1-Click Copy)'}
              </button>

              {showScript ? (
                <div className="mt-3 rounded-xl border border-brand-champagne bg-brand-ivory/60 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-brand-charcoal/75">
                      In your Google Sheet: Extensions → Apps Script → Paste &amp; Deploy as Web App (Access: Anyone)
                    </span>
                    <button
                      type="button"
                      onClick={copyAppsScript}
                      className="inline-flex items-center gap-1.5 rounded-md bg-brand-burgundy px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      {copiedScript ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedScript ? 'Copied!' : 'Copy Script'}
                    </button>
                  </div>
                  <pre className="max-h-56 overflow-auto rounded-lg bg-brand-charcoal p-3 text-[11px] text-brand-ivory">
                    {BIDIRECTIONAL_APPS_SCRIPT}
                  </pre>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </Card>

      {/* OPTION B: GOOGLE ACCOUNT OAUTH SPREADSHEET GENERATOR */}
      <Card className="rounded-xl bg-white">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif text-xl">Google Account Direct Connection</h2>
            <p className="mt-1 text-xs text-brand-charcoal/65">
              Or sign in with Google to auto-create a formatted 3-tab Allure Adorn spreadsheet in Drive.
            </p>
          </div>

          <div>
            {authLoading ? (
              <span className="text-xs text-brand-charcoal/50">Checking…</span>
            ) : user ? (
              <div className="flex items-center gap-3 rounded-lg border border-brand-champagne bg-brand-ivory px-3 py-2 text-xs">
                <div>
                  <p className="font-medium text-brand-charcoal">{user.displayName || 'Connected'}</p>
                  <p className="text-[11px] text-brand-charcoal/60">{user.email}</p>
                </div>
                <button
                  onClick={handleSignOut}
                  title="Sign out"
                  className="p-1 text-brand-charcoal/50 hover:text-brand-burgundy"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={loginBusy}
                className="inline-flex items-center gap-2.5 rounded-lg border border-brand-champagne bg-white px-4 py-2.5 text-xs font-semibold text-brand-charcoal shadow-2xs hover:border-brand-gold"
              >
                <span>{loginBusy ? 'Signing in…' : 'Sign in with Google'}</span>
              </button>
            )}
          </div>
        </div>

        {!statusLoading && (
          <div className="mt-5 border-t border-brand-champagne pt-5">
            {status?.spreadsheet_id ? (
              <div className="flex flex-col justify-between gap-4 rounded-xl border border-brand-champagne bg-brand-ivory/40 p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <FileSpreadsheet className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
                  <div>
                    <h3 className="font-serif text-lg font-medium text-brand-charcoal">
                      {status.spreadsheet_name || 'Allure Adorn Store Ledger'}
                    </h3>
                    <p className="font-mono text-[11px] text-brand-charcoal/60">
                      ID: {status.spreadsheet_id}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {spreadsheetUrl ? (
                    <a
                      href={spreadsheetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-burgundy px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      Open Sheet <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                  <button
                    onClick={handleUnlink}
                    disabled={actionBusy}
                    className="inline-flex items-center gap-1 rounded-lg border border-brand-champagne px-3 py-2 text-xs text-brand-charcoal/70 hover:text-red-600"
                  >
                    <Unlink className="h-3.5 w-3.5" /> Disconnect
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-dashed border-brand-champagne p-5 text-center">
                  <FileSpreadsheet className="mx-auto h-7 w-7 text-brand-gold" />
                  <h3 className="mt-2 font-serif text-lg">Create New Store Sheet</h3>
                  <button
                    type="button"
                    onClick={handleCreateNewSheet}
                    disabled={actionBusy || !user}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-brand-burgundy px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" /> Create &amp; Link Sheet
                  </button>
                </div>
                <div className="rounded-xl border border-dashed border-brand-champagne p-5 text-center">
                  <LinkIcon className="mx-auto h-7 w-7 text-brand-charcoal/50" />
                  <h3 className="mt-2 font-serif text-lg">Link Existing Sheet URL</h3>
                  <button
                    type="button"
                    onClick={() => setShowLinkForm((s) => !s)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-brand-champagne px-4 py-2 text-xs font-semibold"
                  >
                    <LinkIcon className="h-3.5 w-3.5" /> Enter Sheet Link
                  </button>
                </div>
              </div>
            )}

            {showLinkForm ? (
              <form onSubmit={handleLinkSheet} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  placeholder="Paste Google Sheet URL or ID"
                  className="flex-1 rounded-lg border border-brand-champagne px-3.5 py-2 text-sm outline-none focus:border-brand-burgundy"
                />
                <button
                  type="submit"
                  disabled={actionBusy || !linkInput.trim() || !user}
                  className="rounded-lg bg-brand-burgundy px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  Link Sheet
                </button>
              </form>
            ) : null}

            {status?.spreadsheet_id && user ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handlePushToSheets('orders')}
                  className="flex items-center justify-center gap-2 rounded-lg border border-brand-champagne py-2.5 text-xs font-medium hover:border-brand-burgundy"
                >
                  <ShoppingBag className="h-3.5 w-3.5 text-brand-burgundy" /> Push Orders ({status.orders_count})
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handlePushToSheets('inventory')}
                  className="flex items-center justify-center gap-2 rounded-lg border border-brand-champagne py-2.5 text-xs font-medium hover:border-brand-gold"
                >
                  <Gem className="h-3.5 w-3.5 text-brand-gold" /> Push Inventory ({status.products_count})
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handlePushToSheets('inquiries')}
                  className="flex items-center justify-center gap-2 rounded-lg border border-brand-champagne py-2.5 text-xs font-medium hover:border-brand-charcoal"
                >
                  <Mail className="h-3.5 w-3.5" /> Push Leads ({status.messages_count + status.subscribers_count})
                </button>
              </div>
            ) : null}
          </div>
        )}
      </Card>
    </div>
  );
}
