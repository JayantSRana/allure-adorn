import Link from 'next/link';
import {
  ArrowUpRight,
  Gem,
  LayoutTemplate,
  Receipt,
  Percent,
} from 'lucide-react';
import {
  AdminPageHeader,
  Card,
  StatCard,
  BarList,
  RangeTabs,
} from '@/components/admin/ui';
import DemoActions from '@/components/admin/DemoActions';
import { ensureDatabase } from '@/lib/db';
import {
  computeDashboard,
  DATE_RANGES,
  DateRange,
} from '@/lib/analytics';
import { formatINR } from '@/lib/format';
import { ProductCategory } from '@/types';

export const dynamic = 'force-dynamic';

const LAUNCHPAD = [
  {
    href: '/admin/products',
    title: 'Add / Edit Products',
    sub: 'Upload photos, set prices & stock',
    icon: Gem,
    primary: true,
  },
  {
    href: '/admin/content',
    title: 'Customize Website',
    sub: 'Edit banners, slides & sections',
    icon: LayoutTemplate,
    primary: false,
  },
  {
    href: '/admin/orders',
    title: 'Manage Orders',
    sub: 'Pack, ship & WhatsApp customers',
    icon: Receipt,
    primary: false,
  },
  {
    href: '/admin/discounts',
    title: 'Offers & Shipping',
    sub: 'Discounts, COD & delivery fees',
    icon: Percent,
    primary: false,
  },
];

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: { range?: string };
}) {
  const range = (
    DATE_RANGES.some((r) => r.key === searchParams.range)
      ? searchParams.range
      : 'all'
  ) as DateRange;

  const db = await ensureDatabase();
  const categoryLookup: Record<string, ProductCategory> = {};
  db.products.forEach((p) => (categoryLookup[p.id] = p.category));

  const stats = computeDashboard(db.orders, range, categoryLookup);
  const lowStock = db.products.filter((p) => p.stock <= 3 && p.is_active).length;
  const pendingApproval = db.reviews.filter((r) => !r.is_approved).length;
  const unreadMessages = db.messages.filter((m) => !m.is_handled).length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Welcome Back"
        subtitle="Manage your boutique products, website sections, and orders in one tap."
        action={<DemoActions />}
      />

      {/* 1-Tap Quick Launchpad (Mobile-First!) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {LAUNCHPAD.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`group flex flex-col justify-between rounded-xl border p-4 shadow-2xs transition active:scale-[0.99] ${
              item.primary
                ? 'border-brand-burgundy bg-brand-burgundy text-white'
                : 'border-brand-champagne bg-white text-brand-charcoal hover:border-brand-gold'
            }`}
          >
            <div className="flex items-center justify-between">
              <item.icon
                className={`h-5 w-5 ${
                  item.primary ? 'text-brand-gold' : 'text-brand-burgundy'
                }`}
              />
              <ArrowUpRight
                className={`h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                  item.primary ? 'text-white/70' : 'text-brand-gold'
                }`}
              />
            </div>
            <div className="mt-3">
              <p className="font-serif text-lg leading-snug">{item.title}</p>
              <p
                className={`mt-0.5 text-xs ${
                  item.primary ? 'text-white/75' : 'text-brand-charcoal/55'
                }`}
              >
                {item.sub}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Attention Alerts */}
      {(lowStock > 0 || pendingApproval > 0 || unreadMessages > 0) && (
        <div className="flex flex-wrap gap-2.5">
          {lowStock > 0 ? (
            <Link
              href="/admin/products"
              className="rounded-full border border-amber-200 bg-amber-50 px-4 py-1.5 text-xs font-medium text-amber-800"
            >
              ⚠️ {lowStock} product(s) low in stock
            </Link>
          ) : null}
          {pendingApproval > 0 ? (
            <Link
              href="/admin/reviews"
              className="rounded-full border border-brand-champagne bg-white px-4 py-1.5 text-xs font-medium text-brand-burgundy"
            >
              ⭐ {pendingApproval} review(s) awaiting approval
            </Link>
          ) : null}
          {unreadMessages > 0 ? (
            <Link
              href="/admin/inbox"
              className="rounded-full border border-brand-champagne bg-white px-4 py-1.5 text-xs font-medium text-brand-burgundy"
            >
              ✉️ {unreadMessages} new customer message(s)
            </Link>
          ) : null}
        </div>
      )}

      {/* Analytics Range Filter */}
      <div>
        <RangeTabs basePath="/admin" active={range} ranges={DATE_RANGES} />
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Net Revenue"
          value={formatINR(stats.netRevenue)}
          hint={`${stats.paidOrderCount} paid orders`}
          accent
        />
        <StatCard
          label="Gross Profit"
          value={formatINR(stats.grossProfit)}
          hint={`Margin ${stats.profitMargin.toFixed(0)}%`}
        />
        <StatCard
          label="Total Orders"
          value={String(stats.totalOrders)}
          hint={`${stats.pendingCount} awaiting payment`}
        />
        <StatCard
          label="Avg. Order Value"
          value={formatINR(stats.aov)}
          hint={`${stats.unitsSold} pieces sold`}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="rounded-xl bg-white">
          <h2 className="mb-4 font-serif text-xl">Top Best-Selling Pieces</h2>
          <BarList
            items={stats.topProducts.map((p) => ({
              label: p.name,
              value: p.qty,
              sub: formatINR(p.revenue),
            }))}
            emptyLabel="No paid orders yet — tap 'Seed demo orders' above to preview."
            valueFormat={(n) => `${n} sold`}
          />
        </Card>

        <Card className="rounded-xl bg-white">
          <h2 className="mb-4 font-serif text-xl">Sales by Category</h2>
          <BarList
            items={stats.categoryShare.map((c) => ({
              label: c.category,
              value: Math.round(c.percent),
              sub: formatINR(c.revenue),
            }))}
            emptyLabel="No category sales in this period yet."
            valueFormat={(n) => `${n}%`}
          />
        </Card>
      </div>
    </div>
  );
}
