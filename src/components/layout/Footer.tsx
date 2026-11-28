import Link from 'next/link';
import { Camera, MessageCircle, Mail, Globe, Lock } from 'lucide-react';
import { DiamondMotif } from '@/components/store/DiamondMotif';

const COLS = [
  {
    heading: 'Boutique',
    links: [
      { label: 'All Jewellery', href: '/shop?category=JEWELLERY' },
      { label: 'Signature Bangles', href: '/bangles' },
      { label: 'Navira Home Decor', href: '/home-decor' },
      { label: 'New Arrivals', href: '/shop?filter=new' },
      { label: 'The Allure Edit', href: '/collections/the-allure-edit' },
    ],
  },
  {
    heading: 'Information',
    links: [
      { label: 'Our Story', href: '/about' },
      { label: 'Jewellery Care Guide', href: '/care' },
      { label: 'Track Your Order', href: '/track' },
      { label: 'Contact & Studio', href: '/contact' },
    ],
  },
  {
    heading: 'Customer Care',
    links: [
      { label: 'Shipping & Delivery', href: '/shipping' },
      { label: 'Returns & Exchange', href: '/returns' },
      { label: 'FAQs', href: '/faqs' },
    ],
  },
  {
    heading: 'Legal & Studio',
    links: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
      { label: 'Admin Studio', href: '/admin' },
    ],
  },
];

export default function Footer() {
  const whatsapp = '9115503135';
  const email = 'allureadorn1321@gmail.com';

  return (
    <footer className="mt-16 border-t border-brand-gold/30 bg-brand-burgundy text-white sm:mt-24">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-6">
          <div className="sm:col-span-2">
            <h2 className="font-serif text-2xl tracking-[0.22em]">ALLURE ADORN</h2>
            <DiamondMotif className="my-3.5 text-xs" />
            <p className="max-w-xs text-sm leading-relaxed text-white/75">
              Adornment, made to be remembered. Timeless anti-tarnish jewellery
              and considered home decor, crafted with quiet luxury.
            </p>
            <div className="mt-6 flex flex-wrap gap-3.5">
              <a
                href="https://www.instagram.com/allureadorn.in"
                target="_blank"
                rel="noreferrer"
                aria-label="Allure Adorn Instagram"
                className="flex h-9 w-9 items-center justify-center border border-white/20 text-white/85 transition hover:border-brand-gold hover:text-brand-gold"
              >
                <Camera className="h-4 w-4" />
              </a>
              <a
                href="https://www.facebook.com/share/1CuP1DdFeg/"
                target="_blank"
                rel="noreferrer"
                aria-label="Allure Adorn Facebook"
                className="flex h-9 w-9 items-center justify-center border border-white/20 text-white/85 transition hover:border-brand-gold hover:text-brand-gold"
              >
                <Globe className="h-4 w-4" />
              </a>
              <a
                href={whatsapp ? `https://wa.me/${whatsapp}` : '/contact'}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                className="flex h-9 w-9 items-center justify-center border border-white/20 text-white/85 transition hover:border-brand-gold hover:text-brand-gold"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
              <a
                href={`mailto:${email}`}
                aria-label="Email"
                className="flex h-9 w-9 items-center justify-center border border-white/20 text-white/85 transition hover:border-brand-gold hover:text-brand-gold"
              >
                <Mail className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-6 border-t border-white/15 pt-4">
              <h3 className="text-[11px] uppercase tracking-[0.25em] text-brand-gold">
                Navira Home Decor
              </h3>
              <div className="mt-2.5 flex gap-3">
                <a
                  href="https://www.instagram.com/navira.1321"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-white/75 hover:text-brand-gold"
                >
                  <Camera className="h-3.5 w-3.5" /> @navira.1321
                </a>
                <a
                  href="https://www.facebook.com/share/1bNYqRzvHJ/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-white/75 hover:text-brand-gold"
                >
                  <Globe className="h-3.5 w-3.5" /> Facebook
                </a>
              </div>
            </div>
          </div>

          {COLS.map((col) => (
            <div key={col.heading}>
              <h3 className="mb-3.5 text-[11px] uppercase tracking-[0.25em] text-brand-gold">
                {col.heading}
              </h3>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="inline-flex items-center gap-1.5 text-sm text-white/75 transition hover:text-white"
                    >
                      {l.href === '/admin' ? <Lock className="h-3 w-3 text-brand-gold" /> : null}
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center gap-3 border-t border-white/15 pt-8 text-center">
          <DiamondMotif className="text-xs" />
          <p className="text-xs text-white/60">
            © {new Date().getFullYear()} Allure Adorn &amp; Navira Home Decor · Ludhiana, Punjab. All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
