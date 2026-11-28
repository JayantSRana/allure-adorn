import Link from 'next/link';
import {
  Globe,
  Package,
  MousePointerClick,
  Headphones,
  ShieldCheck,
  Sparkles,
  Truck,
  Heart,
  Award,
  Star,
  ArrowRight,
  Camera,
  LucideIcon,
} from 'lucide-react';
import HeroSlideshow from '@/components/store/HeroSlideshow';
import LuxuryMarquee from '@/components/store/LuxuryMarquee';
import Reveal from '@/components/store/Reveal';
import ProductGrid from '@/components/store/ProductGrid';
import NewsletterForm from '@/components/store/NewsletterForm';
import { SectionHeading, DiamondMotif } from '@/components/store/DiamondMotif';
import SafeImage from '@/components/ui/SafeImage';
import {
  getNewArrivals,
  getBestsellers,
  getAntiTarnish,
  getFeaturedCollection,
  getCollectionById,
  getProductsByCategories,
  getProductsByCategory,
  getProductsByIds,
  getHomepageReviews,
  getActiveHomepageSections,
  collectionSlug,
} from '@/lib/store';
import { HomepageSection, ServiceIconName } from '@/types';

export const dynamic = 'force-dynamic';

const ICON_MAP: Record<ServiceIconName, LucideIcon> = {
  Globe,
  Package,
  MousePointerClick,
  Headphones,
  ShieldCheck,
  Sparkles,
  Truck,
  Heart,
  Award,
};

function themeClasses(theme?: HomepageSection['config']['theme']) {
  switch (theme) {
    case 'burgundy':
      return 'bg-brand-burgundy text-white';
    case 'charcoal':
      return 'bg-brand-charcoal text-white';
    case 'champagne':
      return 'bg-brand-champagne/35 text-brand-charcoal';
    default:
      return 'bg-brand-ivory text-brand-charcoal';
  }
}

