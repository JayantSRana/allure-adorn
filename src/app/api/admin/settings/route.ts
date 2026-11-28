import { NextResponse } from 'next/server';
import { ensureDatabase, mutateDatabase, getCloudMeta } from '@/lib/db';
import { adminGuard } from '@/lib/admin-auth';
import { broadcast } from '@/lib/realtime';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = adminGuard();
  if (guard) return guard;
  const db = await ensureDatabase();
  return NextResponse.json({ settings: db.settings, cloud: getCloudMeta() });
}

export async function PATCH(req: Request) {
  const guard = adminGuard();
  if (guard) return guard;
  const body = await req.json();

  const booleanFields = [
    'store_open',
    'cod_enabled',
    'discount_enabled',
    'international_shipping_enabled',
    'announcement_bar_enabled',
    'google_sheets_auto_sync',
  ];
  const numberFields = [
    'discount_percent',
    'free_shipping_threshold',
    'shipping_fee_flat',
  ];

  const settings = await mutateDatabase((db) => {
    for (const [key, value] of Object.entries(body)) {
      if (!(key in db.settings) && !booleanFields.includes(key)) continue;
      if (booleanFields.includes(key)) {
        (db.settings as unknown as Record<string, unknown>)[key] = Boolean(value);
      } else if (numberFields.includes(key)) {
        (db.settings as unknown as Record<string, unknown>)[key] = Number(value) || 0;
      } else {
        (db.settings as unknown as Record<string, unknown>)[key] =
          value === '' ? undefined : value;
      }
    }
    return db.settings;
  });

  broadcast('SETTINGS_UPDATED', {});
  return NextResponse.json({ settings, cloud: getCloudMeta() });
}
