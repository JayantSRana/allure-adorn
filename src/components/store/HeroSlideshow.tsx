'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { HeroSlideItem } from '@/types';
import { DiamondMotif } from '@/components/store/DiamondMotif';
import SafeImage from '@/components/ui/SafeImage';

type Slide = Omit<HeroSlideItem, 'id'> & { id?: string };

export default function HeroSlideshow({ slides }: { slides: Slide[] }) {
  const activeSlides = slides.filter((s) => s.is_active !== false);
  const [i, setI] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const t = setInterval(
      () => setI((n) => (n + 1) % activeSlides.length),
      6000,
    );
    return () => clearInterval(t);
  }, [activeSlides.length]);

  if (activeSlides.length === 0) return null;
  const safeIndex = i % activeSlides.length;
  const slide = activeSlides[safeIndex];

  const primaryText = slide.primary_cta_text || 'SHOP JEWELLERY';
  const primaryHref = slide.primary_cta_href || '/shop?category=JEWELLERY';
  const secondaryText = slide.secondary_cta_text ?? 'EXPLORE BANGLES';
  const secondaryHref = slide.secondary_cta_href || '/bangles';

  const prev = () =>
    setI((n) => (n - 1 + activeSlides.length) % activeSlides.length);
  const next = () => setI((n) => (n + 1) % activeSlides.length);

  return (
    <section
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        if (Math.abs(delta) > 45) {
          if (delta < 0) next();
          else prev();
        }
        touchStartX.current = null;
      }}
      className="group relative h-[76vh] min-h-[500px] w-full overflow-hidden bg-brand-charcoal sm:h-[84vh] sm:min-h-[580px]"
    >
      {activeSlides.map((s, idx) => {
        const isCurrent = idx === safeIndex;
        return (
          <div
            key={(s.id || s.image) + idx}
            className={`absolute inset-0 transition-opacity duration-[1200ms] ease-in-out ${
              isCurrent ? 'opacity-100' : 'opacity-0'
            }`}
            aria-hidden={!isCurrent}
          >
            <SafeImage
              src={s.image}
              alt={s.headline}
              fill
              priority={idx === 0}
              sizes="100vw"
              className={`object-cover transition-transform duration-[7000ms] ease-out ${
                isCurrent ? 'scale-105' : 'scale-100'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-charcoal/85 via-brand-charcoal/40 to-brand-charcoal/20 sm:bg-gradient-to-r sm:from-brand-charcoal/75 sm:via-brand-charcoal/35 sm:to-transparent" />
          </div>
        );
      })}

      {/* Desktop Prev / Next Arrows */}
      {activeSlides.length > 1 ? (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label="Previous slide"
            className="absolute left-5 top-1/2 z-20 hidden -translate-y-1/2 border border-white/25 bg-brand-charcoal/35 p-3 text-white/85 backdrop-blur-xs transition hover:border-brand-gold hover:bg-brand-burgundy md:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next slide"
            className="absolute right-5 top-1/2 z-20 hidden -translate-y-1/2 border border-white/25 bg-brand-charcoal/35 p-3 text-white/85 backdrop-blur-xs transition hover:border-brand-gold hover:bg-brand-burgundy md:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      ) : null}

      {/* Content */}
      <div className="relative z-10 mx-auto flex h-full max-w-7xl items-end px-4 pb-16 sm:items-center sm:px-6 sm:pb-0 lg:px-8">
        <div className="max-w-2xl text-white">
          <div className="mb-3 inline-flex items-center gap-2.5 border border-brand-gold/40 bg-brand-charcoal/35 px-3.5 py-1.5 backdrop-blur-xs">
            <DiamondMotif count={2} className="text-[10px]" />
            {slide.eyebrow ? (
              <span className="text-[10px] uppercase tracking-[0.35em] text-brand-gold sm:text-[11px]">
                {slide.eyebrow}
              </span>
            ) : null}
          </div>

          <h1 className="text-balance font-serif text-3xl font-light leading-[1.12] tracking-wide sm:text-5xl lg:text-[62px]">
            {slide.headline}
          </h1>

          {slide.sub ? (
            <p className="mt-3.5 max-w-lg text-xs leading-relaxed text-white/85 sm:mt-5 sm:text-base">
              {slide.sub}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-3 sm:mt-9 sm:gap-4">
            {primaryText ? (
              <Link
                href={primaryHref}
                className="inline-flex flex-1 items-center justify-center gap-2 border border-brand-burgundy bg-brand-burgundy px-6 py-3.5 text-[11px] font-medium uppercase tracking-[0.2em] text-white shadow-lg transition duration-300 hover:border-brand-gold hover:bg-brand-charcoal sm:flex-none sm:px-9 sm:py-4 sm:text-xs"
              >
                <span>{primaryText}</span>
                <ArrowRight className="h-3.5 w-3.5 text-brand-gold" />
              </Link>
            ) : null}
            {secondaryText ? (
              <Link
                href={secondaryHref}
                className="inline-flex flex-1 items-center justify-center border border-white/75 bg-white/10 px-6 py-3.5 text-[11px] font-medium uppercase tracking-[0.2em] text-white backdrop-blur-xs transition duration-300 hover:bg-white hover:text-brand-charcoal sm:flex-none sm:px-9 sm:py-4 sm:text-xs"
              >
                {secondaryText}
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      {/* Slide Dots */}
      {activeSlides.length > 1 ? (
        <div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 sm:bottom-7">
          {activeSlides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setI(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-1.5 transition-all duration-500 ${
                idx === safeIndex
                  ? 'w-10 bg-brand-gold'
                  : 'w-3 bg-white/45 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
