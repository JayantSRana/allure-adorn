'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Cloud,
  CheckCircle2,
  RefreshCw,
  UploadCloud,
  Settings2,
  AlertCircle,
  Smartphone,
} from 'lucide-react';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

interface CloudStatus {
  configured: boolean;
  connected: boolean;
  url: string | null;
  maskedToken: string | null;
  latencyMs: number;
  lastSyncedAt: string | null;
  pingError: string | null;
  counts?: {
    products: number;
    sections: number;
    collections: number;
    orders: number;
  };
}

export default function UpstashCloudCard() {
  const router = useRouter();
  const [status, setStatus] = useState<CloudStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/cloud', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as CloudStatus;
        setStatus(data);
        if (data.url && !urlInput) setUrlInput(data.url);
        if (!data.connected) setShowConfig(true);
      }
    } finally {
      setLoading(false);
    }
  }, [urlInput]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async (action: 'push' | 'pull') => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/cloud', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cloud sync failed');
      setMsg({
        type: 'ok',
        text:
          action === 'push'
            ? 'All website sections, products, photos & settings pushed to Upstash Cloud!'
            : 'Pulled latest state from Upstash Cloud!',
      });
      await load();
      router.refresh();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Cloud sync failed',
      });
    } finally {
      setBusy(false);
    }
  };

  const saveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/cloud', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_credentials',
          url: urlInput,
          token: tokenInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not connect to Upstash');
      setMsg({
        type: 'ok',
        text: `Connected to Upstash Cloud (${data.latencyMs}ms) & synced all data!`,
      });
      setShowConfig(false);
      setTokenInput('');
      await load();
      router.refresh();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Connection failed',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-brand-champagne bg-white p-5 shadow-2xs">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3.5">
          <div
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
              status?.connected
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700',
            )}
          >
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif text-xl text-brand-charcoal">
                Upstash Cloud Sync
              </h3>
              {loading ? (
                <span className="rounded-full bg-brand-champagne/50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-charcoal/60">
                  Checking…
                </span>
              ) : status?.connected ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  Live Across All Devices ({status.latencyMs}ms)
                </span>
              ) : (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
                  Action Needed · Reconnect Upstash
                </span>
              )}
            </div>

            {!loading && status && !status.connected && status.pingError ? (
              <p className="mt-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <strong>Cloud endpoint unreachable ({status.pingError}):</strong> Free-tier Upstash databases auto-archive after inactivity. Unarchive your DB at{' '}
                <a
                  href="https://console.upstash.com"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold underline"
                >
                  console.upstash.com
                </a>{' '}
                or create a new free Redis DB and paste its REST URL &amp; Token below!
              </p>
            ) : null}

            <p className="mt-1 text-xs leading-relaxed text-brand-charcoal/65">
              Every time you tap <strong>Save Changes</strong> on any website section,
              product, photo, or setting, it saves automatically to Upstash Cloud so all
              phones and computers stay in sync.
            </p>

            {status?.url ? (
              <p className="mt-1.5 font-mono text-[11px] text-brand-charcoal/55">
                Endpoint: {status.url}{' '}
                {status.maskedToken ? `· Token: ${status.maskedToken}` : ''}
              </p>
            ) : null}

            {status?.lastSyncedAt ? (
              <p className="mt-1 flex items-center gap-1.5 text-[11px] text-emerald-700">
                <Smartphone className="h-3.5 w-3.5" />
                Last synced: {formatDateTime(status.lastSyncedAt)}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy || !status?.connected}
            onClick={() => runAction('push')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-burgundy px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-brand-charcoal disabled:opacity-50"
          >
            <UploadCloud className="h-3.5 w-3.5" /> Sync to Cloud
          </button>
          <button
            type="button"
            disabled={busy || !status?.connected}
            onClick={() => runAction('pull')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-champagne px-3 py-2 text-xs font-medium text-brand-charcoal hover:border-brand-gold disabled:opacity-50"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', busy && 'animate-spin')} /> Pull Cloud
          </button>
          <button
            type="button"
            onClick={() => setShowConfig((s) => !s)}
            className="rounded-lg border border-brand-champagne p-2 text-brand-charcoal/65 hover:border-brand-charcoal"
            title="Configure Upstash credentials"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Cloud Record Counts */}
      {status?.counts ? (
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-brand-champagne/70 pt-3.5 sm:grid-cols-4">
          {[
            ['Website Sections', status.counts.sections],
            ['Products in Cloud', status.counts.products],
            ['Collections', status.counts.collections],
            ['Orders Stored', status.counts.orders],
          ].map(([label, val]) => (
            <div
              key={String(label)}
              className="rounded-lg bg-brand-ivory/60 px-3 py-2 text-center"
            >
              <p className="font-serif text-lg font-semibold text-brand-charcoal">
                {val}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-brand-charcoal/55">
                {label}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {msg ? (
        <div
          className={cn(
            'mt-3 flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-medium',
            msg.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800'
              : 'bg-red-50 text-red-700',
          )}
        >
          {msg.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{msg.text}</span>
        </div>
      ) : null}

      {showConfig ? (
        <form
          onSubmit={saveCredentials}
          className="mt-4 space-y-3 rounded-xl border border-brand-champagne bg-brand-ivory/50 p-4"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-burgundy">
            Update Upstash Redis REST Credentials
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-brand-charcoal/70">
                UPSTASH_REDIS_REST_URL
              </label>
              <input
                required
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://your-db.upstash.io"
                className="w-full rounded-lg border border-brand-champagne bg-white px-3 py-2 text-xs outline-none focus:border-brand-burgundy"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-brand-charcoal/70">
                UPSTASH_REDIS_REST_TOKEN
              </label>
              <input
                required
                type="password"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Paste Upstash REST Token"
                className="w-full rounded-lg border border-brand-champagne bg-white px-3 py-2 text-xs outline-none focus:border-brand-burgundy"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowConfig(false)}
              className="px-3 py-1.5 text-xs text-brand-charcoal/60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-brand-burgundy px-4 py-2 text-xs font-semibold text-white"
            >
              {busy ? 'Testing & Saving…' : 'Connect & Sync'}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
