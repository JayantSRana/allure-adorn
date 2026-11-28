import { NextResponse } from 'next/server';
import { mutateDatabase } from '@/lib/db';
import { adminGuard } from '@/lib/admin-auth';
import { broadcast } from '@/lib/realtime';
import { slugify } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function sanitizeImages(raw: unknown, fallback: string[]): string[] {
  if (Array.isArray(raw)) {
    const valid = raw
      .filter((x): x is string => typeof x === 'string')
      .map((x) => x.trim())
      .filter((x) => x.length > 1);
    if (valid.length > 0) return valid;
  } else if (typeof raw === 'string' && raw.trim().length > 1) {
    return [raw.trim()];
  }
  return fallback;
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
) {
  const guard = adminGuard();
  if (guard) return guard;
  const body = await req.json();

  const product = await mutateDatabase((db) => {
    const found = db.products.find((p) => p.id === params.id);
    if (!found) return null;

    const numberFields = ['price', 'compare_at_price', 'cost_price', 'stock', 'weight'];
    const booleanFields = [
      'is_anti_tarnish',
      'is_new_arrival',
      'is_bestseller',
      'is_active',
      'fragile',
    ];
    const arrayFields = ['size_options', 'collection_ids', 'tags'];

    for (const [key, value] of Object.entries(body)) {
      if (key === 'id' || key === 'slug') continue;
      if (key === 'images') {
        found.images = sanitizeImages(value, found.images);
      } else if (numberFields.includes(key)) {
        (found as unknown as Record<string, unknown>)[key] =
          value === '' || value === null ? undefined : Number(value);
      } else if (booleanFields.includes(key)) {
        (found as unknown as Record<string, unknown>)[key] = Boolean(value);
      } else if (arrayFields.includes(key)) {
        (found as unknown as Record<string, unknown>)[key] = Array.isArray(value) ? value : [];
      } else {
        (found as unknown as Record<string, unknown>)[key] = value === '' ? undefined : value;
      }
    }
    if (body.slug) found.slug = slugify(body.slug);
    found.updated_at = new Date().toISOString();
    return found;
  });

  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }

  broadcast('INVENTORY_UPDATED', { id: product.id });
  return NextResponse.json({ product });
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const guard = adminGuard();
  if (guard) return guard;

  const deleted = await mutateDatabase((db) => {
    const idx = db.products.findIndex((p) => p.id === params.id);
    if (idx < 0) return false;
    db.products.splice(idx, 1);
    return true;
  });

  if (!deleted) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }

  broadcast('INVENTORY_UPDATED', { id: params.id });
  return NextResponse.json({ success: true });
}