export default async function Home() {
  const [
    sections,
    newArrivals,
    bestsellers,
    antiTarnish,
    defaultFeatured,
    homeDecor,
    reviews,
  ] = await Promise.all([
    getActiveHomepageSections(),
    getNewArrivals(24),
    getBestsellers(24),
    getAntiTarnish(12),
    getFeaturedCollection(),
    getProductsByCategories([
      'CANDLES',
      'VASES',
      'WALL_ART',
      'TABLESCAPE',
      'HOME_DECOR',
    ]),
    getHomepageReviews(12),
  ]);

  const renderedSections = await Promise.all(
    sections.map(async (sec) => {
      switch (sec.type) {
        case 'HERO_SLIDESHOW': {
          const slides = sec.config.slides || [];
          return (
            <div key={sec.id}>
              <HeroSlideshow slides={slides} />
              <LuxuryMarquee />
            </div>
          );
        }

        case 'CATEGORY_SHOWCASE': {
          const cards = (sec.config.category_cards || []).filter(
            (c) => c.is_active !== false,
          );
          if (cards.length === 0) return null;
          return (
            <section
              key={sec.id}
              className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
            >
              <Reveal>
                <SectionHeading title={sec.title} subtitle={sec.subtitle} />
                <div className="mt-10 grid grid-cols-2 gap-3.5 sm:mt-12 sm:gap-5 md:grid-cols-3 lg:grid-cols-6">
                  {cards.map((c) => (
                    <Link
                      key={c.id || c.href}
                      href={c.href}
                      className="group relative overflow-hidden border border-brand-champagne bg-white p-1.5 shadow-2xs transition duration-500 hover:-translate-y-1 hover:border-brand-gold hover:shadow-lg"
                    >
                      <div className="relative aspect-[3/4] overflow-hidden bg-brand-champagne">
                        <SafeImage
                          src={c.img}
                          alt={c.label}
                          fill
                          sizes="(max-width:768px) 50vw, 16vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-brand-charcoal/80 via-brand-charcoal/20 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-3 text-center text-white">
                          <p className="font-serif text-lg tracking-wide sm:text-xl">
                            {c.label}
                          </p>
                          <p className="mt-0.5 text-[9px] uppercase tracking-[0.22em] text-brand-gold">
                            {c.tagline}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </Reveal>
            </section>
          );
        }

        case 'NEW_ARRIVALS': {
          const limit = sec.config.limit || 4;
          const items = newArrivals.slice(0, limit);
          if (items.length === 0) return null;
          return (
            <section
              key={sec.id}
              className={`${themeClasses(sec.config.theme || 'champagne')} py-14 sm:py-20`}
            >
              <Reveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.32em] text-brand-gold">
                      Just Landed
                    </p>
                    <h2 className="mt-1 font-serif text-3xl font-light sm:text-4xl">
                      {sec.title}
                    </h2>
                    {sec.subtitle ? (
                      <p className="mt-1 text-xs text-brand-charcoal/65">
                        {sec.subtitle}
                      </p>
                    ) : null}
                  </div>
                  {sec.config.cta_text ? (
                    <Link
                      href={sec.config.cta_href || '/shop?filter=new'}
                      className="inline-flex items-center gap-2 border-b border-brand-gold pb-1 text-xs font-medium uppercase tracking-[0.2em] text-brand-burgundy transition hover:text-brand-gold"
                    >
                      {sec.config.cta_text} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </div>
                <ProductGrid products={items} />
              </Reveal>
            </section>
          );
        }

        case 'BESTSELLERS': {
          const limit = sec.config.limit || 4;
          const items = bestsellers.slice(0, limit);
          if (items.length === 0) return null;
          return (
            <section
              key={sec.id}
              className={`${themeClasses(sec.config.theme || 'ivory')} py-14 sm:py-20`}
            >
              <Reveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.32em] text-brand-gold">
                      Client Favourites
                    </p>
                    <h2 className="mt-1 font-serif text-3xl font-light sm:text-4xl">
                      {sec.title}
                    </h2>
                    {sec.subtitle ? (
                      <p className="mt-1 text-xs text-brand-charcoal/65">
                        {sec.subtitle}
                      </p>
                    ) : null}
                  </div>
                  {sec.config.cta_text ? (
                    <Link
                      href={sec.config.cta_href || '/shop?filter=bestsellers'}
                      className="inline-flex items-center gap-2 border-b border-brand-gold pb-1 text-xs font-medium uppercase tracking-[0.2em] text-brand-burgundy transition hover:text-brand-gold"
                    >
                      {sec.config.cta_text} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </div>
                <ProductGrid products={items} />
              </Reveal>
            </section>
          );
        }

        case 'FEATURED_COLLECTION': {
          const col = sec.config.collection_id
            ? await getCollectionById(sec.config.collection_id)
            : defaultFeatured;
          if (!col) return null;
          const heroImg = sec.config.image || col.hero_image;
          const desc = sec.config.body_text || col.description;
          const href =
            sec.config.cta_href || `/collections/${collectionSlug(col)}`;
          return (
            <section
              key={sec.id}
              className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
            >
              <Reveal className="grid items-center gap-8 border border-brand-champagne bg-white p-4 shadow-xs sm:p-8 lg:grid-cols-2 lg:gap-14 lg:p-12">
                <div className="relative aspect-[4/5] overflow-hidden border border-brand-gold/30 bg-brand-champagne">
                  <SafeImage
                    src={heroImg}
                    alt={sec.title || col.name}
                    fill
                    sizes="(max-width:1024px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 hover:scale-105"
                  />
                </div>
                <div className="max-w-md py-2">
                  <p className="text-[11px] uppercase tracking-[0.35em] text-brand-gold">
                    {sec.eyebrow || 'Featured Collection'}
                  </p>
                  <h2 className="mt-3 font-serif text-3xl font-light sm:text-5xl">
                    {sec.title || col.name}
                  </h2>
                  <div className="py-4">
                    <DiamondMotif className="text-sm" />
                  </div>
                  <p className="text-sm leading-relaxed text-brand-charcoal/75 sm:text-base">
                    {desc}
                  </p>
                  <Link
                    href={href}
                    className="mt-7 inline-flex items-center gap-2.5 bg-brand-burgundy px-8 py-4 text-xs font-medium uppercase tracking-[0.22em] text-white transition hover:bg-brand-charcoal"
                  >
                    <span>{sec.config.cta_text || 'EXPLORE THE COLLECTION'}</span>
                    <ArrowRight className="h-4 w-4 text-brand-gold" />
                  </Link>
                </div>
              </Reveal>
            </section>
          );
        }

        case 'BRAND_PROMISE': {
          const limit = sec.config.limit || 3;
          const items = antiTarnish.slice(0, limit);
          const isDark =
            (sec.config.theme || 'burgundy') === 'burgundy' ||
            sec.config.theme === 'charcoal';
          return (
            <section
              key={sec.id}
              className={`${themeClasses(sec.config.theme || 'burgundy')} py-14 sm:py-20`}
            >
              <Reveal className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
                <div className="order-2 lg:order-1">
                  <p className="text-[11px] uppercase tracking-[0.35em] text-brand-gold">
                    {sec.eyebrow || 'Our Promise'}
                  </p>
                  <h2 className="mt-3 font-serif text-3xl font-light sm:text-5xl">
                    {sec.title}
                  </h2>
                  <div className="py-4">
                    <DiamondMotif className="text-sm" />
                  </div>
                  <p
                    className={`max-w-md text-sm leading-relaxed sm:text-base ${
                      isDark ? 'text-white/85' : 'text-brand-charcoal/80'
                    }`}
                  >
                    {sec.config.body_text}
                  </p>
                  {sec.config.cta_text ? (
                    <Link
                      href={sec.config.cta_href || '/shop?filter=anti-tarnish'}
                      className={`mt-8 inline-flex items-center gap-2 border px-8 py-3.5 text-xs uppercase tracking-[0.22em] transition ${
                        isDark
                          ? 'border-brand-gold bg-white/5 text-white hover:bg-white hover:text-brand-burgundy'
                          : 'border-brand-burgundy text-brand-burgundy hover:bg-brand-burgundy hover:text-white'
                      }`}
                    >
                      <span>{sec.config.cta_text}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </div>
                <div className="order-1 grid grid-cols-3 gap-2.5 sm:gap-4 lg:order-2">
                  {items.map((p) => (
                    <Link
                      key={p.id}
                      href={`/product/${p.slug}`}
                      className="group relative aspect-[3/4] overflow-hidden border border-brand-gold/40 bg-brand-champagne p-1"
                    >
                      <div className="relative h-full w-full overflow-hidden">
                        <SafeImage
                          src={p.images?.[0]}
                          alt={p.name}
                          fill
                          sizes="(max-width:768px) 33vw, 20vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                    </Link>
                  ))}
                </div>
              </Reveal>
            </section>
          );
        }

        case 'PROMO_BANNER': {
          const isDark =
            (sec.config.theme || 'burgundy') === 'burgundy' ||
            sec.config.theme === 'charcoal';
          return (
            <section
              key={sec.id}
              className={`${themeClasses(sec.config.theme || 'burgundy')} py-14 sm:py-16`}
            >
              <Reveal
                className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${
                  sec.config.image
                    ? 'grid items-center gap-8 lg:grid-cols-2'
                    : 'text-center'
                }`}
              >
                <div>
                  {sec.config.badge_text ? (
                    <span className="mb-3 inline-block border border-brand-gold px-3.5 py-1 text-[10px] uppercase tracking-[0.3em] text-brand-gold">
                      {sec.config.badge_text}
                    </span>
                  ) : null}
                  {sec.eyebrow ? (
                    <p className="text-[11px] uppercase tracking-[0.35em] text-brand-gold">
                      {sec.eyebrow}
                    </p>
                  ) : null}
                  <h2 className="mt-2 font-serif text-3xl font-light sm:text-4xl">
                    {sec.title}
                  </h2>
                  {sec.subtitle ? (
                    <p
                      className={`mt-2 text-sm ${
                        isDark ? 'text-white/85' : 'text-brand-charcoal/75'
                      }`}
                    >
                      {sec.subtitle}
                    </p>
                  ) : null}
                  <div className="py-3">
                    <DiamondMotif className="text-sm" />
                  </div>
                  {sec.config.body_text ? (
                    <p
                      className={`mx-auto max-w-xl text-sm leading-relaxed ${
                        isDark ? 'text-white/80' : 'text-brand-charcoal/75'
                      }`}
                    >
                      {sec.config.body_text}
                    </p>
                  ) : null}
                  {sec.config.cta_text ? (
                    <Link
                      href={sec.config.cta_href || '/shop'}
                      className={`mt-6 inline-block px-8 py-3.5 text-xs uppercase tracking-[0.22em] transition ${
                        isDark
                          ? 'bg-white text-brand-burgundy hover:bg-brand-champagne'
                          : 'bg-brand-burgundy text-white hover:bg-brand-charcoal'
                      }`}
                    >
                      {sec.config.cta_text}
                    </Link>
                  ) : null}
                </div>
                {sec.config.image ? (
                  <div className="relative aspect-[16/10] overflow-hidden border border-brand-gold/30 bg-brand-champagne">
                    <SafeImage
                      src={sec.config.image}
                      alt={sec.title}
                      fill
                      sizes="(max-width:1024px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                ) : null}
              </Reveal>
            </section>
          );
        }

        case 'CUSTOM_PRODUCT_GRID': {
          const limit = sec.config.limit || 4;
          const items =
            sec.config.product_ids && sec.config.product_ids.length > 0
              ? await getProductsByIds(sec.config.product_ids)
              : await getProductsByCategory(
                  sec.config.filter_category || 'JEWELLERY',
                );
          const sliced = items.slice(0, limit);
          if (sliced.length === 0) return null;
          return (
            <section
              key={sec.id}
              className={`${themeClasses(sec.config.theme || 'ivory')} py-14 sm:py-20`}
            >
              <Reveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <SectionHeading title={sec.title} subtitle={sec.subtitle} />
                <div className="mt-10 sm:mt-12">
                  <ProductGrid products={sliced} />
                </div>
                {sec.config.cta_text ? (
                  <div className="mt-10 text-center">
                    <Link
                      href={sec.config.cta_href || '/shop'}
                      className="inline-block border border-brand-burgundy px-8 py-3.5 text-xs uppercase tracking-[0.22em] text-brand-burgundy transition hover:bg-brand-burgundy hover:text-white"
                    >
                      {sec.config.cta_text}
                    </Link>
                  </div>
                ) : null}
              </Reveal>
            </section>
          );
        }

        case 'HOME_DECOR_SHOWCASE': {
          const limit = sec.config.limit || 4;
          const items = homeDecor.slice(0, limit);
          if (items.length === 0) return null;
          return (
            <section
              key={sec.id}
              className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
            >
              <Reveal>
                <SectionHeading title={sec.title} subtitle={sec.subtitle} />
                <div className="mt-10 sm:mt-12">
                  <ProductGrid products={items} />
                </div>
                {sec.config.cta_text ? (
                  <div className="mt-10 text-center">
                    <Link
                      href={sec.config.cta_href || '/home-decor'}
                      className="inline-flex items-center gap-2 border border-brand-burgundy px-8 py-3.5 text-xs uppercase tracking-[0.22em] text-brand-burgundy transition hover:bg-brand-burgundy hover:text-white"
                    >
                      <span>{sec.config.cta_text}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ) : null}
              </Reveal>
            </section>
          );
        }

        case 'INSTAGRAM_FEED': {
          const images = sec.config.instagram_images || [];
          const igUrl =
            sec.config.instagram_url || 'https://www.instagram.com/allureadorn.in';
          if (images.length === 0) return null;
          return (
            <section key={sec.id} className="bg-brand-champagne/35 py-14 sm:py-20">
              <Reveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <SectionHeading title={sec.title} subtitle={sec.subtitle} />
                <div className="mt-10 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                  {images.map((imgSrc, i) => (
                    <a
                      key={i}
                      href={igUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="group relative aspect-square overflow-hidden border border-brand-champagne bg-brand-champagne"
                    >
                      <SafeImage
                        src={imgSrc}
                        alt="Allure Adorn Instagram"
                        fill
                        sizes="(max-width:640px) 50vw, 16vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-brand-charcoal/0 transition duration-300 group-hover:bg-brand-charcoal/35">
                        <Camera className="h-6 w-6 text-white opacity-0 transition duration-300 group-hover:opacity-100" />
                      </div>
                    </a>
                  ))}
                </div>
                <div className="mt-10 text-center">
                  <a
                    href={igUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 bg-brand-burgundy px-8 py-3.5 text-xs uppercase tracking-[0.22em] text-white transition hover:bg-brand-charcoal"
                  >
                    <Camera className="h-4 w-4 text-brand-gold" />
                    <span>{sec.config.cta_text || 'FOLLOW US'}</span>
                  </a>
                </div>
              </Reveal>
            </section>
          );
        }

        case 'REVIEWS_SHOWCASE': {
          const limit = sec.config.limit || 4;
          const items = reviews.slice(0, limit);
          if (items.length === 0) return null;
          return (
            <section
              key={sec.id}
              className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
            >
              <Reveal>
                <SectionHeading title={sec.title} subtitle={sec.subtitle} />
                <div className="mt-10 grid gap-5 sm:mt-12 md:grid-cols-2 lg:grid-cols-4">
                  {items.map((r) => (
                    <div
                      key={r.id}
                      className="border border-brand-champagne bg-white p-6 shadow-2xs"
                    >
                      <span className="flex gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < r.rating
                                ? 'fill-brand-gold text-brand-gold'
                                : 'text-brand-champagne'
                            }`}
                          />
                        ))}
                      </span>
                      <p className="mt-3 text-sm leading-relaxed text-brand-charcoal/80">
                        &ldquo;{r.body}&rdquo;
                      </p>
                      <p className="mt-4 text-[10px] uppercase tracking-[0.25em] text-brand-gold">
                        Verified Patron
                      </p>
                      <p className="text-xs font-medium text-brand-charcoal/70">
                        {r.customer_name}
                      </p>
                    </div>
                  ))}
                </div>
              </Reveal>
            </section>
          );
        }

        case 'SERVICE_STRIP': {
          const badges = (sec.config.service_badges || []).filter(
            (b) => b.is_active !== false,
          );
          if (badges.length === 0) return null;
          return (
            <section
              key={sec.id}
              className="border-y border-brand-champagne bg-white/70 py-12 sm:py-16"
            >
              <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:px-6 lg:grid-cols-4 lg:gap-8 lg:px-8">
                {badges.map((s) => {
                  const IconComp = ICON_MAP[s.icon] || Globe;
                  return (
                    <div
                      key={s.id || s.title}
                      className="flex flex-col items-center border border-brand-champagne/60 bg-brand-ivory/50 p-5 text-center"
                    >
                      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-brand-gold/40 bg-white">
                        <IconComp className="h-5 w-5 text-brand-gold" />
                      </div>
                      <h3 className="mt-3.5 font-serif text-base sm:text-lg">
                        {s.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-brand-charcoal/60">
                        {s.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        }

        case 'NEWSLETTER': {
          return (
            <section
              key={sec.id}
              className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-20"
            >
              <Reveal>
                <SectionHeading title={sec.title} subtitle={sec.subtitle} />
                <NewsletterForm />
              </Reveal>
            </section>
          );
        }

        default:
          return null;
      }
    }),
  );

  return <div className="bg-brand-ivory">{renderedSections}</div>;
}
