'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import {
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  MessageCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Star,
  ShieldCheck,
  Truck,
  Gift,
  RotateCcw,
  Check,
} from 'lucide-react';
import { Product } from '@/types';
import { formatINR, discountPercent, CATEGORY_LABELS } from '@/lib/format';
import { useCart } from '@/lib/cart-context';
import { useWishlist } from '@/lib/wishlist-context';
import SafeImage from '@/components/ui/SafeImage';
import { cn } from '@/lib/utils';

function Collapsible({
  title,
  children,
  defaultOpen,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="border-b border-brand-champagne">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between py-4 text-left text-xs font-medium uppercase tracking-[0.2em] text-brand-charcoal"
      >
        {title}
        <ChevronDown
          className={cn('h-4 w-4 text-brand-gold transition-transform', open && 'rotate-180')}
        />
      </button>
      {open ? (
        <div className="pb-5 text-sm leading-relaxed text-brand-charcoal/75">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export default function ProductDetail({ product }: { product: Product }) {
  const { add, openCart } = useCart();
  const router = useRouter();
  const images =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : ['/editorial/editorial-1.jpg'];

  const [active, setActive] = useState(0);
  const [size, setSize] = useState(product.size_options[0] ?? '');
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const { has: hasWished, toggle: toggleWished } = useWishlist();
  const wished = hasWished(product.id);

  const off = discountPercent(product.price, product.compare_at_price);
  const whatsapp = '9115503135';
  const soldOut = product.stock <= 0;

  const addLine = (goToCheckout = false) => {
    if (soldOut) return;
    add({
      product_id: product.id,
      slug: product.slug,
      name: product.name,
      image: images[0],
      price: product.price,
      qty,
      size: size || undefined,
      anti_tarnish: product.is_anti_tarnish,
    });
    if (goToCheckout) {
      router.push('/checkout');
    } else {
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1400);
      openCart();
    }
  };

  const prevImg = () => setActive((i) => (i - 1 + images.length) % images.length);
  const nextImg = () => setActive((i) => (i + 1) % images.length);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Swipeable Photo Gallery */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
          {images.length > 1 ? (
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto sm:flex-col">
              {images.map((img, i) => (
                <button
                  key={img + i}
                  type="button"
                  onClick={() => setActive(i)}
                  className={cn(
                    'relative h-20 w-16 shrink-0 overflow-hidden border-2 transition',
                    active === i
                      ? 'border-brand-burgundy'
                      : 'border-brand-champagne opacity-70 hover:opacity-100',
                  )}
                  aria-label={`View image ${i + 1}`}
                >
                  <SafeImage src={img} alt="" fill sizes="64px" className="object-cover" />
                </button>
              ))}
            </div>
          ) : null}

          <div
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || images.length <= 1) return;
              const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
              if (Math.abs(delta) > 40) {
                if (delta < 0) nextImg();
                else prevImg();
              }
              touchStartX.current = null;
            }}
            className="relative aspect-[4/5] flex-1 overflow-hidden border border-brand-champagne bg-brand-champagne"
          >
            <SafeImage
              src={images[active]}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />

            {off > 0 ? (
              <span className="absolute left-3.5 top-3.5 bg-brand-gold px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em] text-white shadow">
                Save {off}%
              </span>
            ) : null}

            <button
              type="button"
              onClick={() => toggleWished(product.id)}
              aria-label="Save to wishlist"
              className="absolute right-3.5 top-3.5 rounded-full border border-brand-champagne bg-brand-ivory/90 p-2.5 text-brand-charcoal shadow-xs backdrop-blur-xs transition hover:text-brand-burgundy"
            >
              <Heart
                className={cn('h-5 w-5', wished && 'fill-brand-burgundy text-brand-burgundy')}
              />
            </button>

            {images.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={prevImg}
                  aria-label="Previous photo"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-full bg-brand-ivory/85 p-2 text-brand-charcoal shadow backdrop-blur-xs"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={nextImg}
                  aria-label="Next photo"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full bg-brand-ivory/85 p-2 text-brand-charcoal shadow backdrop-blur-xs"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <span className="absolute bottom-3 right-3 rounded-full bg-brand-charcoal/70 px-2.5 py-0.5 text-[10px] tracking-widest text-white backdrop-blur-xs">
                  {active + 1} / {images.length}
                </span>
              </>
            ) : null}
          </div>
        </div>

        {/* Product Details */}
        <div>
          <p className="mb-2 text-[11px] uppercase tracking-[0.3em] text-brand-gold">
            {product.sub_category ||
              CATEGORY_LABELS[product.category] ||
              product.category}
          </p>
          <h1 className="font-serif text-3xl font-light tracking-wide text-brand-charcoal sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-3 flex items-center gap-2 text-sm text-brand-charcoal/60">
            <span className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={cn(
                    'h-3.5 w-3.5',
                    i < Math.round(product.rating_avg || 5)
                      ? 'fill-brand-gold text-brand-gold'
                      : 'text-brand-champagne',
                  )}
                />
              ))}
            </span>
            <span className="text-xs">
              {product.rating_count > 0
                ? `${product.rating_avg.toFixed(1)} (${product.rating_count} verified)`
                : 'Boutique Signature'}
            </span>
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="font-serif text-3xl font-medium text-brand-charcoal">
              {formatINR(product.price)}
            </span>
            {product.compare_at_price && product.compare_at_price > product.price ? (
              <span className="text-lg text-brand-charcoal/40 line-through">
                {formatINR(product.compare_at_price)}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-brand-charcoal/50">
            Inclusive of all taxes · Free shipping above ₹3,000
          </p>

          {product.description_short ? (
            <p className="mt-5 text-sm leading-relaxed text-brand-charcoal/80">
              {product.description_short}
            </p>
          ) : null}

          {/* Size Selector */}
          {product.size_options.length > 0 ? (
            <div className="mt-6">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand-charcoal/70">
                Select Size: <span className="text-brand-burgundy">{size}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.size_options.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={cn(
                      'min-w-[3.25rem] border px-4 py-2.5 text-xs font-semibold tracking-wider transition',
                      size === s
                        ? 'border-brand-burgundy bg-brand-burgundy text-white shadow-xs'
                        : 'border-brand-champagne bg-white hover:border-brand-gold',
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Quantity + Stock */}
          <div className="mt-6 flex items-center gap-4">
            <div className="flex items-center border border-brand-champagne bg-white">
              <button
                type="button"
                onClick={() => setQty((n) => Math.max(1, n - 1))}
                aria-label="Decrease"
                className="px-3.5 py-3 hover:text-brand-burgundy"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[2.5rem] text-center text-sm font-medium">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((n) => n + 1)}
                aria-label="Increase"
                className="px-3.5 py-3 hover:text-brand-burgundy"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <span
              className={cn(
                'text-xs font-medium',
                soldOut
                  ? 'text-red-600'
                  : product.stock <= 4
                    ? 'text-amber-700'
                    : 'text-emerald-700',
              )}
            >
              {soldOut
                ? 'Currently Out of Stock'
                : product.stock <= 4
                  ? `Only ${product.stock} left in stock!`
                  : 'In Stock · Ready to Dispatch'}
            </span>
          </div>

          {/* Desktop Action Buttons */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => addLine(false)}
              disabled={soldOut}
              className="flex items-center justify-center gap-2 bg-brand-burgundy py-4 text-xs font-medium uppercase tracking-[0.22em] text-white shadow-md transition hover:bg-brand-charcoal disabled:opacity-40"
            >
              {addedFeedback ? (
                <>
                  <Check className="h-4 w-4 text-brand-gold" /> ADDED TO BAG
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" /> ADD TO BAG
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => addLine(true)}
              disabled={soldOut}
              className="border border-brand-burgundy bg-white py-4 text-xs font-medium uppercase tracking-[0.22em] text-brand-burgundy transition hover:bg-brand-burgundy hover:text-white disabled:opacity-40"
            >
              BUY IT NOW
            </button>
          </div>

          {/* WhatsApp Enquiry */}
          <div className="mt-4">
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                `Hi Allure Adorn! I'd like to ask about "${product.name}" (${formatINR(product.price)}).`,
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-xs font-medium text-brand-charcoal/70 underline-offset-4 hover:text-brand-burgundy hover:underline"
            >
              <MessageCircle className="h-4 w-4 text-brand-gold" /> Ask our Stylist about this piece on WhatsApp
            </a>
          </div>

          {/* 4-Box Luxury Assurance Strip */}
          <div className="mt-7 grid grid-cols-2 gap-2.5 border-y border-brand-champagne py-5">
            <div className="flex items-center gap-2.5 text-xs text-brand-charcoal/80">
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand-gold" />
              <span>{product.is_anti_tarnish ? 'Anti-Tarnish Finish' : 'Quality Checked'}</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-brand-charcoal/80">
              <Gift className="h-4 w-4 shrink-0 text-brand-gold" />
              <span>Gift-Ready Packaging</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-brand-charcoal/80">
              <Truck className="h-4 w-4 shrink-0 text-brand-gold" />
              <span>COD &amp; Express Delivery</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-brand-charcoal/80">
              <RotateCcw className="h-4 w-4 shrink-0 text-brand-gold" />
              <span>7-Day Easy Exchange</span>
            </div>
          </div>

          {/* Accordions */}
          <div className="mt-4">
            {product.description_long ? (
              <Collapsible title="Story & Styling" defaultOpen>
                <p>{product.description_long}</p>
              </Collapsible>
            ) : null}
            <Collapsible title="Material & Craftsmanship">
              <ul className="space-y-1.5">
                {product.material ? (
                  <li>
                    <span className="text-brand-charcoal/50">Material:</span> {product.material}
                  </li>
                ) : null}
                {product.finish ? (
                  <li>
                    <span className="text-brand-charcoal/50">Finish:</span> {product.finish}
                  </li>
                ) : null}
                {product.colour ? (
                  <li>
                    <span className="text-brand-charcoal/50">Colour:</span> {product.colour}
                  </li>
                ) : null}
                {product.dimensions ? (
                  <li>
                    <span className="text-brand-charcoal/50">Dimensions:</span> {product.dimensions}
                  </li>
                ) : null}
              </ul>
            </Collapsible>
            <Collapsible title="Shipping & Returns">
              <p>
                Dispatched within 2–4 business days in signature protective packaging.
                Complimentary shipping on orders above ₹3,000. 7-day hassle-free exchange on
                unused pieces in original packaging.
              </p>
            </Collapsible>
          </div>
        </div>
      </div>

      {/* STICKY MOBILE BOTTOM BUY BAR */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-brand-champagne bg-brand-ivory/95 px-4 py-3 shadow-[0_-6px_24px_rgba(0,0,0,0.1)] backdrop-blur-md lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-[10px] uppercase tracking-wider text-brand-charcoal/55">
            {size ? `Size ${size}` : product.category}
          </p>
          <p className="font-serif text-lg font-semibold text-brand-charcoal">
            {formatINR(product.price)}
          </p>
        </div>
        <button
          type="button"
          disabled={soldOut}
          onClick={() => addLine(false)}
          className="flex flex-1 items-center justify-center gap-1.5 bg-brand-burgundy py-3.5 text-xs font-semibold uppercase tracking-widest text-white shadow disabled:opacity-40"
        >
          <ShoppingBag className="h-4 w-4" />
          {soldOut ? 'Sold Out' : addedFeedback ? 'Added ✓' : 'Add to Bag'}
        </button>
        <button
          type="button"
          disabled={soldOut}
          onClick={() => addLine(true)}
          className="border border-brand-burgundy bg-white px-4 py-3.5 text-xs font-semibold uppercase tracking-widest text-brand-burgundy disabled:opacity-40"
        >
          Buy Now
        </button>
      </div>
    </div>
  );
}
