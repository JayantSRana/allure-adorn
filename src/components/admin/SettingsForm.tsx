'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Cloud } from 'lucide-react';
import { SystemSettings } from '@/types';
import { cn } from '@/lib/utils';

const inputCls =
  'w-full rounded-lg border border-brand-champagne bg-white px-3.5 py-2.5 text-sm text-brand-charcoal outline-none transition focus:border-brand-burgundy';
const labelCls = 'mb-1.5 block text-xs font-semibold text-brand-charcoal/80';

const FIELD_LABELS: Partial<Record<keyof SystemSettings, { label: string; hint?: string }>> = {
  store_open: {
    label: 'Store Open for Orders',
    hint: 'Turn off temporarily if taking a holiday break',
  },
  cod_enabled: {
    label: 'Enable Cash on Delivery (COD)',
    hint: 'Allow customers to pay when their order arrives',
  },
  discount_enabled: {
    label: 'Enable Storewide Automatic Discount',
    hint: 'Applies discount % automatically at checkout',
  },
  discount_percent: { label: 'Storewide Discount Percentage (%)' },
  discount_code: { label: 'Promo / Discount Code Label (Optional)' },
  free_shipping_threshold: { label: 'Free Shipping Above (₹)' },
  shipping_fee_flat: { label: 'Standard Shipping Fee (₹)' },
  international_shipping_enabled: { label: 'Allow International Shipping' },
  announcement_bar_enabled: {
    label: 'Show Top Announcement Ribbon',
    hint: 'Displayed at the very top of every storefront page',
  },
  announcement_bar_text: { label: 'Top Announcement Text' },
  whatsapp_number: { label: 'Boutique WhatsApp Number (e.g. 9115503135)' },
  instagram_handle: { label: 'Instagram Handle (without @)' },
  google_sheets_auto_sync: {
    label: 'Auto-Sync Stock, Prices & Tracking from Google Sheets',
    hint: 'Automatically pulls edits made in your Google Sheet while keeping Admin Website Sections in Upstash Cloud',
  },
  google_sheets_webhook_url: {
    label: '2-Way Google Sheets Apps Script URL',
    hint: 'Automatically pushes every new order to Sheets & pulls Sheet updates 24/7',
  },
  admin_pin: { label: 'Owner Admin PIN (4–8 digits)' },
  staff_pin: { label: 'Staff PIN (4–8 digits)' },
};

export default function SettingsForm({
  initial,
  fields,
  title = 'Settings',
}: {
  initial: SystemSettings;
  fields: (keyof SystemSettings)[];
  title?: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState<SystemSettings>(initial);
  const [busy, setBusy] = useState(false);
  const [savedCloud, setSavedCloud] = useState(false);

  const set = (key: keyof SystemSettings, value: unknown) =>
    setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    setBusy(true);
    setSavedCloud(false);
    const payload: Record<string, unknown> = {};
    fields.forEach((k) => (payload[k] = form[k]));
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setSavedCloud(true);
        router.refresh();
        setTimeout(() => setSavedCloud(false), 3500);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-brand-champagne bg-white p-5 shadow-2xs">
      <h2 className="mb-4 font-serif text-2xl text-brand-charcoal">{title}</h2>
      <div className="space-y-4">
        {fields.map((key) => {
          const value = form[key];
          const meta = FIELD_LABELS[key] || { label: humanize(key) };
          const isBool =
            typeof value === 'boolean' ||
            [
              'store_open',
              'cod_enabled',
              'discount_enabled',
              'international_shipping_enabled',
              'announcement_bar_enabled',
              'google_sheets_auto_sync',
            ].includes(key);

          if (isBool) {
            const checked = Boolean(value);
            return (
              <div
                key={key}
                onClick={() => set(key, !checked)}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-brand-champagne bg-brand-ivory/40 px-4 py-3.5 transition hover:border-brand-gold"
              >
                <div>
                  <p className="text-sm font-medium text-brand-charcoal">{meta.label}</p>
                  {meta.hint ? (
                    <p className="mt-0.5 text-xs text-brand-charcoal/55">{meta.hint}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  className={cn(
                    'h-6 w-11 shrink-0 rounded-full transition',
                    checked ? 'bg-brand-burgundy' : 'bg-brand-champagne',
                  )}
                >
                  <span
                    className={cn(
                      'block h-4 w-4 rounded-full bg-white shadow transition-transform',
                      checked ? 'translate-x-6' : 'translate-x-1',
                    )}
                  />
                </button>
              </div>
            );
          }

          const isNumber =
            typeof value === 'number' ||
            ['discount_percent', 'free_shipping_threshold', 'shipping_fee_flat'].includes(
              key,
            );

          return (
            <div key={key}>
              <label className={labelCls}>{meta.label}</label>
              {meta.hint ? (
                <p className="mb-1.5 text-xs text-brand-charcoal/55">{meta.hint}</p>
              ) : null}
              <input
                className={inputCls}
                type={isNumber ? 'number' : 'text'}
                value={value === undefined || value === null ? '' : String(value)}
                onChange={(e) => set(key, e.target.value)}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-brand-champagne pt-4">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-burgundy px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white shadow-md transition hover:bg-brand-charcoal disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {busy ? 'Saving to Cloud…' : 'Save Changes'}
        </button>

        {savedCloud ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            <Cloud className="h-4 w-4 text-emerald-600" />
            Saved &amp; Synced to Upstash Cloud ✓
          </span>
        ) : null}
      </div>
    </div>
  );
}

function humanize(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
