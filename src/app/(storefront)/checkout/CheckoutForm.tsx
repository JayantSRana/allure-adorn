'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { ShieldCheck, Lock } from 'lucide-react';
import { useCart } from '@/lib/cart-context';
import { formatINR } from '@/lib/format';
import { DiamondMotif } from '@/components/store/DiamondMotif';
import SafeImage from '@/components/ui/SafeImage';

interface Settings {
  cod_enabled: boolean;
  free_shipping_threshold: number;
  shipping_fee_flat: number;
  store_open: boolean;
}

const inputCls =
  'w-full border border-brand-champagne bg-white px-4 py-3.5 text-sm outline-none transition focus:border-brand-burgundy';

export default function CheckoutForm({ settings }: { settings: Settings }) {
  const { lines, subtotal, clear, hydrated } = useCart();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [method, setMethod] = useState<'COD' | 'RAZORPAY_UPI'>(
    settings.cod_enabled ? 'COD' : 'RAZORPAY_UPI',
  );

  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
    notes: '',
  });

  const shipping =
    subtotal >= settings.free_shipping_threshold ? 0 : settings.shipping_fee_flat;
  const total = subtotal + shipping;

  const set =
    (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = form.customer_phone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (lines.length === 0) {
      setError('Your bag is empty.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: form.customer_name,
          customer_phone: digits,
          customer_email: form.customer_email,
          shipping_address: {
            line1: form.line1,
            line2: form.line2,
            city: form.city,
            state: form.state,
            pincode: form.pincode,
            country: form.country,
          },
          notes: form.notes,
          payment_method: method,
          items: lines.map((l) => ({
            product_id: l.product_id,
            slug: l.slug,
            name: l.name,
            image: l.image,
            price: l.price,
            cost_price: Math.round(l.price * 0.45),
            qty: l.qty,
            total: l.price * l.qty,
            total_cost: Math.round(l.price * 0.45) * l.qty,
            size: l.size,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.order)
        throw new Error(data.error || 'Could not place order');
      clear();
      router.push(`/order/${data.order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setSubmitting(false);
    }
  };

  if (hydrated && lines.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="font-serif text-2xl">Your bag is empty</p>
        <p className="mt-2 text-sm text-brand-charcoal/60">
          Add your favourite pieces before checking out.
        </p>
        <Link
          href="/shop"
          className="mt-5 inline-block bg-brand-burgundy px-8 py-3.5 text-xs uppercase tracking-widest text-white"
        >
          Explore Boutique
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-3 lg:gap-10">
      <div className="space-y-6 lg:col-span-2">
        <section className="border border-brand-champagne bg-white p-5 sm:p-6">
          <h2 className="mb-4 font-serif text-xl">1. Contact Details</h2>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <input
              className={inputCls}
              placeholder="Full name *"
              required
              value={form.customer_name}
              onChange={set('customer_name')}
            />
            <input
              className={inputCls}
              placeholder="10-digit WhatsApp / Mobile number *"
              required
              value={form.customer_phone}
              onChange={set('customer_phone')}
              inputMode="tel"
            />
            <input
              className={`${inputCls} sm:col-span-2`}
              type="email"
              placeholder="Email address (for order receipt) *"
              required
              value={form.customer_email}
              onChange={set('customer_email')}
            />
          </div>
        </section>

        <section className="border border-brand-champagne bg-white p-5 sm:p-6">
          <h2 className="mb-4 font-serif text-xl">2. Delivery Address</h2>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <input
              className={`${inputCls} sm:col-span-2`}
              placeholder="House / Flat No., Building, Street *"
              required
              value={form.line1}
              onChange={set('line1')}
            />
            <input
              className={`${inputCls} sm:col-span-2`}
              placeholder="Area, Landmark (optional)"
              value={form.line2}
              onChange={set('line2')}
            />
            <input
              className={inputCls}
              placeholder="City *"
              required
              value={form.city}
              onChange={set('city')}
            />
            <input
              className={inputCls}
              placeholder="State *"
              required
              value={form.state}
              onChange={set('state')}
            />
            <input
              className={inputCls}
              placeholder="PIN Code *"
              required
              value={form.pincode}
              onChange={set('pincode')}
              inputMode="numeric"
            />
            <input
              className={inputCls}
              placeholder="Country *"
              required
              value={form.country}
              onChange={set('country')}
            />
            <textarea
              className={`${inputCls} sm:col-span-2`}
              placeholder="Gift note or delivery instructions (optional)"
              rows={2}
              value={form.notes}
              onChange={set('notes')}
            />
          </div>
        </section>

        <section className="border border-brand-champagne bg-white p-5 sm:p-6">
          <h2 className="mb-4 font-serif text-xl">3. Payment Method</h2>
          <div className="space-y-3">
            {settings.cod_enabled ? (
              <label
                className={`flex cursor-pointer items-center gap-3 border p-4 text-sm transition ${
                  method === 'COD'
                    ? 'border-brand-burgundy bg-brand-champagne/30 font-medium'
                    : 'border-brand-champagne'
                }`}
              >
                <input
                  type="radio"
                  name="method"
                  checked={method === 'COD'}
                  onChange={() => setMethod('COD')}
                />
                <span>Cash on Delivery (Pay when your parcel arrives)</span>
              </label>
            ) : null}
            <label
              className={`flex cursor-pointer items-center gap-3 border p-4 text-sm transition ${
                method === 'RAZORPAY_UPI'
                  ? 'border-brand-burgundy bg-brand-champagne/30 font-medium'
                  : 'border-brand-champagne'
              }`}
            >
              <input
                type="radio"
                name="method"
                checked={method === 'RAZORPAY_UPI'}
                onChange={() => setMethod('RAZORPAY_UPI')}
              />
              <span>UPI / Google Pay / Card / Net Banking</span>
            </label>
          </div>
        </section>
      </div>

      {/* Summary Card */}
      <div className="h-fit border border-brand-champagne bg-white p-5 shadow-xs sm:p-6">
        <h2 className="font-serif text-2xl">Order Summary</h2>
        <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
          {lines.map((l) => (
            <div key={`${l.product_id}-${l.size ?? ''}`} className="flex gap-3">
              <div className="relative h-16 w-14 shrink-0 overflow-hidden bg-brand-champagne">
                <SafeImage src={l.image} alt={l.name} fill sizes="56px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1 text-xs">
                <p className="truncate font-medium leading-snug">{l.name}</p>
                <p className="mt-0.5 text-brand-charcoal/55">
                  Qty {l.qty}
                  {l.size ? ` · Size ${l.size}` : ''}
                </p>
              </div>
              <span className="text-xs font-semibold">{formatINR(l.price * l.qty)}</span>
            </div>
          ))}
        </div>

        <div className="mt-5 space-y-2 border-t border-brand-champagne pt-4 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatINR(subtotal)}</span>
          </div>
          <div className="flex justify-between text-brand-charcoal/65">
            <span>Shipping</span>
            <span>{shipping === 0 ? 'Complimentary' : formatINR(shipping)}</span>
          </div>
          <div className="flex justify-between border-t border-brand-champagne pt-3 font-serif text-xl font-semibold">
            <span>Total</span>
            <span>{formatINR(total)}</span>
          </div>
        </div>

        {error ? (
          <p className="mt-4 bg-red-50 p-2.5 text-xs font-medium text-red-700">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="mt-5 flex w-full items-center justify-center gap-2 bg-brand-burgundy py-4 text-xs font-semibold uppercase tracking-[0.22em] text-white shadow-md transition hover:bg-brand-charcoal disabled:opacity-50"
        >
          <Lock className="h-3.5 w-3.5 text-brand-gold" />
          {submitting ? 'Confirming Order…' : `Complete Order · ${formatINR(total)}`}
        </button>

        <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-brand-charcoal/55">
          <ShieldCheck className="h-4 w-4 text-brand-gold" />
          <span>Gift-ready protective boutique box included</span>
        </div>
        <div className="mt-3 flex justify-center">
          <DiamondMotif className="text-xs" />
        </div>
      </div>
    </form>
  );
}
