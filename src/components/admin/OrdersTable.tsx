'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  Trash2,
  PackageCheck,
  Truck,
  CheckCircle2,
  Ban,
  RotateCcw,
  Phone,
  MessageCircle,
  ChevronRight,
  ShoppingBag,
} from 'lucide-react';
import { Order } from '@/types';
import { formatINR, formatDateTime } from '@/lib/format';
import { StatusBadge } from '@/components/admin/ui';
import SafeImage from '@/components/ui/SafeImage';
import { cn } from '@/lib/utils';

const STATUS_TABS: { key: string; label: string }[] = [
  { key: '', label: 'All' },
  { key: 'PENDING_PAYMENT', label: 'Unpaid / COD' },
  { key: 'PAID', label: 'Confirmed' },
  { key: 'PACKED', label: 'Packed' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

const inputCls =
  'w-full rounded-lg border border-brand-champagne bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-burgundy';

export default function OrdersTable({ orders }: { orders: Order[] }) {
  const router = useRouter();
  const [items, setItems] = useState<Order[]>(orders);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setItems(orders);
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((o) => (status ? o.status === status : true))
      .filter((o) =>
        q
          ? o.customer_name.toLowerCase().includes(q) ||
            o.customer_phone.includes(q) ||
            o.order_number.toLowerCase().includes(q)
          : true,
      )
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
  }, [items, query, status]);

  const patch = async (id: string, body: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.order) {
        setSelected(data.order);
        setItems((prev) =>
          prev.map((o) => (o.id === data.order.id ? data.order : o)),
        );
      }
      if (data.deleted) {
        setSelected(null);
        setItems((prev) => prev.filter((o) => o.id !== id));
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search + Swipeable Status Chips */}
      <div className="rounded-xl border border-brand-champagne bg-white p-4 shadow-2xs">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-charcoal/40" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer name, phone, or order #…"
            className={`${inputCls} pl-10`}
          />
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {STATUS_TABS.map((t) => {
            const count = t.key
              ? items.filter((o) => o.status === t.key).length
              : items.length;
            const active = status === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setStatus(t.key)}
                className={cn(
                  'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition',
                  active
                    ? 'bg-brand-burgundy text-white'
                    : 'bg-brand-ivory text-brand-charcoal/70 hover:bg-brand-champagne',
                )}
              >
                {t.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-brand-champagne bg-white py-16 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-brand-gold/60" />
          <p className="mt-3 font-serif text-xl text-brand-charcoal">No orders found</p>
          <p className="mt-1 text-xs text-brand-charcoal/55">
            New customer orders will appear here automatically.
          </p>
        </div>
      ) : (
        <>
          {/* MOBILE ORDER CARDS (< md) */}
          <div className="space-y-3 md:hidden">
            {filtered.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setSelected(o)}
                className="flex w-full flex-col gap-2.5 rounded-xl border border-brand-champagne bg-white p-4 text-left shadow-2xs active:bg-brand-ivory/60"
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif text-lg font-medium text-brand-charcoal">
                    {o.order_number}
                  </span>
                  <span className="text-sm font-semibold text-brand-burgundy">
                    {formatINR(o.total_amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-brand-charcoal/70">
                  <span>
                    {o.customer_name} · {o.customer_phone}
                  </span>
                  <span>{o.items.length} item(s)</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge status={o.status} />
                    <StatusBadge status={o.payment_status} />
                  </div>
                  <span className="inline-flex items-center text-[11px] font-medium text-brand-gold">
                    Manage <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* DESKTOP TABLE (md+) */}
          <div className="hidden overflow-hidden rounded-xl border border-brand-champagne bg-white shadow-2xs md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brand-champagne bg-brand-ivory/50 text-left text-[11px] uppercase tracking-widest text-brand-charcoal/55">
                  <th className="px-4 py-3.5">Order</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Items</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => setSelected(o)}
                    className="cursor-pointer border-b border-brand-champagne/60 last:border-0 hover:bg-brand-ivory/60"
                  >
                    <td className="px-4 py-3.5 font-medium text-brand-burgundy">
                      {o.order_number}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="block font-medium">{o.customer_name}</span>
                      <span className="text-xs text-brand-charcoal/50">
                        {o.customer_phone}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-brand-charcoal/70">
                      {o.items.length} pc(s)
                    </td>
                    <td className="px-4 py-3.5 font-semibold">
                      {formatINR(o.total_amount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={o.payment_status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-brand-charcoal/50">
                      {formatDateTime(o.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selected ? (
        <OrderDrawer
          order={selected}
          busy={busy}
          onClose={() => setSelected(null)}
          onPatch={(body) => patch(selected.id, body)}
        />
      ) : null}
    </div>
  );
}

function OrderDrawer({
  order,
  busy,
  onClose,
  onPatch,
}: {
  order: Order;
  busy: boolean;
  onClose: () => void;
  onPatch: (body: Record<string, unknown>) => void;
}) {
  const [tracking, setTracking] = useState(order.tracking_number ?? '');
  const [courier, setCourier] = useState(order.courier ?? '');
  const [notes, setNotes] = useState(order.admin_notes ?? '');
  const [refundAmount, setRefundAmount] = useState(
    String(order.refund_amount || order.total_amount),
  );
  const [refundReason, setRefundReason] = useState(order.refund_reason ?? '');

  const canPay = order.status === 'PENDING_PAYMENT';
  const canPack = order.status === 'PAID';
  const canShip = order.status === 'PACKED';
  const canDeliver = order.status === 'SHIPPED';

  const cleanPhone = order.customer_phone.replace(/\D/g, '');
  const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  const waText = encodeURIComponent(
    `Hi ${order.customer_name}! Thank you for your Allure Adorn order (${order.order_number}). Current status: ${order.status.replace(/_/g, ' ')}.`,
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-stretch sm:justify-end">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-xs" onClick={onClose} />
      <div className="relative flex max-h-[93vh] w-full flex-col overflow-hidden rounded-t-2xl bg-brand-ivory shadow-2xl sm:max-h-full sm:max-w-lg sm:rounded-none">
        <div className="flex items-center justify-between border-b border-brand-champagne bg-white px-5 py-4">
          <div>
            <h2 className="font-serif text-2xl">{order.order_number}</h2>
            <p className="text-xs text-brand-charcoal/50">{formatDateTime(order.created_at)}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Quick Status & Fulfilment Stepper */}
          <div className="rounded-xl border border-brand-champagne bg-white p-4">
            <div className="mb-3 flex flex-wrap gap-2">
              <StatusBadge status={order.status} />
              <StatusBadge status={order.payment_status} />
              {order.refund_status !== 'NONE' ? (
                <StatusBadge status={order.refund_status} />
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              {canPay ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onPatch({ action: 'PAY' })}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-burgundy px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
                >
                  <CheckCircle2 className="h-4 w-4" /> Mark Paid
                </button>
              ) : null}
              {canPack ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onPatch({ status: 'PACKED' })}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-burgundy px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
                >
                  <PackageCheck className="h-4 w-4" /> Mark Packed
                </button>
              ) : null}
              {canShip ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    onPatch({
                      status: 'SHIPPED',
                      tracking_number: tracking,
                      courier,
                    })
                  }
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-burgundy px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
                >
                  <Truck className="h-4 w-4" /> Mark Shipped
                </button>
              ) : null}
              {canDeliver ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onPatch({ status: 'DELIVERED' })}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
                >
                  <CheckCircle2 className="h-4 w-4" /> Mark Delivered
                </button>
              ) : null}
              {order.status !== 'CANCELLED' && order.status !== 'RETURNED' ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    onPatch({ status: 'CANCELLED', note: 'Cancelled by admin' })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  <Ban className="h-3.5 w-3.5" /> Cancel
                </button>
              ) : null}
            </div>

            {(order.status === 'PACKED' || order.status === 'SHIPPED') && (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <input
                  className={inputCls}
                  placeholder="Courier (e.g. Delhivery)"
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                />
                <input
                  className={inputCls}
                  placeholder="Tracking Number"
                  value={tracking}
                  onChange={(e) => setTracking(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Customer + 1-Tap Call / WhatsApp */}
          <div className="rounded-xl border border-brand-champagne bg-white p-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand-charcoal/55">
              Customer &amp; Delivery
            </h3>
            <p className="font-medium text-brand-charcoal">{order.customer_name}</p>
            <p className="text-xs text-brand-charcoal/65">{order.customer_email}</p>
            <p className="mt-2 text-xs leading-relaxed text-brand-charcoal/75">
              {order.shipping_address.line1}
              {order.shipping_address.line2 ? `, ${order.shipping_address.line2}` : ''}
              <br />
              {order.shipping_address.city}, {order.shipping_address.state}{' '}
              {order.shipping_address.pincode}
            </p>

            <div className="mt-3 flex gap-2">
              <a
                href={`https://wa.me/${waPhone}?text=${waText}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
              <a
                href={`tel:${order.customer_phone}`}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-brand-champagne bg-brand-ivory py-2 text-xs font-semibold text-brand-charcoal"
              >
                <Phone className="h-3.5 w-3.5" /> Call {order.customer_phone}
              </a>
            </div>
          </div>

          {/* Items */}
          <div className="rounded-xl border border-brand-champagne bg-white p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-brand-charcoal/55">
              Ordered Pieces
            </h3>
            <ul className="space-y-3">
              {order.items.map((it, i) => (
                <li key={i} className="flex items-center gap-3 text-sm">
                  <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded bg-brand-champagne">
                    <SafeImage src={it.image} alt={it.name} fill sizes="40px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{it.name}</p>
                    <p className="text-xs text-brand-charcoal/50">
                      {formatINR(it.price)} × {it.qty}
                    </p>
                  </div>
                  <span className="font-medium">{formatINR(it.total)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 space-y-1 border-t border-brand-champagne pt-3 text-sm">
              <div className="flex justify-between text-xs text-brand-charcoal/60">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-brand-charcoal/60">
                <span>Shipping</span>
                <span>{order.shipping_fee === 0 ? 'Free' : formatINR(order.shipping_fee)}</span>
              </div>
              <div className="flex justify-between pt-1 font-semibold">
                <span>Total</span>
                <span>{formatINR(order.total_amount)}</span>
              </div>
            </div>
          </div>

          {/* Notes & Refund */}
          <div className="space-y-3 rounded-xl border border-brand-champagne bg-white p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-charcoal/55">
              Notes &amp; Refunds
            </h3>
            <textarea
              rows={2}
              placeholder="Private staff notes…"
              className={inputCls}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <button
              type="button"
              onClick={() => onPatch({ admin_notes: notes })}
              disabled={busy}
              className="rounded-lg border border-brand-champagne px-4 py-2 text-xs font-semibold hover:border-brand-gold"
            >
              Save Notes
            </button>

            <div className="grid grid-cols-2 gap-2 border-t border-brand-champagne pt-3">
              <input
                className={inputCls}
                placeholder="Refund ₹"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                inputMode="numeric"
              />
              <input
                className={inputCls}
                placeholder="Reason"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onPatch({
                    refund: {
                      status: 'NEEDS_REFUND',
                      amount: Number(refundAmount),
                      reason: refundReason,
                    },
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-brand-champagne px-3 py-1.5 text-xs font-medium"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Flag Refund
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onPatch({
                    refund: {
                      status: 'REFUNDED',
                      amount: Number(refundAmount),
                      reason: refundReason,
                    },
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-brand-champagne px-3 py-1.5 text-xs font-medium"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark Refunded
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('Delete this order permanently?'))
                onPatch({ delete: true });
            }}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete Order
          </button>
        </div>
      </div>
    </div>
  );
}
