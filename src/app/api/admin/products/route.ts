import { NextResponse } from 'next/server';
import { ensureDatabase, mutateDatabase } from '@/lib/db';
import { adminGuard } from '@/lib/admin-auth';
import { broadcast } from '@/lib/realtime';
import { slugify } from '@/lib/store';
import { Product } from '@/types';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function sanitizeImages(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    const valid = raw
      .filter((x): x is string => typeof x === 'string')
      .map((x) => x.trim())
      .filter((x) => x.length > 1);
    if (valid.length > 0) return valid;
  } else if (typeof raw === 'string' && raw.trim().length > 1) {
    return [raw.trim()];
  }
  return ['/editorial/editorial-1.jpg'];
}

export async function GET() {
  const guard = adminGuard();
  if (guard) return guard;
  const db = await ensureDatabase();
  return NextResponse.json({ products: db.products });
}

export async function POST(req: Request) {
  const guard = adminGuard();
  if (guard) return guard;
  const body = await req.json();

  if (!body.name || !body.category) {
    return NextResponse.json(
      { error: 'Product name and category are required.' },
      { status: 400 },
    );
  }

  const images = sanitizeImages(body.images);

  const product = await mutateDatabase((db) => {
    const now = new Date().toISOString();
    const baseSlug = body.slug ? slugify(body.slug) : slugify(body.name);
    let uniqueSlug = baseSlug || `piece-${Date.now().toString(36)}`;
    let counter = 2;
    while (db.products.some((p) => p.slug === uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${counter++}`;
    }

    const created: Product = {
      id: crypto.randomUUID(),
      slug: uniqueSlug,
      name: String(body.name).trim(),
      description_short: body.description_short ?? '',
      description_long: body.description_long ?? '',
      category: body.category,
      sub_category: body.sub_category || undefined,
      price: Number(body.price) || 0,
      compare_at_price: body.compare_at_price ? Number(body.compare_at_price) : undefined,
      cost_price: Number(body.cost_price) || 0,
      images,
      hover_image: body.hover_image || images[1] || undefined,
      material: body.material || undefined,
      finish: body.finish || undefined,
      colour: body.colour || undefined,
      care_instructions: body.care_instructions || undefined,
      size_options: Array.isArray(body.size_options) ? body.size_options : [],
      stock: body.stock !== undefined ? Number(body.stock) : 10,
      is_anti_tarnish: Boolean(body.is_anti_tarnish),
      is_new_arrival: Boolean(body.is_new_arrival),
      is_bestseller: Boolean(body.is_bestseller),
      collection_ids: Array.isArray(body.collection_ids) ? body.collection_ids : [],
      tags: Array.isArray(body.tags) ? body.tags : [],
      rating_avg: 0,
      rating_count: 0,
      is_active: body.is_active ?? true,
      created_at: now,
      updated_at: now,
      dimensions: body.dimensions || undefined,
      weight: body.weight ? Number(body.weight) : undefined,
      fragile: body.fragile ?? undefined,
      room_type: body.room_type || undefined,
    };

    db.products.unshift(created);
    return created;
  });

  broadcast('INVENTORY_UPDATED', { id: product.id });
  return NextResponse.json({ product });
}
