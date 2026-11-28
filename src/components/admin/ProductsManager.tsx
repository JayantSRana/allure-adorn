'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  AlertTriangle,
  X,
  Minus,
  Check,
  ChevronDown,
  Sparkles,
  Package,
} from 'lucide-react';
import { Product, Collection, ProductCategory, RoomType } from '@/types';
import { formatINR, CATEGORY_LABELS, discountPercent } from '@/lib/format';
import { GalleryImageUploader } from '@/components/admin/ImageUploader';
import SafeImage from '@/components/ui/SafeImage';
import { cn } from '@/lib/utils';

const CATEGORIES = Object.keys(CATEGORY_LABELS) as ProductCategory[];
const ROOMS: RoomType[] = ['LIVING', 'BEDROOM', 'DINING', 'KITCHEN', 'BATHROOM', 'OFFICE'];
const PRESET_SIZES = ['2.2', '2.4', '2.6', '2.8', '2.10', 'Free Size', 'S', 'M', 'L'];

const inputCls =
  'w-full rounded-lg border border-brand-champagne bg-white px-3.5 py-2.5 text-sm text-brand-charcoal outline-none transition focus:border-brand-burgundy focus:ring-2 focus:ring-brand-burgundy/15';
const labelCls = 'mb-1.5 block text-xs font-semibold text-brand-charcoal/80';

function createEmptyDraft(scope: 'all' | 'home-decor'): Partial<Product> {
  return {
    name: '',
    category: scope === 'home-decor' ? 'HOME_DECOR' : 'JEWELLERY',
    price: 999,
    compare_at_price: undefined,
    cost_price: 450,
    stock: 10,
    description_short: '',
    description_long: '',
    images: [],
    size_options: [],
    tags: [],
    collection_ids: [],
    is_anti_tarnish: scope !== 'home-decor',
    is_new_arrival: true,
    is_bestseller: false,
    is_active: true,
  };
}

