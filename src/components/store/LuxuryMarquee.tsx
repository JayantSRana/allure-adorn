const ITEMS = [
  '18K Anti-Tarnish Finish',
  'Gift-Ready Luxury Packaging',
  'Worldwide Shipping Available',
  'Cash on Delivery Across India',
  'Handpicked Boutique Craftsmanship',
  'Navira Home Decor & Allure Adorn',
];

export default function LuxuryMarquee() {
  const doubled = [...ITEMS, ...ITEMS];
  return (
    <div className="overflow-hidden border-y border-brand-gold/25 bg-brand-charcoal py-3 text-brand-ivory">
      <div className="animate-marquee flex items-center gap-8 whitespace-nowrap">
        {doubled.map((item, idx) => (
          <span
            key={idx}
            className="inline-flex items-center gap-8 text-[10px] uppercase tracking-[0.3em] text-brand-ivory/90 sm:text-[11px]"
          >
            <span>{item}</span>
            <span className="text-brand-gold" aria-hidden="true">
              ◆
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
