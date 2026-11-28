import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { getUpstashConfig } from './db';

const LOCAL_MEDIA_DIR = path.join(process.cwd(), 'data', 'media');
const PUBLIC_UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');
const REDIS_MEDIA_PREFIX = 'allure_media:';

export interface StoredMedia {
  filename: string;
  mimeType: string;
  base64: string;
  createdAt: string;
}

function redisConfig(): { url: string; token: string } | null {
  const cfg = getUpstashConfig();
  return cfg ? { url: cfg.url, token: cfg.token } : null;
}

async function redisSetMedia(filename: string, payload: StoredMedia): Promise<void> {
  const cfg = redisConfig();
  if (!cfg) return;
  try {
    await fetch(`${cfg.url}/set/${encodeURIComponent(REDIS_MEDIA_PREFIX + filename)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error('Redis media save fallback warning:', err);
  }
}

async function redisGetMedia(filename: string): Promise<StoredMedia | null> {
  const cfg = redisConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(
      `${cfg.url}/get/${encodeURIComponent(REDIS_MEDIA_PREFIX + filename)}`,
      {
        headers: { Authorization: `Bearer ${cfg.token}` },
        cache: 'no-store',
      },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: string | null };
    if (!json.result) return null;
    let parsed: unknown = JSON.parse(json.result);
    if (typeof parsed === 'string') {
      parsed = JSON.parse(parsed);
    }
    return parsed as StoredMedia;
  } catch {
    return null;
  }
}

export async function saveMedia(
  filename: string,
  buffer: Buffer,
  mimeType: string,
): Promise<string> {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '');
  const payload: StoredMedia = {
    filename: safeName,
    mimeType,
    base64: buffer.toString('base64'),
    createdAt: new Date().toISOString(),
  };

  // 1. Save locally to data/media (fast server cache)
  try {
    await fsp.mkdir(LOCAL_MEDIA_DIR, { recursive: true });
    await fsp.writeFile(
      path.join(LOCAL_MEDIA_DIR, `${safeName}.json`),
      JSON.stringify(payload),
      'utf8',
    );
  } catch {
    // Read-only filesystem in serverless; Redis handles persistence
  }

  // 2. Best-effort mirror to public/uploads for local static inspection
  try {
    await fsp.mkdir(PUBLIC_UPLOADS_DIR, { recursive: true });
    await fsp.writeFile(path.join(PUBLIC_UPLOADS_DIR, safeName), buffer);
  } catch {
    // Ignore on read-only containers
  }

  // 3. Persist to Upstash Redis so images survive serverless/container restarts
  await redisSetMedia(safeName, payload);

  return `/api/media/${safeName}`;
}

export async function loadMedia(
  filename: string,
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safeName) return null;

  // 1. Fast path: check local data/media JSON cache
  const localJsonPath = path.join(LOCAL_MEDIA_DIR, `${safeName}.json`);
  try {
    if (fs.existsSync(localJsonPath)) {
      const raw = await fsp.readFile(localJsonPath, 'utf8');
      const parsed = JSON.parse(raw) as StoredMedia;
      return {
        buffer: Buffer.from(parsed.base64, 'base64'),
        mimeType: parsed.mimeType || inferMime(safeName),
      };
    }
  } catch {
    // Fall through
  }

  // 2. Check public/uploads or public/products if present on disk
  for (const dir of [
    PUBLIC_UPLOADS_DIR,
    path.join(process.cwd(), 'public', 'products'),
  ]) {
    const p = path.join(dir, safeName);
    try {
      if (fs.existsSync(p)) {
        const buf = await fsp.readFile(p);
        return { buffer: buf, mimeType: inferMime(safeName) };
      }
    } catch {
      // Fall through
    }
  }

  // 3. Cloud path: fetch from Upstash Redis and warm local cache
  const remote = await redisGetMedia(safeName);
  if (remote && remote.base64) {
    const buffer = Buffer.from(remote.base64, 'base64');
    try {
      await fsp.mkdir(LOCAL_MEDIA_DIR, { recursive: true });
      await fsp.writeFile(localJsonPath, JSON.stringify(remote), 'utf8');
    } catch {
      // Ignore read-only fs
    }
    return {
      buffer,
      mimeType: remote.mimeType || inferMime(safeName),
    };
  }

  return null;
}

function inferMime(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.avif')) return 'image/avif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  return 'image/jpeg';
}

export function listStudioMedia(): {
  uploaded: string[];
  products: string[];
  editorial: string[];
} {
  const readDirUrls = (subDir: string, urlPrefix: string, filterFn?: (f: string) => boolean) => {
    try {
      const full = path.join(process.cwd(), subDir);
      if (!fs.existsSync(full)) return [];
      return fs
        .readdirSync(full)
        .filter((f) => /\.(jpe?g|png|webp|avif|gif)$/i.test(f))
        .filter((f) => (filterFn ? filterFn(f) : true))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .map((f) => `${urlPrefix}/${f}`);
    } catch {
      return [];
    }
  };

  let uploaded: string[] = [];
  try {
    if (fs.existsSync(LOCAL_MEDIA_DIR)) {
      uploaded = fs
        .readdirSync(LOCAL_MEDIA_DIR)
        .filter((f) => f.endsWith('.json'))
        .reverse()
        .map((f) => `/api/media/${f.replace(/\.json$/, '')}`);
    }
  } catch {
    uploaded = [];
  }

  return {
    uploaded,
    products: readDirUrls('public/products', '/products'),
    editorial: readDirUrls('public/editorial', '/editorial'),
  };
}
