import Link from 'next/link';
import ProductGrid from '@/components/store/ProductGrid';
import { DiamondMotif } from '@/components/store/DiamondMotif';
import { getActiveProducts, searchProducts } from '@/lib/store';
import { CATEGORY_LABELS } from '@/lib/format';
import { Product, ProductCategory } from '@/types';

export const metadata = {
  title: 'Shop Boutique | Allure Adorn',
  description:
    'Browse our full collection of anti-tarnish jewellery, signature bangles and Navira home decor.',
};

export const dynamic = 'force-dynamic';

const CATEGORY_TABS: { label: string; href: string }[] = [
  { label: 'All Pieces', href: '/shop' },
  { label: 'New Arrivals', href: '/shop?filter=new' },
  { label: 'Anti-Tarnish', href: '/shop?filter=anti-tarnish' },
  { label: 'Earrings', href: '/shop?category=EARRINGS' },
  { label: 'Necklaces', href: '/shop?category=NECKLACES' },
  { label: 'Rings', href: '/shop?category=RINGS' },
  { label: 'Bangles', href: '/bangles' },
  { label: 'Home Decor', href: '/home-decor' },
];

export default async function ShopPage({
  searchParams,
}: {
  searchParams: { category?: string; q?: string; filter?: string; sort?: string };
}) {
  const { category, q, filter, sort } = searchParams;
  let products: Product[] = [];
  let title = 'The Boutique';

  if (q) {
    products = await searchProducts(q);
    title = `Results for “${q}”`;
  } else {
    products = await getActiveProducts();
    if (filter === 'new') {
      products = products.filter((p) => p.is_new_arrival);
      title = 'New Arrivals';
    } else if (filter === 'bestsellers') {
      products = products.filter((p) => p.is_bestseller);
      title = 'Most Loved Pieces';
    } else if (filter === 'anti-tarnish') {
      products = products.filter((p) => p.is_anti_tarnish);
      title = 'Anti-Tarnish Edit';
    } else if (category && category in CATEGORY_LABELS) {
      products = products.filter(
        (p) => p.category === (category as ProductCategory),
      );
      title = CATEGORY_LABELS[category];
    }
  }

  if (sort === 'price-asc')
    products = [...products].sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc')
    products = [...products].sort((a, b) => b.price - a.price);
  else if (sort === 'new')
    products = [...products]
      .filter((p) => p.is_new_arrival)
      .concat(products.filter((p) => !p.is_new_arrival));

  const sortLink = (s: string) => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (q) params.set('q', q);
    if (filter) params.set('filter', filter);
    params.set('sort', s);
    return `/shop?${params.toString()}`;
  };

  return (
    <div className="bg-brand-ivory">
      <div className="border-b border-brand-champagne bg-brand-champagne/35 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-[10px] uppercase tracking-[0.35em] text-brand-gold">
            Allure Adorn · Curated Catalogue
          </p>
          <h1 className="mt-2 font-serif text-3xl font-light sm:text-5xl">
            {title}
          </h1>
          <div className="flex justify-center py-3">
            <DiamondMotif className="text-xs" />
          </div>
          <p className="text-xs uppercase tracking-widest text-brand-charcoal/55">
            {products.length} {products.length === 1 ? 'piece' : 'pieces'}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* Swipeable Mobile Filter Strip + Sort Pills */}
        <div className="mb-8 flex flex-col gap-4 border-b border-brand-champagne pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {CATEGORY_TABS.map((tab) => {
              const active =
                tab.href === '/shop'
                  ? !category && !filter && !q
                  : category
                    ? tab.href.includes(`category=${category}`)
                    : filter
                      ? tab.href.includes(`filter=${filter}`)
                      : false;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`shrink-0 border px-4 py-2 text-[11px] font-medium uppercase tracking-[0.18em] transition ${
                    active
                      ? 'border-brand-burgundy bg-brand-burgundy text-white'
                      : 'border-brand-champagne bg-white/80 text-brand-charcoal/75 hover:border-brand-gold'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-[11px] uppercase tracking-wider text-brand-charcoal/45">
              Sort:
            </span>
            {[
              { key: 'new', label: 'Newest' },
              { key: 'price-asc', label: 'Price: Low–High' },
              { key: 'price-desc', label: 'Price: High–Low' },
            ].map((s) => (
              <Link
                key={s.key}
                href={sortLink(s.key)}
                className={`border px-2.5 py-1 text-[11px] transition ${
                  sort === s.key
                    ? 'border-brand-burgundy bg-brand-burgundy/10 font-medium text-brand-burgundy'
                    : 'border-brand-champagne bg-white/60 text-brand-charcoal/70 hover:border-brand-gold'
                }`}
              >
                {s.label}
              </Link>
            ))}
          </div>
        </div>

        <ProductGrid
          products={products}
          emptyMessage="No pieces match your search — try exploring all jewellery or bangles."
        />
      </div>
    </div>
  );
}
