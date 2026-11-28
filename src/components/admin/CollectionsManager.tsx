'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Pencil, Trash2, Star, X, Check } from 'lucide-react';
import { Collection, Product } from '@/types';
import { SingleImageUploader } from '@/components/admin/ImageUploader';
import SafeImage from '@/components/ui/SafeImage';
import { formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';

const inputCls =
  'w-full rounded-lg border border-brand-champagne bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-burgundy';
const labelCls = 'mb-1.5 block text-xs font-semibold text-brand-charcoal/80';

export default function CollectionsManager({
  collections,
  products,
}: {
  collections: Collection[];
  products: Product[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<Collection[]>(collections);
  const [editing, setEditing] = useState<Partial<Collection> | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setItems(collections);
  }, [collections]);

  const save = async (draft: Partial<Collection>) => {
    if (!draft.name?.trim()) return;
    setBusy(true);
    try {
      const isNew = !draft.id;
      const res = await fetch(
        isNew ? '/api/admin/collections' : `/api/admin/collections/${draft.id}`,
        {
          method: isNew ? 'POST' : 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(draft),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.collection) {
        if (isNew) {
          setItems((prev) => [
            data.collection,
            ...prev.map((c) =>
              data.collection.is_featured ? { ...c, is_featured: false } : c,
            ),
          ]);
        } else {
          setItems((prev) =>
            prev.map((c) => {
              if (c.id === data.collection.id) return data.collection;
              return data.collection.is_featured ? { ...c, is_featured: false } : c;
            }),
          );
        }
        setEditing(null);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Delete this collection?')) return;
    setBusy(true);
    setItems((prev) => prev.filter((c) => c.id !== id));
    try {
      await fetch(`/api/admin/collections/${id}`, { method: 'DELETE' });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const feature = async (c: Collection) => {
    setItems((prev) =>
      prev.map((x) => ({ ...x, is_featured: x.id === c.id })),
    );
    await fetch(`/api/admin/collections/${c.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_featured: true }),
    });
    router.refresh();
  };

  return (
    <>
      <div className="mb-5 flex justify-end">
        <button
          type="button"
          onClick={() =>
            setEditing({
              name: '',
              description: '',
              hero_image: '/editorial/editorial-1.jpg',
              product_ids: [],
              is_featured: false,
            })
          }
          className="inline-flex items-center gap-2 rounded-lg bg-brand-burgundy px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-white shadow-xs hover:bg-brand-charcoal"
        >
          <Plus className="h-4 w-4" /> New Collection
        </button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((c) => (
          <div
            key={c.id}
            className="overflow-hidden rounded-xl border border-brand-champagne bg-white shadow-2xs transition hover:border-brand-gold"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-brand-champagne">
              <SafeImage src={c.hero_image} alt={c.name} fill sizes="33vw" className="object-cover" />
              {c.is_featured ? (
                <span className="absolute left-3 top-3 rounded bg-brand-gold px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-white shadow">
                  Featured on Home
                </span>
              ) : null}
            </div>
            <div className="p-4">
              <h3 className="font-serif text-xl text-brand-charcoal">{c.name}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-brand-charcoal/60">
                {c.description || 'No description added yet.'}
              </p>
              <p className="mt-2 text-xs font-medium text-brand-gold">
                {c.product_ids.length} piece(s){c.season ? ` · ${c.season}` : ''}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {!c.is_featured ? (
                  <button
                    type="button"
                    onClick={() => feature(c)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-brand-champagne px-3 py-1.5 text-xs font-medium hover:border-brand-gold"
                  >
                    <Star className="h-3.5 w-3.5 text-brand-gold" /> Set Featured
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setEditing(c)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-ivory px-3 py-1.5 text-xs font-semibold text-brand-burgundy hover:bg-brand-burgundy hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => remove(c.id)}
                  className="ml-auto rounded-lg p-1.5 text-brand-charcoal/40 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing ? (
        <CollectionModal
          draft={editing}
          products={products}
          busy={busy}
          onChange={setEditing}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      ) : null}
    </>
  );
}

function CollectionModal({
  draft,
  products,
  busy,
  onChange,
  onClose,
  onSave,
}: {
  draft: Partial<Collection>;
  products: Product[];
  busy: boolean;
  onChange: (c: Partial<Collection>) => void;
  onClose: () => void;
  onSave: (c: Partial<Collection>) => void;
}) {
  const set = (key: keyof Collection, value: unknown) =>
    onChange({ ...draft, [key]: value });
  const [filter, setFilter] = useState('');

  const filtered = products.filter((p) =>
    filter ? p.name.toLowerCase().includes(filter.toLowerCase()) : true,
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-stretch sm:justify-end">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-xs" onClick={onClose} />
      <div className="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-brand-ivory shadow-2xl sm:max-h-full sm:max-w-xl sm:rounded-none">
        <div className="flex items-center justify-between border-b border-brand-champagne bg-white px-5 py-4">
          <h2 className="font-serif text-2xl">
            {draft.id ? 'Edit Collection' : 'New Collection'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="rounded-xl border border-brand-champagne bg-white p-4">
            <SingleImageUploader
              label="Collection Cover Banner"
              value={draft.hero_image}
              onChange={(url) => set('hero_image', url)}
              aspect="landscape"
            />
          </div>

          <div className="space-y-4 rounded-xl border border-brand-champagne bg-white p-4">
            <div>
              <label className={labelCls}>Collection Name *</label>
              <input
                className={inputCls}
                placeholder="e.g. The Wedding Edit"
                value={draft.name ?? ''}
                onChange={(e) => set('name', e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Story / Description</label>
              <textarea
                rows={3}
                className={inputCls}
                placeholder="Describe the mood and inspiration of this edit…"
                value={draft.description ?? ''}
                onChange={(e) => set('description', e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Season / Tag (Optional)</label>
              <input
                className={inputCls}
                placeholder="e.g. Festive 2026"
                value={draft.season ?? ''}
                onChange={(e) => set('season', e.target.value)}
              />
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-brand-champagne bg-brand-ivory/50 px-3.5 py-2.5 text-sm font-medium">
              <span>Spotlight as Featured Collection on Homepage</span>
              <input
                type="checkbox"
                checked={!!draft.is_featured}
                onChange={(e) => set('is_featured', e.target.checked)}
              />
            </label>
          </div>

          <div className="rounded-xl border border-brand-champagne bg-white p-4">
            <label className={labelCls}>
              Select Products ({(draft.product_ids ?? []).length} chosen)
            </label>
            <input
              className={`${inputCls} mb-3`}
              placeholder="Search products to include…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
              {filtered.map((p) => {
                const checked = (draft.product_ids ?? []).includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      set(
                        'product_ids',
                        checked
                          ? (draft.product_ids ?? []).filter((id) => id !== p.id)
                          : [...(draft.product_ids ?? []), p.id],
                      )
                    }
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg border p-2 text-left text-xs transition',
                      checked
                        ? 'border-brand-burgundy bg-brand-burgundy/5'
                        : 'border-brand-champagne hover:bg-brand-ivory/60',
                    )}
                  >
                    <div className="relative h-10 w-9 shrink-0 overflow-hidden rounded bg-brand-champagne">
                      <SafeImage src={p.images?.[0]} alt="" fill sizes="40px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-brand-charcoal">{p.name}</p>
                      <p className="text-[11px] text-brand-charcoal/50">{formatINR(p.price)}</p>
                    </div>
                    <span
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                        checked ? 'bg-brand-burgundy text-white' : 'border border-brand-champagne',
                      )}
                    >
                      {checked ? <Check className="h-3 w-3" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-brand-champagne bg-white px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold uppercase tracking-wider text-brand-charcoal/60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(draft)}
            disabled={busy || !draft.name?.trim()}
            className="rounded-xl bg-brand-burgundy px-6 py-3 text-xs font-semibold uppercase tracking-widest text-white shadow-md hover:bg-brand-charcoal disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save Collection'}
          </button>
        </div>
      </div>
    </div>
  );
}
