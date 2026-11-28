import { Database, SystemSettings } from '@/types';
import { SEED_PRODUCTS, SEED_COLLECTIONS, SEED_REVIEWS } from './seed-catalog';
import { SEED_SECTIONS } from './seed-sections';
import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'db.json');
const CLOUD_CFG_PATH = path.join(process.cwd(), 'data', 'upstash-config.json');
const DB_KEY = 'allure_adorn_db';

let lastCloudSyncAt: string | null = null;
let lastCloudError: string | null = null;

export const DEFAULT_SETTINGS: SystemSettings = {
  store_open: true,
  admin_pin: '0314',
  staff_pin: '0314',
  cod_enabled: true,
  discount_enabled: false,
  discount_percent: 0,
  discount_code: undefined,
  free_shipping_threshold: 3000,
  shipping_fee_flat: 150,
  international_shipping_enabled: true,
  google_sheets_webhook_url: process.env.GOOGLE_SHEETS_WEBHOOK_URL || undefined,
  google_sheets_auto_sync: true,
  whatsapp_number: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '9115503135',
  instagram_handle: process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE || 'allureadorn',
  announcement_bar_text: '✨ Worldwide Shipping Available | Free Shipping Above ₹3000 ✨',
  announcement_bar_enabled: true,
};

export function freshDatabase(): Database {
  return {
    products: JSON.parse(JSON.stringify(SEED_PRODUCTS)),
    collections: JSON.parse(JSON.stringify(SEED_COLLECTIONS)),
    orders: [],
    customers: [],
    reviews: JSON.parse(JSON.stringify(SEED_REVIEWS)),
    messages: [],
    subscribers: [],
    settings: { ...DEFAULT_SETTINGS },
    sections: JSON.parse(JSON.stringify(SEED_SECTIONS)),
  };
}

/* ------------------------------------------------------------------ *
 *  Upstash Redis Cloud Layer — Source of Truth Across All Devices
 * ------------------------------------------------------------------ */

export function getUpstashConfig(): {
  url: string;
  token: string;
  source: 'env' | 'file';
} | null {
  // 1. Check UI-saved override file if present
  try {
    if (fs.existsSync(CLOUD_CFG_PATH)) {
      const raw = JSON.parse(fs.readFileSync(CLOUD_CFG_PATH, 'utf8')) as {
        url?: string;
        token?: string;
      };
      if (raw.url && raw.token) {
        return {
          url: raw.url.trim().replace(/\/+$/, ''),
          token: raw.token.trim(),
          source: 'file',
        };
      }
    }
  } catch {
    // ignore
  }

  // 2. Environment variables (.env.local / deployment secrets)
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();

  if (url && token) {
    return { url, token, source: 'env' };
  }
  return null;
}

export function saveUpstashConfigFile(url: string, token: string): void {
  const cleanUrl = url.trim().replace(/\/+$/, '');
  const cleanToken = token.trim();
  try {
    const dir = path.dirname(CLOUD_CFG_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      CLOUD_CFG_PATH,
      JSON.stringify({ url: cleanUrl, token: cleanToken }, null, 2),
      'utf8',
    );
  } catch {
    // On read-only serverless fs, env vars are used
  }
  process.env.UPSTASH_REDIS_REST_URL = cleanUrl;
  process.env.UPSTASH_REDIS_REST_TOKEN = cleanToken;
}

export async function pingUpstash(
  customUrl?: string,
  customToken?: string,
): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const cfg =
    customUrl && customToken
      ? { url: customUrl.trim().replace(/\/+$/, ''), token: customToken.trim() }
      : getUpstashConfig();

  if (!cfg) {
    return { ok: false, latencyMs: 0, error: 'Upstash credentials not configured' };
  }

  const start = Date.now();
  try {
    const res = await fetch(`${cfg.url}/ping`, {
      headers: { Authorization: `Bearer ${cfg.token}` },
      cache: 'no-store',
    });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      return { ok: false, latencyMs, error: `HTTP ${res.status}` };
    }
    const json = (await res.json()) as { result?: string };
    return { ok: json.result === 'PONG', latencyMs };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : 'Connection failed',
    };
  }
}

async function redisGet(): Promise<{ db: Database; neededRepair: boolean } | null> {
  const cfg = getUpstashConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(`${cfg.url}/get/${DB_KEY}`, {
      headers: { Authorization: `Bearer ${cfg.token}` },
      cache: 'no-store',
    });
    if (!res.ok) {
      lastCloudError = `Upstash GET ${res.status}`;
      return null;
    }
    const json = (await res.json()) as { result?: string | null };
    if (!json.result) return null;
    let data: unknown = JSON.parse(json.result);
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data);
      } catch {
        // ignore
      }
    }
    if (!data || typeof data !== 'object') return null;
    const rawDb = data as Database;
    const hadSections = Array.isArray(rawDb.sections) && rawDb.sections.length > 0;
    const norm = normaliseDatabase(rawDb);
    lastCloudError = null;
    if (!lastCloudSyncAt) lastCloudSyncAt = new Date().toISOString();
    return { db: norm, neededRepair: !hadSections };
  } catch (err) {
    lastCloudError = err instanceof Error ? err.message : 'Upstash read error';
    return null;
  }
}

