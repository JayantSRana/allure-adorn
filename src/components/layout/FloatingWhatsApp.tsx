'use client';

import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function FloatingWhatsApp({
  phone = '9115503135',
}: {
  phone?: string;
}) {
  const pathname = usePathname();
  if (pathname.startsWith('/checkout')) return null;

  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const href = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    'Hello Allure Adorn, I would like assistance choosing a piece from your boutique.',
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with Boutique Stylist on WhatsApp"
      className={cn(
        'group fixed right-4 z-30 flex items-center gap-2 rounded-full border border-brand-gold/80 bg-brand-burgundy px-3.5 py-3 text-white shadow-xl transition-all duration-300 hover:bg-brand-charcoal sm:right-6 sm:rounded-none sm:px-4',
        'bottom-20 lg:bottom-6',
      )}
    >
      <MessageCircle className="h-4 w-4 text-brand-gold transition-transform group-hover:scale-110" />
      <span className="hidden text-[10px] uppercase tracking-[0.22em] sm:inline">
        Stylist Concierge
      </span>
    </a>
  );
}
