'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Lock, Delete, ArrowLeft } from 'lucide-react';
import { DiamondMotif } from '@/components/store/DiamondMotif';
import { verifyAdminPin } from '@/app/admin/actions';

export default function AdminGate() {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const attemptVerify = async (code: string) => {
    setError('');
    setLoading(true);
    const res = await verifyAdminPin(code);
    if (!res.ok) {
      setError(res.error ?? 'Incorrect PIN.');
      setPin('');
      setLoading(false);
      return;
    }
    window.location.reload();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin) return;
    await attemptVerify(pin);
  };

  const pressDigit = (d: string) => {
    if (loading) return;
    setError('');
    const next = (pin + d).slice(0, 8);
    setPin(next);
    if (next.length === 4) {
      attemptVerify(next);
    }
  };

  const backspace = () => {
    if (loading) return;
    setPin((p) => p.slice(0, -1));
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-charcoal px-4 py-8">
      <div className="w-full max-w-sm rounded-2xl border border-brand-gold/30 bg-brand-ivory p-7 text-center shadow-2xl sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-burgundy/10">
          <Lock className="h-5 w-5 text-brand-burgundy" />
        </div>
        <h1 className="mt-4 font-serif text-2xl tracking-[0.22em] text-brand-charcoal">
          ALLURE ADORN
        </h1>
        <div className="flex justify-center py-2">
          <DiamondMotif className="text-xs" />
        </div>
        <p className="text-xs uppercase tracking-[0.22em] text-brand-charcoal/55">
          Boutique Admin Studio
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <input
            autoFocus
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
            placeholder="••••"
            className="w-full rounded-xl border border-brand-champagne bg-white px-4 py-3 text-center text-2xl tracking-[0.6em] text-brand-charcoal outline-none focus:border-brand-burgundy"
          />

          {error ? (
            <p className="rounded-lg bg-red-50 py-1.5 text-xs font-medium text-red-700">
              {error}
            </p>
          ) : null}

          {/* Touch-friendly PIN pad for phones */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => pressDigit(digit)}
                className="rounded-xl border border-brand-champagne bg-white py-3 font-serif text-xl text-brand-charcoal shadow-2xs transition active:scale-95 active:bg-brand-champagne"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPin('')}
              className="rounded-xl border border-brand-champagne bg-brand-champagne/40 py-3 text-[11px] font-medium uppercase tracking-wider text-brand-charcoal/65 active:scale-95"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => pressDigit('0')}
              className="rounded-xl border border-brand-champagne bg-white py-3 font-serif text-xl text-brand-charcoal shadow-2xs transition active:scale-95 active:bg-brand-champagne"
            >
              0
            </button>
            <button
              type="button"
              onClick={backspace}
              aria-label="Backspace"
              className="flex items-center justify-center rounded-xl border border-brand-champagne bg-brand-champagne/40 py-3 text-brand-charcoal/70 active:scale-95"
            >
              <Delete className="h-5 w-5" />
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || pin.length < 4}
            className="w-full rounded-xl bg-brand-burgundy py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-white shadow-md transition hover:bg-brand-charcoal disabled:opacity-50"
          >
            {loading ? 'Opening Studio…' : 'Unlock Admin'}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-brand-champagne pt-4 text-[11px] text-brand-charcoal/50">
          <Link href="/" className="inline-flex items-center gap-1 hover:text-brand-burgundy">
            <ArrowLeft className="h-3 w-3" /> Back to Store
          </Link>
          <span>Default PIN: 0314</span>
        </div>
      </div>
    </div>
  );
}