export default function ProductsManager({
  products,
  collections,
  scope = 'all',
}: {
  products: Product[];
  collections: Collection[];
  scope?: 'all' | 'home-decor';
}) {
  const router = useRouter();
  const [items, setItems] = useState<Product[]>(products);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setItems(products);
  }, [products]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const scopedCategories = useMemo(
    () =>
      scope === 'home-decor'
        ? (['HOME_DECOR', 'CANDLES', 'VASES', 'WALL_ART', 'TABLESCAPE'] as ProductCategory[])
        : CATEGORIES,
    [scope],
  );

  const scoped = useMemo(
    () => items.filter((p) => scopedCategories.includes(p.category)),
    [items, scopedCategories],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped
      .filter((p) => (category ? p.category === category : true))
      .filter((p) => (lowOnly ? p.stock <= 3 : true))
      .filter((p) =>
        q
          ? p.name.toLowerCase().includes(q) ||
            p.slug.includes(q) ||
            (p.sub_category || '').toLowerCase().includes(q)
          : true,
      );
  }, [scoped, query, category, lowOnly]);

  const save = async (draft: Partial<Product>) => {
    if (!draft.name?.trim()) return;
    setBusy(true);
    try {
      const isNew = !draft.id;
      const payload = {
        ...draft,
        images:
          Array.isArray(draft.images) && draft.images.length > 0
            ? draft.images
            : ['/editorial/editorial-1.jpg'],
      };
      const res = await fetch(
        isNew ? '/api/admin/products' : `/api/admin/products/${draft.id}`,
        {
          method: isNew ? 'POST' : 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.product) {
        if (isNew) {
          setItems((prev) => [data.product, ...prev]);
          notify('New product saved & synced to Upstash Cloud ☁️✓');
        } else {
          setItems((prev) => prev.map((x) => (x.id === data.product.id ? data.product : x)));
          notify('Product changes saved & synced to Upstash Cloud ☁️✓');
        }
        setEditing(null);
        router.refresh();
      } else {
        alert(data.error || 'Could not save product.');
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Delete this product permanently?')) return;
    setBusy(true);
    setItems((prev) => prev.filter((x) => x.id !== id));
    try {
      await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      setEditing(null);
      notify('Product deleted');
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const quickPatch = async (p: Product, patch: Partial<Product>) => {
    setItems((prev) => prev.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
    await fetch(`/api/admin/products/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    router.refresh();
  };

  const lowStockCount = scoped.filter((p) => p.stock <= 3).length;

  return (
    <div className="space-y-5">
      {/* Top Action & Search Bar */}
      <div className="rounded-xl border border-brand-champagne bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-charcoal/40" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by product name or style…"
              className={`${inputCls} pl-10`}
            />
          </div>
          <button
            type="button"
            onClick={() => setEditing(createEmptyDraft(scope))}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-burgundy px-5 py-3 text-xs font-semibold uppercase tracking-widest text-white shadow-sm transition hover:bg-brand-charcoal active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" /> Add New Product
          </button>
        </div>

        {/* Filter Chips — Swipeable on Phone */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setCategory('');
              setLowOnly(false);
            }}
            className={cn(
              'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition',
              !category && !lowOnly
                ? 'bg-brand-charcoal text-white'
                : 'bg-brand-ivory text-brand-charcoal/70 hover:bg-brand-champagne',
            )}
          >
            All ({scoped.length})
          </button>

          {lowStockCount > 0 ? (
            <button
              type="button"
              onClick={() => setLowOnly((v) => !v)}
              className={cn(
                'inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium transition',
                lowOnly
                  ? 'bg-amber-600 text-white'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100',
              )}
            >
              <AlertTriangle className="h-3.5 w-3.5" /> Low Stock ({lowStockCount})
            </button>
          ) : null}

          {scopedCategories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(category === c ? '' : c)}
              className={cn(
                'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition',
                category === c
                  ? 'bg-brand-burgundy text-white'
                  : 'bg-brand-ivory text-brand-charcoal/70 hover:bg-brand-champagne',
              )}
            >
              {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      </div>

      {toast ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <Check className="h-4 w-4 text-emerald-600" /> {toast}
        </div>
      ) : null}

      {/* Phone-Friendly Responsive Product Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-brand-champagne bg-white py-16 text-center">
          <Package className="mx-auto h-10 w-10 text-brand-gold/60" />
          <p className="mt-3 font-serif text-xl text-brand-charcoal">No products found</p>
          <p className="mt-1 text-xs text-brand-charcoal/55">
            Tap &ldquo;Add New Product&rdquo; above to add your first piece.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => {
            const off = discountPercent(p.price, p.compare_at_price);
            return (
              <div
                key={p.id}
                className={cn(
                  'flex flex-col justify-between rounded-xl border bg-white p-3.5 shadow-2xs transition hover:border-brand-gold',
                  p.is_active ? 'border-brand-champagne' : 'border-brand-champagne/60 opacity-65',
                )}
              >
                <div className="flex gap-3.5">
                  <button
                    type="button"
                    onClick={() => setEditing(p)}
                    className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-brand-champagne"
                  >
                    <SafeImage src={p.images?.[0]} alt={p.name} fill sizes="96px" className="object-cover" />
                    {!p.is_active ? (
                      <span className="absolute inset-x-0 bottom-0 bg-brand-charcoal/80 py-0.5 text-center text-[9px] font-semibold uppercase text-white">
                        Hidden
                      </span>
                    ) : null}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-gold">
                        {CATEGORY_LABELS[p.category]}
                      </span>
                      <button
                        type="button"
                        onClick={() => quickPatch(p, { is_active: !p.is_active })}
                        title={p.is_active ? 'Visible in store (tap to hide)' : 'Hidden (tap to show)'}
                        className={cn(
                          'h-5 w-9 shrink-0 rounded-full transition',
                          p.is_active ? 'bg-brand-burgundy' : 'bg-brand-champagne',
                        )}
                      >
                        <span
                          className={cn(
                            'block h-4 w-4 rounded-full bg-white shadow transition-transform',
                            p.is_active ? 'translate-x-[18px]' : 'translate-x-0.5',
                          )}
                        />
                      </button>
                    </div>

                    <h3
                      onClick={() => setEditing(p)}
                      className="mt-0.5 cursor-pointer truncate font-serif text-lg text-brand-charcoal hover:text-brand-burgundy"
                    >
                      {p.name}
                    </h3>

                    <div className="mt-1 flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-semibold text-brand-charcoal">
                        {formatINR(p.price)}
                      </span>
                      {p.compare_at_price && p.compare_at_price > p.price ? (
                        <span className="text-xs text-brand-charcoal/40 line-through">
                          {formatINR(p.compare_at_price)}
                        </span>
                      ) : null}
                      {off > 0 ? (
                        <span className="rounded bg-brand-gold/15 px-1.5 py-0.5 text-[10px] font-semibold text-brand-gold">
                          {off}% OFF
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {p.is_new_arrival ? (
                        <span className="rounded bg-brand-burgundy/10 px-1.5 py-0.5 text-[10px] font-medium text-brand-burgundy">
                          New
                        </span>
                      ) : null}
                      {p.is_bestseller ? (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                          Bestseller
                        </span>
                      ) : null}
                      {p.is_anti_tarnish ? (
                        <span className="rounded bg-brand-champagne/70 px-1.5 py-0.5 text-[10px] font-medium text-brand-charcoal/75">
                          Anti-Tarnish
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Quick Stock Stepper + Edit/Delete Footer */}
                <div className="mt-3 flex items-center justify-between border-t border-brand-champagne/60 pt-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-brand-charcoal/55">Stock:</span>
                    <button
                      type="button"
                      onClick={() => quickPatch(p, { stock: Math.max(0, p.stock - 1) })}
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-brand-champagne bg-brand-ivory/60 text-brand-charcoal hover:border-brand-burgundy"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span
                      className={cn(
                        'min-w-[2rem] text-center text-xs font-semibold tabular-nums',
                        p.stock <= 3 ? 'text-red-600' : 'text-brand-charcoal',
                      )}
                    >
                      {p.stock}
                    </span>
                    <button
                      type="button"
                      onClick={() => quickPatch(p, { stock: p.stock + 1 })}
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-brand-champagne bg-brand-ivory/60 text-brand-charcoal hover:border-brand-burgundy"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditing(p)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-ivory px-3 py-1.5 text-xs font-semibold text-brand-burgundy transition hover:bg-brand-burgundy hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(p.id)}
                      aria-label="Delete product"
                      className="rounded-lg p-1.5 text-brand-charcoal/40 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing ? (
        <ProductModal
          draft={editing}
          collections={collections}
          busy={busy}
          scope={scope}
          onChange={setEditing}
          onClose={() => setEditing(null)}
          onSave={save}
          onDelete={editing.id ? () => remove(editing.id!) : undefined}
        />
      ) : null}
    </div>
  );
}

function ProductModal({
  draft,
  collections,
  busy,
  scope,
  onChange,
  onClose,
  onSave,
  onDelete,
}: {
  draft: Partial<Product>;
  collections: Collection[];
  busy: boolean;
  scope: 'all' | 'home-decor';
  onChange: (p: Partial<Product>) => void;
  onClose: () => void;
  onSave: (p: Partial<Product>) => void;
  onDelete?: () => void;
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customSize, setCustomSize] = useState('');

  const set = (key: keyof Product, value: unknown) =>
    onChange({ ...draft, [key]: value });

  const isHomeDecor =
    scope === 'home-decor' ||
    Boolean(
      draft.category &&
        ['HOME_DECOR', 'CANDLES', 'VASES', 'WALL_ART', 'TABLESCAPE'].includes(
          draft.category,
        ),
    );

  const sizes = Array.isArray(draft.size_options) ? draft.size_options : [];
  const toggleSize = (s: string) => {
    set(
      'size_options',
      sizes.includes(s) ? sizes.filter((x) => x !== s) : [...sizes, s],
    );
  };

  const addCustomSize = () => {
    const clean = customSize.trim();
    if (!clean) return;
    if (!sizes.includes(clean)) {
      set('size_options', [...sizes, clean]);
    }
    setCustomSize('');
  };

  const off = discountPercent(
    Number(draft.price) || 0,
    draft.compare_at_price ? Number(draft.compare_at_price) : undefined,
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-stretch sm:justify-end">
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-2xl bg-brand-ivory shadow-2xl sm:max-h-full sm:max-w-2xl sm:rounded-none">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-brand-champagne bg-white px-5 py-4">
          <div>
            <h2 className="font-serif text-2xl text-brand-charcoal">
              {draft.id ? 'Edit Product' : 'Add New Product'}
            </h2>
            <p className="text-xs text-brand-charcoal/55">
              Upload photos, set your price &amp; hit Save.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-2 text-brand-charcoal/60 hover:bg-brand-champagne/50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {/* 1. PHOTOS */}
          <div className="rounded-xl border border-brand-champagne bg-white p-4">
            <GalleryImageUploader
              images={Array.isArray(draft.images) ? draft.images : []}
              hoverImage={draft.hover_image}
              onChange={(nextImgs, nextHover) =>
                onChange({
                  ...draft,
                  images: nextImgs,
                  hover_image: nextHover,
                })
              }
            />
          </div>

          {/* 2. ESSENTIALS & PRICING */}
          <div className="space-y-4 rounded-xl border border-brand-champagne bg-white p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-burgundy">
              1. Basic Info &amp; Price
            </h3>

            <div>
              <label className={labelCls}>Product Name *</label>
              <input
                className={inputCls}
                placeholder="e.g. Royal Kundan Pearl Bangle Set"
                value={draft.name ?? ''}
                onChange={(e) => set('name', e.target.value)}
              />
            </div>

            <div>
              <label className={labelCls}>Category</label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => set('category', c)}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-xs font-medium transition',
                      draft.category === c
                        ? 'border-brand-burgundy bg-brand-burgundy text-white'
                        : 'border-brand-champagne bg-brand-ivory/50 text-brand-charcoal/75 hover:border-brand-gold',
                    )}
                  >
                    {CATEGORY_LABELS[c]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelCls}>Selling Price (₹) *</label>
                <input
                  className={inputCls}
                  type="number"
                  inputMode="numeric"
                  value={draft.price ?? ''}
                  onChange={(e) => set('price', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Original MRP (₹)</label>
                <input
                  className={inputCls}
                  type="number"
                  inputMode="numeric"
                  placeholder="Optional"
                  value={draft.compare_at_price ?? ''}
                  onChange={(e) => set('compare_at_price', e.target.value)}
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className={labelCls}>Available Stock</label>
                <input
                  className={inputCls}
                  type="number"
                  inputMode="numeric"
                  value={draft.stock ?? 0}
                  onChange={(e) => set('stock', e.target.value)}
                />
              </div>
            </div>

            {off > 0 ? (
              <p className="inline-flex items-center gap-1.5 rounded-md bg-brand-gold/15 px-3 py-1 text-xs font-medium text-brand-burgundy">
                <Sparkles className="h-3.5 w-3.5 text-brand-gold" /> Shows &ldquo;{off}% OFF&rdquo; badge on storefront!
              </p>
            ) : null}

            <div>
              <label className={labelCls}>Short Description</label>
              <textarea
                rows={2}
                className={inputCls}
                placeholder="One or two lines highlighting why customers will love this piece…"
                value={draft.description_short ?? ''}
                onChange={(e) => set('description_short', e.target.value)}
              />
            </div>
          </div>

          {/* 3. BADGES & SIZES */}
          <div className="space-y-4 rounded-xl border border-brand-champagne bg-white p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-burgundy">
              2. Storefront Badges &amp; Sizes
            </h3>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {(
                [
                  ['is_new_arrival', 'New Arrival'],
                  ['is_bestseller', 'Bestseller'],
                  ['is_anti_tarnish', 'Anti-Tarnish'],
                  ['is_active', 'Visible Live'],
                ] as [keyof Product, string][]
              ).map(([key, label]) => {
                const active = Boolean(draft[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => set(key, !active)}
                    className={cn(
                      'flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs font-medium transition',
                      active
                        ? 'border-brand-burgundy bg-brand-burgundy/10 text-brand-burgundy'
                        : 'border-brand-champagne bg-brand-ivory/40 text-brand-charcoal/65',
                    )}
                  >
                    <span>{label}</span>
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center rounded-full',
                        active ? 'bg-brand-burgundy text-white' : 'border border-brand-charcoal/30',
                      )}
                    >
                      {active ? <Check className="h-2.5 w-2.5" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>

            <div>
              <label className={labelCls}>Sizes (Tap to select if applicable)</label>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_SIZES.map((s) => {
                  const active = sizes.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSize(s)}
                      className={cn(
                        'rounded-md border px-3 py-1.5 text-xs font-medium transition',
                        active
                          ? 'border-brand-burgundy bg-brand-burgundy text-white'
                          : 'border-brand-champagne bg-brand-ivory/50 text-brand-charcoal/70',
                      )}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  className={inputCls}
                  placeholder="Or type custom size (e.g. Set of 4)"
                  value={customSize}
                  onChange={(e) => setCustomSize(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomSize();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={addCustomSize}
                  className="shrink-0 rounded-lg border border-brand-champagne px-3.5 text-xs font-semibold text-brand-burgundy hover:border-brand-burgundy"
                >
                  + Add
                </button>
              </div>
            </div>
          </div>

          {/* 4. OPTIONAL EXTRA DETAILS */}
          <div className="rounded-xl border border-brand-champagne bg-white">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-brand-charcoal/75"
            >
              <span>3. Optional Details (Collections, Material, Cost Price)</span>
              <ChevronDown
                className={cn('h-4 w-4 transition-transform', showAdvanced && 'rotate-180')}
              />
            </button>

            {showAdvanced ? (
              <div className="space-y-4 border-t border-brand-champagne p-4">
                <div>
                  <label className={labelCls}>Collections</label>
                  <div className="flex flex-wrap gap-2">
                    {collections.map((c) => {
                      const checked = (draft.collection_ids ?? []).includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            set(
                              'collection_ids',
                              checked
                                ? (draft.collection_ids ?? []).filter((id) => id !== c.id)
                                : [...(draft.collection_ids ?? []), c.id],
                            )
                          }
                          className={cn(
                            'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                            checked
                              ? 'border-brand-burgundy bg-brand-burgundy text-white'
                              : 'border-brand-champagne bg-brand-ivory/50 text-brand-charcoal/70',
                          )}
                        >
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Full Story / Detailed Description</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={draft.description_long ?? ''}
                    onChange={(e) => set('description_long', e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Sub-Category / Style</label>
                    <input
                      className={inputCls}
                      placeholder="e.g. Kundan, Glass, Studs"
                      value={draft.sub_category ?? ''}
                      onChange={(e) => set('sub_category', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Cost Price (₹, private)</label>
                    <input
                      className={inputCls}
                      type="number"
                      value={draft.cost_price ?? 0}
                      onChange={(e) => set('cost_price', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Material</label>
                    <input
                      className={inputCls}
                      placeholder="e.g. Brass with 18k gold plating"
                      value={draft.material ?? ''}
                      onChange={(e) => set('material', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Colour / Finish</label>
                    <input
                      className={inputCls}
                      placeholder="e.g. Antique Gold"
                      value={draft.colour ?? ''}
                      onChange={(e) => set('colour', e.target.value)}
                    />
                  </div>
                </div>

                {isHomeDecor ? (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className={labelCls}>Dimensions</label>
                      <input
                        className={inputCls}
                        value={draft.dimensions ?? ''}
                        onChange={(e) => set('dimensions', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Room Type</label>
                      <select
                        className={inputCls}
                        value={draft.room_type ?? ''}
                        onChange={(e) => set('room_type', e.target.value)}
                      >
                        <option value="">Any Room</option>
                        {ROOMS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : null}

                <div>
                  <label className={labelCls}>Search Tags (comma separated)</label>
                  <input
                    className={inputCls}
                    placeholder="wedding, kundan, gift, festive"
                    value={(draft.tags ?? []).join(', ')}
                    onChange={(e) =>
                      set(
                        'tags',
                        e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Sticky Save Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-brand-champagne bg-white px-5 py-4">
          {onDelete ? (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-charcoal/60 hover:text-brand-charcoal"
            >
              Cancel
            </button>
          )}

          <button
            type="button"
            onClick={() => onSave(draft)}
            disabled={busy || !draft.name?.trim()}
            className="flex-1 rounded-xl bg-brand-burgundy px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white shadow-md transition hover:bg-brand-charcoal disabled:opacity-50 sm:flex-none"
          >
            {busy ? 'Saving…' : draft.id ? 'Save Changes' : 'Publish Product'}
          </button>
        </div>
      </div>
    </div>
  );
}
