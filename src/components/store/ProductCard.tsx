'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag, Check } from 'lucide-react';
import { Product } from '@/types';
import { formatINR, discountPercent, CATEGORY_LABELS } from '@/lib/format';
import { useCart } from '@/lib/cart-context';
import { useWishlist } from '@/lib/wishlist-context';
import SafeImage from '@/components/ui/SafeImage';
import { cn } from '@/lib/utils';

export default function ProductCard({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  const { add, openCart } = useCart();
  const { has, toggle } = useWishlist();
  const [added, setAdded] = useState(false);

  const wished = has(product.id);
  const off = discountPercent(product.price, product.compare_at_price);
  const primaryImg = product.images?.[0] || '/editorial/editorial-1.jpg';
  const hover = product.hover_image || product.images?.[1] || primaryImg;
  const soldOut = product.stock <= 0;

  const handleQuickAdd = () => {
    if (soldOut) return;
    add({
      product_id: product.id,
      slug: product.slug,
      name: product.name,
      image: primaryImg,
      price: product.price,
      size: product.size_options?.[0] || undefined,
      anti_tarnish: product.is_anti_tarnish,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
    openCart();
  };

  return (
    <div
      className={cn(
        'group relative flex flex-col border border-brand-champagne/80 bg-white/80 p-2 shadow-2xs transition-all duration-500 hover:border-brand-gold hover:shadow-[0_14px_34px_-12px_rgba(107,31,36,0.14)] sm:p-2.5',
        className,
      )}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-brand-champagne">
        <Link href={`/product/${product.slug}`} aria-label={product.name}>
          <SafeImage
            src={primaryImg}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className={cn(
              'object-cover transition-all duration-700 lg:group-hover:scale-105',
              hover !== primaryImg && 'lg:group-hover:opacity-0',
            )}
          />
          {hover !== primaryImg ? (
            <SafeImage
              src={hover}
              alt={`${product.name} alternate view`}
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              className="hidden object-cover opacity-0 transition-all duration-700 lg:block lg:group-hover:scale-105 lg:group-hover:opacity-100"
            />
          ) : null}
        </Link>

        {/* Top Left Badges */}
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1 sm:left-2.5 sm:top-2.5">
          {soldOut ? (
            <span className="bg-brand-charcoal px-2 py-0.5 text-[9px] uppercase tracking-[0.18em] text-white">
              Sold Out
            </span>
          ) : null}
          {!soldOut && product.is_new_arrival ? (
            <span className="bg-brand-burgundy px-2 py-0.5 text-[9px] uppercase tracking-[0.18em] text-white">
              New
            </span>
          ) : null}
          {!soldOut && off > 0 ? (
            <span className="bg-brand-gold px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.16em] text-white">
              {off}% Off
            </span>
          ) : null}
          {product.is_anti_tarnish ? (
            <span className="border border-brand-gold/80 bg-brand-ivory/95 px-1.5 py-0.5 text-[8px] uppercase tracking-[0.16em] text-brand-gold backdrop-blur-xs sm:text-[9px]">
              Anti-Tarnish
            </span>
          ) : null}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={() => toggle(product.id)}
          aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={wished}
          className="absolute right-2 top-2 rounded-full border border-brand-champagne/80 bg-brand-ivory/90 p-2 text-brand-charcoal shadow-xs backdrop-blur-xs transition hover:border-brand-burgundy hover:text-brand-burgundy sm:right-2.5 sm:top-2.5"
        >
          <Heart
            className={cn(
              'h-3.5 w-3.5 transition-transform active:scale-125 sm:h-4 sm:w-4',
              wished && 'fill-brand-burgundy text-brand-burgundy',
            )}
          />
        </button>

        {/* Desktop Slide-Up Quick Add Bar */}
        <div className="absolute inset-x-0 bottom-0 hidden translate-y-full p-2.5 transition-transform duration-300 ease-out lg:block lg:group-hover:translate-y-0">
          <button
            type="button"
            disabled={soldOut}
            onClick={handleQuickAdd}
            className={cn(
              'flex w-full items-center justify-center gap-2 py-2.5 text-[10px] font-medium uppercase tracking-[0.22em] text-white shadow-md transition',
              soldOut
                ? 'cursor-not-allowed bg-brand-charcoal/60'
                : added
                  ? 'bg-brand-charcoal'
                  : 'bg-brand-burgundy hover:bg-brand-charcoal',
            )}
          >
            {soldOut ? (
              'OUT OF STOCK'
            ) : added ? (
              <>
                <Check className="h-3.5 w-3.5 text-brand-gold" /> ADDED TO BAG
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" /> ADD TO BAG
              </>
            )}
          </button>
        </div>
      </div>

      {/* Product Info */}
      <div className="flex flex-1 flex-col justify-between px-1 pb-1 pt-3 text-center">
        <div>
          <p className="truncate text-[9px] uppercase tracking-[0.26em] text-brand-gold">
            {product.sub_category ||
              CATEGORY_LABELS[product.category] ||
              product.category}
          </p>
          <Link href={`/product/${product.slug}`}>
            <h3 className="mt-1 line-clamp-1 font-serif text-base leading-snug text-brand-charcoal transition hover:text-brand-burgundy sm:text-lg">
              {product.name}
            </h3>
          </Link>
        </div>

        <div>
          <div className="mt-1.5 flex items-center justify-center gap-2 text-sm">
            <span className="font-semibold text-brand-charcoal">
              {formatINR(product.price)}
            </span>
            {product.compare_at_price &&
            product.compare_at_price > product.price ? (
              <span className="text-xs text-brand-charcoal/40 line-through">
                {formatINR(product.compare_at_price)}
              </span>
            ) : null}
          </div>

          {/* Always-accessible Mobile Add-to-Bag Button */}
          <button
            type="button"
            disabled={soldOut}
            onClick={handleQuickAdd}
            className={cn(
              'mt-2.5 flex w-full items-center justify-center gap-1.5 py-2 text-[10px] font-medium uppercase tracking-[0.18em] transition active:scale-[0.98] lg:hidden',
              soldOut
                ? 'border border-brand-champagne bg-brand-ivory text-brand-charcoal/40'
                : added
                  ? 'bg-brand-charcoal text-white'
                  : 'border border-brand-burgundy/80 bg-brand-burgundy text-white',
            )}
          >
            {soldOut ? (
              'Sold Out'
            ) : added ? (
              <>
                <Check className="h-3 w-3 text-brand-gold" /> Added
              </>
            ) : (
              <>
                <ShoppingBag className="h-3 w-3" /> Add to Bag
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
