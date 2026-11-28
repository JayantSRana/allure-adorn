import { NextResponse } from 'next/server';
import { adminGuard } from '@/lib/admin-auth';
import {
  ensureDatabase,
  getCloudMeta,
  pingUpstash,
  redisSet,
  saveUpstashConfigFile,
} from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = adminGuard();
  if (guard) return guard;

  const meta = getCloudMeta();
  const ping = meta.configured
    ? await pingUpstash()
    : { ok: false, latencyMs: 0, error: 'Not configured' };
  const db = await ensureDatabase();

  return NextResponse.json({
    ...meta,
    connected: ping.ok,
    latencyMs: ping.latencyMs,
    pingError: ping.error || null,
    counts: {
      products: db.products.length,
      sections: db.sections.length,
      collections: db.collections.length,
      orders: db.orders.length,
    },
  });
}

export async function POST(req: Request) {
  const guard = adminGuard();
  if (guard) return guard;

  const body = await req.json().catch(() => ({}));
  const action = body.action as string;

  if (action === 'save_credentials') {
    const url = String(body.url || '').trim();
    const token = String(body.token || '').trim();
    if (!url.startsWith('https://') || !token) {
      return NextResponse.json(
        { error: 'Please enter a valid Upstash HTTPS REST URL and Token.' },
        { status: 400 },
      );
    }

    const check = await pingUpstash(url, token);
    if (!check.ok) {
      return NextResponse.json(
        { error: `Could not connect to Upstash (${check.error || 'Invalid credentials'}).` },
        { status: 400 },
      );
    }

    saveUpstashConfigFile(url, token);
    const db = await ensureDatabase();
    await redisSet(db);

    return NextResponse.json({
      ok: true,
      latencyMs: check.latencyMs,
      syncedAt: new Date().toISOString(),
    });
  }

  if (action === 'push') {
    const db = await ensureDatabase();
    const ok = await redisSet(db);
    if (!ok) {
      return NextResponse.json(
        { error: 'Failed to write to Upstash Redis Cloud.' },
        { status: 500 },
      );
    }
    return NextResponse.json({
      ok: true,
      syncedAt: new Date().toISOString(),
    });
  }

  if (action === 'pull') {
    const db = await ensureDatabase();
    return NextResponse.json({
      ok: true,
      syncedAt: new Date().toISOString(),
      counts: {
        products: db.products.length,
        sections: db.sections.length,
        collections: db.collections.length,
        orders: db.orders.length,
      },
    });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
