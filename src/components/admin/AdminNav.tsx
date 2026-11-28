'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Receipt,
  Gem,
  FolderOpen,
  Sofa,
  Star,
  Percent,
  Settings,
  LogOut,
  ExternalLink,
  Inbox,
  LayoutTemplate,
  FileSpreadsheet,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { logoutAdmin } from '@/app/admin/actions';

const NAV_GROUPS = [
  {
    heading: 'Overview & Website',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/admin/content', label: 'Website Builder', icon: LayoutTemplate },
    ],
  },
  {
    heading: 'Catalogue',
    items: [
      { href: '/admin/products', label: 'All Products', icon: Gem },
      { href: '/admin/home-decor', label: 'Home Decor', icon: Sofa },
      { href: '/admin/collections', label: 'Collections', icon: FolderOpen },
    ],
  },
  {
    heading: 'Orders & Customers',
    items: [
      { href: '/admin/orders', label: 'Orders', icon: Receipt },
      { href: '/admin/inbox', label: 'Messages & Leads', icon: Inbox },
      { href: '/admin/reviews', label: 'Reviews', icon: Star },
    ],
  },
  {
    heading: 'Store Setup',
    items: [
      { href: '/admin/discounts', label: 'Offers & Shipping', icon: Percent },
      { href: '/admin/sheets', label: 'Google Sheets', icon: FileSpreadsheet },
      { href: '/admin/settings', label: 'Settings & PIN', icon: Settings },
    ],
  },
];

const MOBILE_BOTTOM_TABS = [
  { href: '/admin', label: 'Home', icon: LayoutDashboard },
  { href: '/admin/orders', label: 'Orders', icon: Receipt },
  { href: '/admin/products', label: 'Products', icon: Gem },
  { href: '/admin/content', label: 'Website', icon: LayoutTemplate },
];

export default function AdminNav() {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cloudOnline, setCloudOnline] = useState<boolean | null>(null);

  useEffect(() => {
    fetch('/api/admin/cloud', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setCloudOnline(Boolean(d.connected));
      })
      .catch(() => setCloudOnline(false));
  }, [pathname]);

  const isActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);

  return (
    <>
      {/* ==================== MOBILE TOP HEADER ==================== */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-brand-charcoal px-4 py-3 text-white lg:hidden">
        <Link href="/admin" className="flex flex-col">
          <span className="font-serif text-base tracking-[0.22em]">ALLURE ADORN</span>
          <span className="text-[9px] uppercase tracking-[0.28em] text-brand-gold">
            Admin Studio
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-gold/50 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-brand-ivory"
          >
            <ExternalLink className="h-3 w-3 text-brand-gold" /> Live Store
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open all admin sections"
            className="rounded-lg border border-white/15 p-2 text-white hover:bg-white/10"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* ==================== DESKTOP LEFT SIDEBAR ==================== */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-brand-champagne lg:bg-brand-charcoal lg:text-white">
        <div className="border-b border-white/10 px-6 py-5">
          <Link href="/admin" className="font-serif text-lg tracking-[0.22em]">
            ALLURE ADORN
          </Link>
          <Link href="/admin/settings" className="mt-1 flex items-center gap-2">
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                cloudOnline === null
                  ? 'bg-white/30'
                  : cloudOnline
                    ? 'bg-emerald-400'
                    : 'bg-amber-400',
              )}
            />
            <p className="text-[10px] uppercase tracking-[0.22em] text-brand-gold">
              {cloudOnline === null
                ? 'Checking Cloud…'
                : cloudOnline
                  ? 'Upstash Cloud Live'
                  : 'Connect Upstash →'}
            </p>
          </Link>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">
                {group.heading}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                        active
                          ? 'bg-brand-burgundy text-white shadow-sm'
                          : 'text-white/70 hover:bg-white/8 hover:text-white',
                      )}
                    >
                      <item.icon className={cn('h-4 w-4', active ? 'text-brand-gold' : '')} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-1 border-t border-white/10 p-3">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2.5 text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
          >
            <span className="flex items-center gap-2.5">
              <ExternalLink className="h-4 w-4 text-brand-gold" /> View Live Store
            </span>
          </Link>
          <form action={logoutAdmin}>
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-white/60 transition hover:bg-red-950/40 hover:text-red-200"
            >
              <LogOut className="h-4 w-4" /> Log Out
            </button>
          </form>
        </div>
      </aside>

      {/* ==================== MOBILE SLIDE-OVER MENU ==================== */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />
          <div className="absolute right-0 top-0 flex h-full w-80 max-w-[86vw] flex-col bg-brand-charcoal text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="font-serif text-base tracking-[0.2em]">ALL TOOLS</p>
                <p className="text-[10px] uppercase tracking-widest text-brand-gold">
                  Manage Your Boutique
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.heading}>
                  <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-gold">
                    {group.heading}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const active = isActive(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setDrawerOpen(false)}
                          className={cn(
                            'flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium transition',
                            active
                              ? 'bg-brand-burgundy text-white'
                              : 'bg-white/5 text-white/80 hover:bg-white/10',
                          )}
                        >
                          <span className="flex items-center gap-3">
                            <item.icon className="h-4 w-4 text-brand-gold" />
                            {item.label}
                          </span>
                          <ChevronRight className="h-4 w-4 text-white/35" />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 p-4">
              <form action={logoutAdmin}>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-950/30 py-3 text-xs font-semibold uppercase tracking-widest text-red-200"
                >
                  <LogOut className="h-4 w-4" /> Log Out of Admin
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : null}

      {/* ==================== MOBILE STICKY BOTTOM BAR ==================== */}
      <nav
        aria-label="Admin quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-brand-champagne bg-white/95 px-1 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-md lg:hidden"
      >
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const active = isActive(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium transition',
                active ? 'text-brand-burgundy' : 'text-brand-charcoal/55',
              )}
            >
              <tab.icon
                className={cn('h-5 w-5', active ? 'text-brand-burgundy' : 'text-brand-charcoal/50')}
              />
              <span>{tab.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium text-brand-charcoal/55"
        >
          <Menu className="h-5 w-5 text-brand-charcoal/50" />
          <span>More</span>
        </button>
      </nav>
    </>
  );
}
