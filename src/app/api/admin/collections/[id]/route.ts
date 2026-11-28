import { NextResponse } from 'next/server';
import { mutateDatabase } from '@/lib/db';
import { adminGuard } from '@/lib/admin-auth';
import { broadcast } from '@/lib/realtime';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
) {
  const guard = adminGuard();
  if (guard) return guard;
  const body = await req.json();

  const collection = await mutateDatabase((db) => {
    const found = db.collections.find((c) => c.id === params.id);
    if (!found) return null;

    if (body.is_featured) {
      db.collections.forEach((c) => (c.is_featured = false));
    }
    for (const [key, value] of Object.entries(body)) {
      if (key === 'id' || key === 'created_at') continue;
      if (key === 'product_ids') {
        found.product_ids = Array.isArray(value) ? value : [];
      } else if (key === 'is_featured') {
        found.is_featured = Boolean(value);
      } else {
        (found as unknown as Record<string, unknown>)[key] =
          value === '' ? undefined : value;
      }
    }
    found.updated_at = new Date().toISOString();
    return found;
  });

  if (!collection) {
    return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
  }

  broadcast('SETTINGS_UPDATED', { id: collection.id });
  return NextResponse.json({ collection });
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const guard = adminGuard();
  if (guard) return guard;

  const deleted = await mutateDatabase((db) => {
    const idx = db.collections.findIndex((c) => c.id === params.id);
    if (idx < 0) return false;
    db.collections.splice(idx, 1);
    return true;
  });

  if (!deleted) {
    return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
  }

  broadcast('SETTINGS_UPDATED', { id: params.id });
  return NextResponse.json({ success: true });
}
