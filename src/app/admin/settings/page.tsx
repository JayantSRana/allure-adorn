import Link from 'next/link';
import { FileSpreadsheet, ArrowRight } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/ui';
import SettingsForm from '@/components/admin/SettingsForm';
import UpstashCloudCard from '@/components/admin/UpstashCloudCard';
import { ensureDatabase } from '@/lib/db';

export const dynamic = 'force-dynamic';

const FIELDS = [
  'announcement_bar_enabled',
  'announcement_bar_text',
  'whatsapp_number',
  'instagram_handle',
  'google_sheets_auto_sync',
  'google_sheets_webhook_url',
  'admin_pin',
  'staff_pin',
] as const;

export default async function AdminSettingsPage() {
  const db = await ensureDatabase();
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Settings & Cloud Sync"
        subtitle="Upstash cloud storage across all devices, Google Sheets two-way sync, and store access PINs."
      />

      {/* 1. Live Upstash Cloud Storage Card */}
      <UpstashCloudCard />

      {/* 2. Google Sheets 2-Way Sync Shortcut Card */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-brand-champagne bg-white p-5 shadow-2xs sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-serif text-xl text-brand-charcoal">
              Google Sheets Two-Way Sync
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-brand-charcoal/65">
              Customer orders automatically flow into Google Sheets, and any stock,
              price, or tracking updates you make in Google Sheets sync back into the
              website &amp; Upstash Cloud.
            </p>
          </div>
        </div>
        <Link
          href="/admin/sheets"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-burgundy px-4 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-brand-charcoal"
        >
          <span>Open Sheets Sync</span>
          <ArrowRight className="h-3.5 w-3.5 text-brand-gold" />
        </Link>
      </div>

      {/* 3. Store Identity & PIN Settings (Auto-saves to Upstash Cloud) */}
      <SettingsForm
        initial={db.settings}
        fields={[...FIELDS]}
        title="Boutique Identity, Webhook & PINs"
      />
    </div>
  );
}
