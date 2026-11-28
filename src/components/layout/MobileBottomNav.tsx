'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Sparkles, CircleDot, Heart, ShoppingBag } from 'lucide-react';
import { useCart } from '@/lib/cart-context';
import { useWishlist } from '@/lib/wishlist-context';
import { cn } from '@/lib/utils';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { count, openCart, hydrated } = useCart();
  const { count: wishCount, hydrated: wishHydrated } = useWishlist();

  // Hide on product detail pages where the sticky Add-to-Bag bar takes priority, or checkout
  if (pathname.startsWith('/product/') || pathname.startsWith('/checkout')) {
    return null;
  }

  const tabs = [
    { href: '/', label: 'Home', icon: Home, active: pathname === '/' },
    {
      href: '/shop',
      label: 'Boutique',
      icon: Sparkles,
      active: pathname.startsWith('/shop') || pathname.startsWith('/collections'),
    },
    {
      href: '/bangles',
      label: 'Bangles',
      icon: CircleDot,
      active: pathname.startsWith('/bangles'),
    },
    {
      href: '/wishlist',
      label: 'Saved',
      icon: Heart,
      active: pathname.startsWith('/wishlist'),
      badge: wishHydrated ? wishCount : 0,
    },
  ];

  return (
    <nav
      aria-label="Mobile storefront navigation"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-brand-champagne bg-brand-ivory/95 px-1 py-1.5 shadow-[0_-6px_24px_rgba(23,23,23,0.08)] backdrop-blur-md lg:hidden"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={cn(
            'relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium tracking-wide transition',
            tab.active ? 'text-brand-burgundy' : 'text-brand-charcoal/60',
          )}
        >
          <div className="relative">
            <tab.icon
              className={cn(
                'h-5 w-5 transition',
                tab.active ? 'text-brand-burgundy' : 'text-brand-charcoal/55',
              )}
            />
            {tab.badge && tab.badge > 0 ? (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-burgundy px-1 text-[9px] font-semibold text-white">
                {tab.badge}
              </span>
            ) : null}
          </div>
          <span>{tab.label}</span>
        </Link>
      ))}

      <button
        type="button"
        onClick={openCart}
        className="relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium tracking-wide text-brand-charcoal/60 active:text-brand-burgundy"
      >
        <div className="relative">
          <ShoppingBag className="h-5 w-5 text-brand-charcoal/55" />
          {hydrated && count > 0 ? (
            <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-burgundy px-1 text-[9px] font-semibold text-white">
              {count}
            </span>
          ) : null}
        </div>
        <span>Bag</span>
      </button>
    </nav>
  );
}
