import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProductGrid from '@/components/store/ProductGrid';
import { DiamondMotif } from '@/components/store/DiamondMotif';
import SafeImage from '@/components/ui/SafeImage';
import {
  getCollectionBySlug,
  getCollectionProducts,
  getCollections,
  collectionSlug,
} from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}) {
  const collection = await getCollectionBySlug(params.slug);
  if (!collection) return { title: 'Collection | Allure Adorn' };
  return {
    title: `${collection.name} | Allure Adorn`,
    description:
      collection.description ||
      `Explore the ${collection.name} collection from Allure Adorn.`,
  };
}

export default async function CollectionPage({
  params,
}: {
  params: { slug: string };
}) {
  const collection = await getCollectionBySlug(params.slug);
  if (!collection) notFound();

  const [products, all] = await Promise.all([
    getCollectionProducts(collection),
    getCollections(),
  ]);

  return (
    <div className="bg-brand-ivory">
      <section className="relative h-[300px] w-full overflow-hidden sm:h-[420px]">
        <SafeImage
          src={collection.hero_image}
          alt={collection.name}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-brand-charcoal/50" />
        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <p className="mb-2.5 text-[10px] uppercase tracking-[0.35em] text-brand-gold sm:text-[11px]">
            Curated Edit
          </p>
          <h1 className="font-serif text-3xl font-light tracking-wide text-white sm:text-5xl">
            {collection.name}
          </h1>
          <div className="flex justify-center py-3">
            <DiamondMotif className="text-sm" />
          </div>
          <p className="mx-auto max-w-xl text-xs leading-relaxed text-white/85 sm:text-sm">
            {collection.description}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-brand-champagne pb-5">
          {all.map((c) => (
            <Link
              key={c.id}
              href={`/collections/${collectionSlug(c)}`}
              className={`shrink-0 border px-4 py-2 text-[11px] font-medium uppercase tracking-[0.18em] transition ${
                c.id === collection.id
                  ? 'border-brand-burgundy bg-brand-burgundy text-white'
                  : 'border-brand-champagne bg-white/80 hover:border-brand-gold'
              }`}
            >
              {c.name}
            </Link>
          ))}
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <ProductGrid
          products={products}
          emptyMessage="This collection is being curated. Check back soon."
        />
      </section>
    </div>
  );
}
