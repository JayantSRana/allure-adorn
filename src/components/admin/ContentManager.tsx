'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  RotateCcw,
  X,
  Check,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import {
  HomepageSection,
  SectionType,
  HeroSlideItem,
  CategoryCardItem,
  ServiceBadgeItem,
  ServiceIconName,
  Collection,
  Product,
  ProductCategory,
} from '@/types';
import { SECTION_TYPE_LABELS } from '@/lib/seed-sections';
import { CATEGORY_LABELS, formatINR } from '@/lib/format';
import { SingleImageUploader } from '@/components/admin/ImageUploader';
import SafeImage from '@/components/ui/SafeImage';
import { cn } from '@/lib/utils';

const inputCls =
  'w-full rounded-lg border border-brand-champagne bg-white px-3.5 py-2.5 text-sm text-brand-charcoal outline-none transition focus:border-brand-burgundy';
const labelCls = 'mb-1.5 block text-xs font-semibold text-brand-charcoal/80';

const SERVICE_ICONS: { key: ServiceIconName; label: string }[] = [
  { key: 'Globe', label: 'Globe (Worldwide Shipping)' },
  { key: 'Package', label: 'Gift Box (Packaging)' },
  { key: 'Truck', label: 'Delivery Truck' },
  { key: 'ShieldCheck', label: 'Shield (Anti-Tarnish / Quality)' },
  { key: 'Sparkles', label: 'Sparkles (Handcrafted)' },
  { key: 'Headphones', label: 'Headset (Customer Support)' },
  { key: 'MousePointerClick', label: 'Easy Checkout' },
  { key: 'Heart', label: 'Heart (Loved by Customers)' },
  { key: 'Award', label: 'Award Badge' },
];

const PAGE_DESTINATIONS = [
  { label: 'Shop All Boutique', href: '/shop' },
  { label: 'All Jewellery', href: '/shop?category=JEWELLERY' },
  { label: 'Signature Bangles Page', href: '/bangles' },
  { label: 'Earrings', href: '/shop?category=EARRINGS' },
  { label: 'Necklaces', href: '/shop?category=NECKLACES' },
  { label: 'Rings', href: '/shop?category=RINGS' },
  { label: 'Navira Home Decor Page', href: '/home-decor' },
  { label: 'New Arrivals', href: '/shop?filter=new' },
  { label: 'Best Sellers', href: '/shop?filter=bestsellers' },
  { label: 'Anti-Tarnish Collection', href: '/shop?filter=anti-tarnish' },
  { label: 'The Allure Edit', href: '/collections/the-allure-edit' },
  { label: 'The Wedding Edit', href: '/collections/the-wedding-edit' },
  { label: 'Festive Edit', href: '/collections/festive-edit' },
  { label: 'Our Story (About)', href: '/about' },
  { label: 'Contact Us', href: '/contact' },
];

const CATEGORIES = Object.keys(CATEGORY_LABELS) as ProductCategory[];

