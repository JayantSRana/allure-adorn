'use client';

import Link from 'next/link';
import { Minus, Plus, X, ShoppingBag } from 'lucide-react';
import { useCart } from '@/lib/cart-context';
import { formatINR } from '@/lib/format';
import { DiamondMotif } from '@/components/store/DiamondMotif';
import SafeImage from '@/components/ui/SafeImage';

export default function CartPage() {
  const { lines, subtotal, setQty, remove, hydrated } = useCart();

  return (
    <div className="bg-brand-ivory py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="font-serif text-4xl font-light">Your Shopping Bag</h1>
          <div className="flex justify-center py-3">
            <DiamondMotif className="text-sm" />
          </div>
        </div>

        {!hydrated ? (
          <div className="py-20 text-center text-brand-charcoal/50">Loading…</div>
        ) : lines.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-20 text-center">
            <ShoppingBag className="h-12 w-12 text-brand-gold" />
            <p className="font-serif text-2xl">Your bag is empty</p>
            <Link
              href="/shop"
              className="mt-2 bg-brand-burgundy px-8 py-3.5 text-xs uppercase tracking-widest text-white"
            >
              Explore Boutique
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-3 lg:gap-10">
            <div className="lg:col-span-2">
              <ul className="divide-y divide-brand-champagne border-y border-brand-champagne bg-white/70 px-4">
                {lines.map((l) => (
                  <li key={`${l.product_id}-${l.size ?? ''}`} className="flex gap-4 py-5">
                    <Link
                      href={`/product/${l.slug}`}
                      className="relative h-28 w-22 shrink-0 overflow-hidden border border-brand-champagne bg-brand-champagne sm:h-32 sm:w-24"
                    >
                      <SafeImage src={l.image} alt={l.name} fill sizes="96px" className="object-cover" />
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex justify-between gap-2">
                        <Link
                          href={`/product/${l.slug}`}
                          className="font-serif text-lg hover:text-brand-burgundy"
                        >
                          {l.name}
                        </Link>
                        <button
                          onClick={() => remove(l.product_id, l.size)}
                          aria-label="Remove"
                          className="text-brand-charcoal/40 hover:text-brand-burgundy"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      {l.size ? (
                        <span className="text-xs text-brand-charcoal/55">Size: {l.size}</span>
                      ) : null}
                      <div className="mt-auto flex items-center justify-between pt-3">
                        <div className="flex items-center border border-brand-champagne bg-white">
                          <button
                            onClick={() => setQty(l.product_id, l.size, l.qty - 1)}
                            className="px-3 py-2 hover:text-brand-burgundy"
                            aria-label="Decrease"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[2rem] text-center text-sm font-medium">
                            {l.qty}
                          </span>
                          <button
                            onClick={() => setQty(l.product_id, l.size, l.qty + 1)}
                            className="px-3 py-2 hover:text-brand-burgundy"
                            aria-label="Increase"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-base font-semibold">
                          {formatINR(l.price * l.qty)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="h-fit border border-brand-champagne bg-white p-6 shadow-2xs">
              <h2 className="font-serif text-2xl">Order Summary</h2>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-brand-charcoal/60">
                  <span>Shipping</span>
                  <span>{subtotal >= 3000 ? 'Complimentary' : formatINR(150)}</span>
                </div>
              </div>
              <div className="mt-4 flex justify-between border-t border-brand-champagne pt-4 font-serif text-xl font-semibold">
                <span>Total</span>
                <span>{formatINR(subtotal >= 3000 ? subtotal : subtotal + 150)}</span>
              </div>
              <Link
                href="/checkout"
                className="mt-6 block w-full bg-brand-burgundy py-4 text-center text-xs font-semibold uppercase tracking-[0.22em] text-white hover:bg-brand-charcoal"
              >
                Proceed to Checkout
              </Link>
              <Link
                href="/shop"
                className="mt-2.5 block w-full border border-brand-burgundy py-3.5 text-center text-xs font-semibold uppercase tracking-[0.2em] text-brand-burgundy hover:bg-brand-burgundy hover:text-white"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
