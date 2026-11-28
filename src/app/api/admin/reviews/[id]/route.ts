import { NextResponse } from 'next/server';
import { ensureDatabase, mutateDatabase } from '@/lib/db';
import { adminGuard } from '@/lib/admin-auth';
import { broadcast } from '@/lib/realtime';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function phoneHasPaidOrder(
  db: Awaited<ReturnType<typeof ensureDatabase>>,
  phone: string,
): boolean {
  return db.orders.some(
    (o) =>
      o.customer_phone === phone &&
      (o.payment_status === 'PAID' || o.status === 'DELIVERED'),
  );
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
) {
  const guard = adminGuard();
  if (guard) return guard;
  const body = await req.json();

  const review = await mutateDatabase((db) => {
    const found = db.reviews.find((r) => r.id === params.id);
    if (!found) return null;

    if (body.action === 'reverify') {
      found.is_verified_purchase = phoneHasPaidOrder(db, found.customer_phone);
    }
    if (typeof body.is_approved === 'boolean') found.is_approved = body.is_approved;
    if (typeof body.is_verified_purchase === 'boolean') {
      found.is_verified_purchase = body.is_verified_purchase;
    }
    return found;
  });

  if (!review) {
    return NextResponse.json({ error: 'Review not found' }, { status: 404 });
  }

  broadcast('REVIEW_ADDED', { id: review.id });
  return NextResponse.json({ review });
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const guard = adminGuard();
  if (guard) return guard;

  const deleted = await mutateDatabase((db) => {
    const idx = db.reviews.findIndex((r) => r.id === params.id);
    if (idx < 0) return false;
    db.reviews.splice(idx, 1);
    return true;
  });

  if (!deleted) {
    return NextResponse.json({ error: 'Review not found' }, { status: 404 });
  }

  broadcast('REVIEW_ADDED', { id: params.id });
  return NextResponse.json({ success: true });
}