function LinkSelector({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string;
  onChange: (href: string) => void;
}) {
  const isPreset = PAGE_DESTINATIONS.some((d) => d.href === value);
  const [customMode, setCustomMode] = useState(!isPreset && Boolean(value));

  return (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="flex gap-2">
        {!customMode ? (
          <select
            className={inputCls}
            value={isPreset ? value : '/shop'}
            onChange={(e) => {
              if (e.target.value === '__custom__') {
                setCustomMode(true);
              } else {
                onChange(e.target.value);
              }
            }}
          >
            {PAGE_DESTINATIONS.map((d) => (
              <option key={d.href} value={d.href}>
                {d.label}
              </option>
            ))}
            <option value="__custom__">Custom link…</option>
          </select>
        ) : (
          <div className="flex w-full gap-1.5">
            <input
              className={inputCls}
              value={value ?? ''}
              placeholder="/shop or https://..."
              onChange={(e) => onChange(e.target.value)}
            />
            <button
              type="button"
              onClick={() => {
                setCustomMode(false);
                onChange('/shop');
              }}
              className="shrink-0 rounded-lg border border-brand-champagne px-2.5 text-xs text-brand-charcoal/60"
            >
              List
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ContentManager({
  initialSections,
  collections,
  products,
}: {
  initialSections: HomepageSection[];
  collections: Collection[];
  products: Product[];
}) {
  const router = useRouter();
  const [sections, setSections] = useState<HomepageSection[]>(initialSections);
  const [editing, setEditing] = useState<HomepageSection | null>(null);
  const [addingModal, setAddingModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const moveSection = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    const reordered = next.map((s, idx) => ({ ...s, order: idx }));
    setSections(reordered);

    await fetch('/api/admin/sections', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sections: reordered }),
    });
    router.refresh();
    showToast('Homepage order saved!');
  };

  const toggleSection = async (section: HomepageSection) => {
    const updatedVal = !section.is_enabled;
    setSections((prev) =>
      prev.map((s) =>
        s.id === section.id ? { ...s, is_enabled: updatedVal } : s,
      ),
    );
    await fetch(`/api/admin/sections/${section.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_enabled: updatedVal }),
    });
    router.refresh();
    showToast(updatedVal ? `"${section.title}" is now visible` : `"${section.title}" hidden`);
  };

  const deleteSection = async (section: HomepageSection) => {
    if (!window.confirm(`Remove "${section.title}" from the homepage?`)) return;
    setSections((prev) =>
      prev
        .filter((s) => s.id !== section.id)
        .map((s, idx) => ({ ...s, order: idx })),
    );
    await fetch(`/api/admin/sections/${section.id}`, { method: 'DELETE' });
    router.refresh();
    showToast('Section removed');
  };

  const addSection = async (type: SectionType) => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/sections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });
      const data = await res.json();
      if (res.ok && data.section) {
        setSections((prev) => [...prev, data.section]);
        setAddingModal(false);
        setEditing(JSON.parse(JSON.stringify(data.section)));
        router.refresh();
        showToast('Section added! Customize it below.');
      }
    } finally {
      setBusy(false);
    }
  };

  const resetToDefault = async () => {
    if (!window.confirm('Restore all homepage sections back to factory defaults?')) return;
    setBusy(true);
    try {
      const res = await fetch('/api/admin/sections', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: true }),
      });
      const data = await res.json();
      if (res.ok && data.sections) {
        setSections(data.sections);
        router.refresh();
        showToast('Restored default layout');
      }
    } finally {
      setBusy(false);
    }
  };

  const saveEditingSection = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/sections/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editing.title,
          subtitle: editing.subtitle,
          eyebrow: editing.eyebrow,
          is_enabled: editing.is_enabled,
          config: editing.config,
        }),
      });
      const data = await res.json();
      if (res.ok && data.section) {
        setSections((prev) =>
          prev.map((s) => (s.id === data.section.id ? data.section : s)),
        );
        setEditing(null);
        router.refresh();
        showToast('Section saved & synced to Upstash Cloud ☁️✓');
      }
    } finally {
      setBusy(false);
    }
  };

  const updateConfig = (patch: Partial<HomepageSection['config']>) => {
    if (!editing) return;
    setEditing({
      ...editing,
      config: { ...editing.config, ...patch },
    });
  };

  const previewThumb = (s: HomepageSection): string | null => {
    if (s.type === 'HERO_SLIDESHOW') return s.config.slides?.[0]?.image || null;
    if (s.type === 'CATEGORY_SHOWCASE') return s.config.category_cards?.[0]?.img || null;
    if (s.type === 'INSTAGRAM_FEED') return s.config.instagram_images?.[0] || null;
    if (s.config.image) return s.config.image;
    return null;
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-brand-champagne bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand-charcoal">
            Homepage Sections ({sections.filter((s) => s.is_enabled).length} visible)
          </p>
          <p className="text-xs text-brand-charcoal/55">
            Turn sections on/off, tap arrows to reorder, or tap Edit to change photos &amp; text.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-champagne px-3.5 py-2.5 text-xs font-medium text-brand-charcoal hover:border-brand-gold"
          >
            <ExternalLink className="h-3.5 w-3.5 text-brand-gold" /> Preview Live
          </Link>
          <button
            type="button"
            onClick={resetToDefault}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-champagne px-3.5 py-2.5 text-xs font-medium text-brand-charcoal/70 hover:border-brand-charcoal"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={() => setAddingModal(true)}
            disabled={busy}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-burgundy px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-xs hover:bg-brand-charcoal sm:flex-none"
          >
            <Plus className="h-4 w-4" /> Add Section
          </button>
        </div>
      </div>

      {toast ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <Check className="h-4 w-4 text-emerald-600" />
          <span>{toast}</span>
        </div>
      ) : null}

      {/* Section Cards */}
      <div className="space-y-3">
        {sections.map((section, idx) => {
          const thumb = previewThumb(section);
          return (
            <div
              key={section.id}
              className={cn(
                'flex flex-col gap-3 rounded-xl border bg-white p-4 shadow-2xs transition sm:flex-row sm:items-center sm:justify-between',
                section.is_enabled ? 'border-brand-champagne' : 'border-brand-champagne/60 opacity-60',
              )}
            >
              <div className="flex items-center gap-3.5">
                {/* Up/Down */}
                <div className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0 || busy}
                    className="rounded-md border border-brand-champagne p-1.5 text-brand-charcoal/65 hover:border-brand-burgundy disabled:opacity-25"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === sections.length - 1 || busy}
                    className="rounded-md border border-brand-champagne p-1.5 text-brand-charcoal/65 hover:border-brand-burgundy disabled:opacity-25"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Optional Visual Preview */}
                {thumb ? (
                  <div className="relative hidden h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-brand-champagne sm:block">
                    <SafeImage src={thumb} alt="" fill sizes="64px" className="object-cover" />
                  </div>
                ) : null}

                <div className="min-w-0 flex-1">
                  <span className="inline-block rounded bg-brand-champagne/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-burgundy">
                    {SECTION_TYPE_LABELS[section.type]?.label || section.type}
                  </span>
                  <h3 className="mt-1 truncate font-serif text-xl text-brand-charcoal">
                    {section.title}
                  </h3>
                  {section.subtitle ? (
                    <p className="truncate text-xs text-brand-charcoal/55">{section.subtitle}</p>
                  ) : null}
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between gap-2 border-t border-brand-champagne/60 pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-brand-charcoal/75">
                  <button
                    type="button"
                    onClick={() => toggleSection(section)}
                    className={cn(
                      'h-6 w-10 rounded-full transition',
                      section.is_enabled ? 'bg-brand-burgundy' : 'bg-brand-champagne',
                    )}
                  >
                    <span
                      className={cn(
                        'block h-4 w-4 rounded-full bg-white shadow transition-transform',
                        section.is_enabled ? 'translate-x-5' : 'translate-x-1',
                      )}
                    />
                  </button>
                  <span>{section.is_enabled ? 'Visible' : 'Hidden'}</span>
                </label>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditing(JSON.parse(JSON.stringify(section)))}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-burgundy px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-brand-charcoal"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSection(section)}
                    className="rounded-lg border border-brand-champagne p-2 text-brand-charcoal/45 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                    aria-label="Delete section"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ADD SECTION MODAL */}
      {addingModal ? (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-brand-ivory p-6 shadow-2xl sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-brand-champagne pb-3">
              <div>
                <h2 className="font-serif text-2xl">Add a Section to Homepage</h2>
                <p className="text-xs text-brand-charcoal/60">Tap any block below to add it</p>
              </div>
              <button type="button" onClick={() => setAddingModal(false)} className="rounded-full p-2">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {(Object.keys(SECTION_TYPE_LABELS) as SectionType[]).map((type) => {
                const info = SECTION_TYPE_LABELS[type];
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => addSection(type)}
                    disabled={busy}
                    className="flex flex-col items-start rounded-xl border border-brand-champagne bg-white p-4 text-left transition hover:border-brand-burgundy hover:bg-brand-champagne/20"
                  >
                    <span className="flex items-center gap-1.5 font-serif text-lg text-brand-burgundy">
                      <Sparkles className="h-4 w-4 text-brand-gold" />
                      {info.label}
                    </span>
                    <span className="mt-1 text-xs text-brand-charcoal/65">{info.description}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* EDIT SECTION DRAWER */}
      {editing ? (
        <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-stretch sm:justify-end">
          <div className="absolute inset-0 bg-black/55 backdrop-blur-xs" onClick={() => setEditing(null)} />
          <div className="relative flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-2xl bg-brand-ivory shadow-2xl sm:max-h-full sm:max-w-2xl sm:rounded-none">
            <div className="flex items-center justify-between border-b border-brand-champagne bg-white px-5 py-4">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-brand-gold">
                  {SECTION_TYPE_LABELS[editing.type]?.label || editing.type}
                </span>
                <h2 className="font-serif text-2xl">Edit {editing.title}</h2>
              </div>
              <button type="button" onClick={() => setEditing(null)} className="rounded-full p-2">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Basic Heading */}
              <div className="space-y-3 rounded-xl border border-brand-champagne bg-white p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Section Heading</label>
                    <input
                      className={inputCls}
                      value={editing.title}
                      onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Subtitle (Optional)</label>
                    <input
                      className={inputCls}
                      value={editing.subtitle || ''}
                      onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                    />
                  </div>
                </div>
                {['FEATURED_COLLECTION', 'BRAND_PROMISE', 'PROMO_BANNER'].includes(editing.type) ? (
                  <div>
                    <label className={labelCls}>Small Top Gold Label</label>
                    <input
                      className={inputCls}
                      placeholder="e.g. Featured Collection"
                      value={editing.eyebrow || ''}
                      onChange={(e) => setEditing({ ...editing, eyebrow: e.target.value })}
                    />
                  </div>
                ) : null}
              </div>

              {/* 1. HERO SLIDES */}
              {editing.type === 'HERO_SLIDESHOW' ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-xl">
                      Banner Slides ({editing.config.slides?.length || 0})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const slides = [...(editing.config.slides || [])];
                        slides.push({
                          id: `slide-${Date.now()}`,
                          image: '/editorial/editorial-2.jpg',
                          eyebrow: 'New Arrival',
                          headline: 'New Season Collection',
                          sub: 'Handcrafted jewellery & home accents.',
                          primary_cta_text: 'SHOP NOW',
                          primary_cta_href: '/shop',
                          secondary_cta_text: 'BANGLES',
                          secondary_cta_href: '/bangles',
                          is_active: true,
                        });
                        updateConfig({ slides });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-burgundy px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Slide
                    </button>
                  </div>

                  {(editing.config.slides || []).map((slide: HeroSlideItem, sIdx: number) => (
                    <div
                      key={slide.id || sIdx}
                      className="space-y-3 rounded-xl border border-brand-champagne bg-white p-4"
                    >
                      <div className="flex items-center justify-between border-b border-brand-champagne pb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-brand-burgundy">
                          Slide #{sIdx + 1}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={sIdx === 0}
                            onClick={() => {
                              const slides = [...(editing.config.slides || [])];
                              const [m] = slides.splice(sIdx, 1);
                              slides.splice(sIdx - 1, 0, m);
                              updateConfig({ slides });
                            }}
                            className="rounded border border-brand-champagne p-1 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={sIdx === (editing.config.slides?.length || 1) - 1}
                            onClick={() => {
                              const slides = [...(editing.config.slides || [])];
                              const [m] = slides.splice(sIdx, 1);
                              slides.splice(sIdx + 1, 0, m);
                              updateConfig({ slides });
                            }}
                            className="rounded border border-brand-champagne p-1 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const slides = (editing.config.slides || []).filter((_, i) => i !== sIdx);
                              updateConfig({ slides });
                            }}
                            className="rounded border border-red-200 p-1 text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <SingleImageUploader
                        label="Slide Background Photo"
                        value={slide.image}
                        onChange={(url) => {
                          const slides = [...(editing.config.slides || [])];
                          slides[sIdx] = { ...slide, image: url };
                          updateConfig({ slides });
                        }}
                      />

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className={labelCls}>Small Top Text</label>
                          <input
                            className={inputCls}
                            value={slide.eyebrow}
                            onChange={(e) => {
                              const slides = [...(editing.config.slides || [])];
                              slides[sIdx] = { ...slide, eyebrow: e.target.value };
                              updateConfig({ slides });
                            }}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Main Headline</label>
                          <input
                            className={inputCls}
                            value={slide.headline}
                            onChange={(e) => {
                              const slides = [...(editing.config.slides || [])];
                              slides[sIdx] = { ...slide, headline: e.target.value };
                              updateConfig({ slides });
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={labelCls}>Subheading</label>
                        <textarea
                          rows={2}
                          className={inputCls}
                          value={slide.sub}
                          onChange={(e) => {
                            const slides = [...(editing.config.slides || [])];
                            slides[sIdx] = { ...slide, sub: e.target.value };
                            updateConfig({ slides });
                          }}
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className={labelCls}>Main Button Text</label>
                          <input
                            className={inputCls}
                            value={slide.primary_cta_text ?? 'SHOP JEWELLERY'}
                            onChange={(e) => {
                              const slides = [...(editing.config.slides || [])];
                              slides[sIdx] = { ...slide, primary_cta_text: e.target.value };
                              updateConfig({ slides });
                            }}
                          />
                        </div>
                        <LinkSelector
                          label="Main Button Opens"
                          value={slide.primary_cta_href || '/shop?category=JEWELLERY'}
                          onChange={(href) => {
                            const slides = [...(editing.config.slides || [])];
                            slides[sIdx] = { ...slide, primary_cta_href: href };
                            updateConfig({ slides });
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {/* 2. CATEGORY CARDS */}
              {editing.type === 'CATEGORY_SHOWCASE' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-xl">
                      Category Tiles ({editing.config.category_cards?.length || 0})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const cards = [...(editing.config.category_cards || [])];
                        cards.push({
                          id: `cat-${Date.now()}`,
                          label: 'New Category',
                          tagline: 'Explore more',
                          href: '/shop',
                          img: '/editorial/editorial-3.jpg',
                          is_active: true,
                        });
                        updateConfig({ category_cards: cards });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-burgundy px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Tile
                    </button>
                  </div>

                  {(editing.config.category_cards || []).map((card: CategoryCardItem, cIdx: number) => (
                    <div
                      key={card.id || cIdx}
                      className="space-y-3 rounded-xl border border-brand-champagne bg-white p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-brand-burgundy">
                          Tile #{cIdx + 1}: {card.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const cards = (editing.config.category_cards || []).filter((_, i) => i !== cIdx);
                            updateConfig({ category_cards: cards });
                          }}
                          className="text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <SingleImageUploader
                        compact
                        label="Tile Photo"
                        value={card.img}
                        onChange={(url) => {
                          const cards = [...(editing.config.category_cards || [])];
                          cards[cIdx] = { ...card, img: url };
                          updateConfig({ category_cards: cards });
                        }}
                      />

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className={labelCls}>Title</label>
                          <input
                            className={inputCls}
                            value={card.label}
                            onChange={(e) => {
                              const cards = [...(editing.config.category_cards || [])];
                              cards[cIdx] = { ...card, label: e.target.value };
                              updateConfig({ category_cards: cards });
                            }}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Short Tagline</label>
                          <input
                            className={inputCls}
                            value={card.tagline}
                            onChange={(e) => {
                              const cards = [...(editing.config.category_cards || [])];
                              cards[cIdx] = { ...card, tagline: e.target.value };
                              updateConfig({ category_cards: cards });
                            }}
                          />
                        </div>
                      </div>

                      <LinkSelector
                        label="Opens Page"
                        value={card.href}
                        onChange={(href) => {
                          const cards = [...(editing.config.category_cards || [])];
                          cards[cIdx] = { ...card, href };
                          updateConfig({ category_cards: cards });
                        }}
                      />
                    </div>
                  ))}
                </div>
              ) : null}

              {/* 3. PRODUCT ROWS */}
              {['NEW_ARRIVALS', 'BESTSELLERS', 'HOME_DECOR_SHOWCASE', 'REVIEWS_SHOWCASE'].includes(editing.type) ? (
                <div className="space-y-3 rounded-xl border border-brand-champagne bg-white p-4">
                  <div>
                    <label className={labelCls}>How many items to display?</label>
                    <div className="flex gap-2">
                      {[4, 8, 12].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => updateConfig({ limit: n })}
                          className={cn(
                            'rounded-lg border px-4 py-2 text-xs font-semibold',
                            (editing.config.limit || 4) === n
                              ? 'border-brand-burgundy bg-brand-burgundy text-white'
                              : 'border-brand-champagne bg-brand-ivory/60',
                          )}
                        >
                          {n} items
                        </button>
                      ))}
                    </div>
                  </div>
                  {editing.type !== 'REVIEWS_SHOWCASE' ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className={labelCls}>Button Text</label>
                        <input
                          className={inputCls}
                          value={editing.config.cta_text ?? ''}
                          onChange={(e) => updateConfig({ cta_text: e.target.value })}
                        />
                      </div>
                      <LinkSelector
                        label="Button Opens"
                        value={editing.config.cta_href}
                        onChange={(href) => updateConfig({ cta_href: href })}
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* 4. FEATURED COLLECTION */}
              {editing.type === 'FEATURED_COLLECTION' ? (
                <div className="space-y-4 rounded-xl border border-brand-champagne bg-white p-4">
                  <div>
                    <label className={labelCls}>Which Collection to Spotlight?</label>
                    <select
                      className={inputCls}
                      value={editing.config.collection_id || ''}
                      onChange={(e) => updateConfig({ collection_id: e.target.value || undefined })}
                    >
                      <option value="">Auto (Featured Collection)</option>
                      {collections.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <SingleImageUploader
                    label="Custom Spotlight Photo (Optional)"
                    value={editing.config.image}
                    onChange={(url) => updateConfig({ image: url })}
                    aspect="portrait"
                  />
                  <div>
                    <label className={labelCls}>Custom Description (Optional)</label>
                    <textarea
                      rows={3}
                      className={inputCls}
                      placeholder="Leave empty to use collection description"
                      value={editing.config.body_text || ''}
                      onChange={(e) => updateConfig({ body_text: e.target.value || undefined })}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelCls}>Button Text</label>
                      <input
                        className={inputCls}
                        value={editing.config.cta_text || 'EXPLORE THE COLLECTION'}
                        onChange={(e) => updateConfig({ cta_text: e.target.value })}
                      />
                    </div>
                    <LinkSelector
                      label="Button Opens"
                      value={editing.config.cta_href}
                      onChange={(href) => updateConfig({ cta_href: href })}
                    />
                  </div>
                </div>
              ) : null}

              {/* 5. BRAND PROMISE / PROMO BANNER */}
              {['BRAND_PROMISE', 'PROMO_BANNER'].includes(editing.type) ? (
                <div className="space-y-4 rounded-xl border border-brand-champagne bg-white p-4">
                  {editing.type === 'PROMO_BANNER' ? (
                    <>
                      <div>
                        <label className={labelCls}>Offer Badge / Coupon Code</label>
                        <input
                          className={inputCls}
                          placeholder="e.g. FESTIVE SALE · FLAT 15% OFF"
                          value={editing.config.badge_text || ''}
                          onChange={(e) => updateConfig({ badge_text: e.target.value })}
                        />
                      </div>
                      <SingleImageUploader
                        label="Banner Photo"
                        value={editing.config.image}
                        onChange={(url) => updateConfig({ image: url })}
                      />
                    </>
                  ) : null}
                  <div>
                    <label className={labelCls}>Description Text</label>
                    <textarea
                      rows={3}
                      className={inputCls}
                      value={editing.config.body_text || ''}
                      onChange={(e) => updateConfig({ body_text: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Colour Style</label>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {(
                        [
                          ['burgundy', 'Royal Burgundy'],
                          ['charcoal', 'Midnight Dark'],
                          ['champagne', 'Warm Champagne'],
                          ['ivory', 'Soft Ivory'],
                        ] as const
                      ).map(([t, label]) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => updateConfig({ theme: t })}
                          className={cn(
                            'rounded-lg border px-3 py-2 text-xs font-medium',
                            (editing.config.theme || 'burgundy') === t
                              ? 'border-brand-burgundy bg-brand-burgundy text-white'
                              : 'border-brand-champagne bg-brand-ivory/50',
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelCls}>Button Text</label>
                      <input
                        className={inputCls}
                        value={editing.config.cta_text || ''}
                        onChange={(e) => updateConfig({ cta_text: e.target.value })}
                      />
                    </div>
                    <LinkSelector
                      label="Button Opens"
                      value={editing.config.cta_href}
                      onChange={(href) => updateConfig({ cta_href: href })}
                    />
                  </div>
                </div>
              ) : null}

              {/* 6. CUSTOM PRODUCT GRID */}
              {editing.type === 'CUSTOM_PRODUCT_GRID' ? (
                <div className="space-y-4 rounded-xl border border-brand-champagne bg-white p-4">
                  <div>
                    <label className={labelCls}>Show Category</label>
                    <select
                      className={inputCls}
                      value={editing.config.filter_category || 'JEWELLERY'}
                      onChange={(e) =>
                        updateConfig({ filter_category: e.target.value as ProductCategory })
                      }
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {CATEGORY_LABELS[c]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Or Tap Specific Products to Feature</label>
                    <div className="grid max-h-60 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                      {products.map((p) => {
                        const selected = (editing.config.product_ids || []).includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              const cur = editing.config.product_ids || [];
                              const next = selected
                                ? cur.filter((id) => id !== p.id)
                                : [...cur, p.id];
                              updateConfig({ product_ids: next });
                            }}
                            className={cn(
                              'flex items-center gap-2 rounded-lg border p-2 text-left text-xs',
                              selected
                                ? 'border-brand-burgundy bg-brand-burgundy/5'
                                : 'border-brand-champagne',
                            )}
                          >
                            <div className="relative h-9 w-8 shrink-0 overflow-hidden rounded bg-brand-champagne">
                              <SafeImage src={p.images?.[0]} alt="" fill sizes="32px" className="object-cover" />
                            </div>
                            <span className="flex-1 truncate font-medium">{p.name}</span>
                            <span className="text-[11px] text-brand-charcoal/50">{formatINR(p.price)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* 7. INSTAGRAM GALLERY */}
              {editing.type === 'INSTAGRAM_FEED' ? (
                <div className="space-y-4 rounded-xl border border-brand-champagne bg-white p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelCls}>Instagram Profile Link</label>
                      <input
                        className={inputCls}
                        value={editing.config.instagram_url || ''}
                        onChange={(e) => updateConfig({ instagram_url: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Button Label</label>
                      <input
                        className={inputCls}
                        value={editing.config.cta_text || 'FOLLOW US'}
                        onChange={(e) => updateConfig({ cta_text: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className={labelCls}>Gallery Photos</label>
                    <button
                      type="button"
                      onClick={() =>
                        updateConfig({
                          instagram_images: [
                            ...(editing.config.instagram_images || []),
                            '/editorial/editorial-20.jpg',
                          ],
                        })
                      }
                      className="rounded-lg bg-brand-burgundy px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      + Add Photo Slot
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {(editing.config.instagram_images || []).map((imgUrl, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="flex-1">
                          <SingleImageUploader
                            compact
                            label=""
                            value={imgUrl}
                            onChange={(url) => {
                              const imgs = [...(editing.config.instagram_images || [])];
                              imgs[idx] = url;
                              updateConfig({ instagram_images: imgs });
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const imgs = (editing.config.instagram_images || []).filter(
                              (_, i) => i !== idx,
                            );
                            updateConfig({ instagram_images: imgs });
                          }}
                          className="rounded-lg border border-red-200 p-2 text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* 8. SERVICE STRIP */}
              {editing.type === 'SERVICE_STRIP' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-xl">Trust Badges</h3>
                    <button
                      type="button"
                      onClick={() => {
                        const badges = [...(editing.config.service_badges || [])];
                        badges.push({
                          id: `srv-${Date.now()}`,
                          icon: 'ShieldCheck',
                          title: '100% Anti-Tarnish',
                          text: 'Crafted to keep its lustre',
                          is_active: true,
                        });
                        updateConfig({ service_badges: badges });
                      }}
                      className="rounded-lg bg-brand-burgundy px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      + Add Badge
                    </button>
                  </div>
                  {(editing.config.service_badges || []).map((badge: ServiceBadgeItem, bIdx: number) => (
                    <div
                      key={badge.id || bIdx}
                      className="space-y-2.5 rounded-xl border border-brand-champagne bg-white p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-brand-burgundy">
                          Badge #{bIdx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const badges = (editing.config.service_badges || []).filter(
                              (_, i) => i !== bIdx,
                            );
                            updateConfig({ service_badges: badges });
                          }}
                          className="text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <select
                        className={inputCls}
                        value={badge.icon}
                        onChange={(e) => {
                          const badges = [...(editing.config.service_badges || [])];
                          badges[bIdx] = { ...badge, icon: e.target.value as ServiceIconName };
                          updateConfig({ service_badges: badges });
                        }}
                      >
                        {SERVICE_ICONS.map((ic) => (
                          <option key={ic.key} value={ic.key}>
                            {ic.label}
                          </option>
                        ))}
                      </select>
                      <input
                        className={inputCls}
                        placeholder="Badge Title"
                        value={badge.title}
                        onChange={(e) => {
                          const badges = [...(editing.config.service_badges || [])];
                          badges[bIdx] = { ...badge, title: e.target.value };
                          updateConfig({ service_badges: badges });
                        }}
                      />
                      <input
                        className={inputCls}
                        placeholder="Short description"
                        value={badge.text}
                        onChange={(e) => {
                          const badges = [...(editing.config.service_badges || [])];
                          badges[bIdx] = { ...badge, text: e.target.value };
                          updateConfig({ service_badges: badges });
                        }}
                      />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-brand-champagne bg-white px-5 py-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-xs font-semibold uppercase tracking-wider text-brand-charcoal/60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveEditingSection}
                disabled={busy}
                className="rounded-xl bg-brand-burgundy px-6 py-3.5 text-xs font-semibold uppercase tracking-widest text-white shadow-md hover:bg-brand-charcoal disabled:opacity-50"
              >
                {busy ? 'Syncing to Cloud…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