export async function redisSet(db: Database): Promise<boolean> {
  const cfg = getUpstashConfig();
  if (!cfg) return false;
  try {
    const res = await fetch(`${cfg.url}/set/${DB_KEY}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(db),
      cache: 'no-store',
    });
    if (!res.ok) {
      lastCloudError = `Upstash SET ${res.status}`;
      return false;
    }
    lastCloudSyncAt = new Date().toISOString();
    lastCloudError = null;
    return true;
  } catch (err) {
    lastCloudError = err instanceof Error ? err.message : 'Upstash write error';
    return false;
  }
}

export function getCloudMeta() {
  const cfg = getUpstashConfig();
  return {
    configured: Boolean(cfg),
    url: cfg?.url || null,
    source: cfg?.source || null,
    maskedToken: cfg?.token
      ? `${cfg.token.slice(0, 6)}••••••••${cfg.token.slice(-4)}`
      : null,
    lastSyncedAt: lastCloudSyncAt,
    lastError: lastCloudError,
  };
}

/* ------------------------------------------------------------------ *
 *  Local file layer with an async mutex to prevent write races.
 * ------------------------------------------------------------------ */

let lock: Promise<void> = Promise.resolve();

function withLock<T>(fn: () => Promise<T> | T): Promise<T> {
  const run = lock.then(fn, fn);
  lock = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function normaliseDatabase(parsed: Database): Database {
  if (!Array.isArray(parsed.products)) parsed.products = [];
  if (!Array.isArray(parsed.collections)) parsed.collections = [];
  if (!Array.isArray(parsed.orders)) parsed.orders = [];
  if (!Array.isArray(parsed.reviews)) parsed.reviews = [];
  if (!Array.isArray(parsed.messages)) parsed.messages = [];
  if (!Array.isArray(parsed.subscribers)) parsed.subscribers = [];
  if (!Array.isArray(parsed.customers)) parsed.customers = [];
  if (!parsed.settings) {
    parsed.settings = { ...DEFAULT_SETTINGS };
  } else {
    parsed.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
  }
  if (!Array.isArray(parsed.sections) || parsed.sections.length === 0) {
    parsed.sections = JSON.parse(JSON.stringify(SEED_SECTIONS));
  }
  parsed.products = parsed.products.map((p) => {
    let imgs: string[] = [];
    if (Array.isArray(p.images)) {
      imgs = p.images.filter((x) => typeof x === 'string' && x.trim().length > 1);
    } else if (typeof p.images === 'string' && (p.images as string).trim().length > 1) {
      imgs = [(p.images as string).trim()];
    }
    if (imgs.length === 0) imgs = ['/editorial/editorial-1.jpg'];
    return {
      ...p,
      images: imgs,
      size_options: Array.isArray(p.size_options) ? p.size_options : [],
      collection_ids: Array.isArray(p.collection_ids) ? p.collection_ids : [],
      tags: Array.isArray(p.tags) ? p.tags : [],
    };
  });
  return parsed;
}

function readLocal(): Database | null {
  try {
    if (!fs.existsSync(DB_PATH)) return null;
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Database;
    if (!parsed.products) return null;
    return normaliseDatabase(parsed);
  } catch {
    return null;
  }
}

export function writeLocal(db: Database): void {
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Read-only filesystem in serverless; Upstash Redis is primary
  }
}

/* ------------------------------------------------------------------ *
 *  Public API — Always Synced to Upstash Cloud on Every Save
 * ------------------------------------------------------------------ */

export async function ensureDatabase(): Promise<Database> {
  const remote = await redisGet();
  if (remote && Array.isArray(remote.db.products) && remote.db.products.length > 0) {
    writeLocal(remote.db);
    if (remote.neededRepair) {
      await redisSet(remote.db);
    }
    return remote.db;
  }
  const local = readLocal();
  if (local && local.products.length > 0) {
    // Ensure Upstash Cloud is hydrated with local data if cloud was empty
    await redisSet(local);
    return local;
  }
  const seeded = freshDatabase();
  writeLocal(seeded);
  await redisSet(seeded);
  return seeded;
}

export async function writeDatabase(db: Database): Promise<boolean> {
  return withLock(async () => {
    writeLocal(db);
    return redisSet(db);
  });
}

export async function mutateDatabase<T>(
  fn: (db: Database) => T | Promise<T>,
): Promise<T> {
  return withLock(async () => {
    const db = await ensureDatabase();
    const result = await fn(db);
    writeLocal(db);
    await redisSet(db);
    return result;
  });
}
