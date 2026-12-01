import React, { useMemo, useState } from 'react';
import { ArrowRight, KeyRound, Search, ShieldCheck, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CountdownTimer, MagneticButton } from '../components/Effects';
import { ProductCard } from '../components/ProductCard';

export default function ShopPage() {
  const { products, settings, navigate } = useStore();
  const [selectedCat, setSelectedCat] = useState('All');
  const [search, setSearch] = useState('');

  const proProduct = products.find((p) => p.type === 'pro');
  const shopProducts = products.filter((p) => p.type !== 'pro');

  const categories = useMemo(() => {
    const cats = Array.from(new Set(shopProducts.map((p) => p.category).filter(Boolean)));
    return ['All', ...cats];
  }, [shopProducts]);

  const filtered = shopProducts.filter((p) => {
    const catOk = selectedCat === 'All' || p.category === selectedCat;
    const q = search.trim().toLowerCase();
    const qOk =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.short_text.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    return catOk && qOk;
  });

  const maxDiscount = Math.max(0, ...products.map((p) => p.discount_pct));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Breadcrumb & Heading */}
      <div className="text-xs text-[#7c978d]">Home / Shop</div>
      <p className="mt-2 text-xs font-semibold tracking-wider text-[#35d6a1]">DIGITAL PRODUCT COLLECTION</p>
      <h1 className="font-display mt-2 text-3xl sm:text-5xl font-bold text-[#eef5f0]">
        Trading Knowledge <span className="text-[#ffd479]">Library</span>
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#96b1a6]">
        Books, strategy guides and professional Excel journals — digital resources built to sharpen your mindset, strategy and trading routine.
      </p>

      {maxDiscount > 0 && (
        <div className="mt-5 inline-flex flex-wrap items-center gap-3 rounded-xl border border-[#3d351d] bg-[#141208] px-4 py-2 text-xs">
          <span className="font-semibold text-[#ffd479]">BLACK FRIDAY up to {maxDiscount}% OFF everything</span>
          <CountdownTimer endsAt={settings.offer_ends_at} compact />
        </div>
      )}

      {/* PRO Highlight Card */}
      {proProduct && (
        <div
          className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#3d361d] p-5 sm:p-6"
          style={{
            background:
              'radial-gradient(circle at 85% 50%, rgba(230,182,90,0.12), transparent 50%), #081519',
          }}
        >
          <div className="flex items-start sm:items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#ffd479] to-[#e6b65a] text-sm font-bold text-[#150f03]">
              PRO
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#eef5f0]">{proProduct.name}</h2>
              <p className="mt-0.5 text-xs text-[#9cb5aa]">
                Dashboard, calendar, reports, journals, notebook, calculators. Installable on Android &amp; desktop.{' '}
                {proProduct.discount_pct > 0 && (
                  <strong className="text-[#ffd479]">Black Friday {proProduct.discount_pct}% OFF.</strong>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
            <div className="text-right">
              {proProduct.list_price > proProduct.effective_usd && (
                <div className="font-mono-num text-xs text-[#799187] line-through">${proProduct.list_price}</div>
              )}
              <div className="font-mono-num text-2xl font-bold text-[#eef5f0]">${proProduct.effective_usd}</div>
            </div>
            <MagneticButton variant="gold" onClick={() => navigate('/pro')}>
              <span>Get PRO</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>
          </div>
        </div>
      )}

      {/* Filter Tabs + Search */}
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = selectedCat === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCat(cat)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#74ef9e] text-[#05130d]'
                    : 'border border-[#1d3933] bg-[#0a181c] text-[#b4cbc1] hover:border-[#35d6a1]/50'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#708b81] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guides & journals..."
            className="w-full rounded-xl border border-[#1d3933] bg-[#081519] pl-10 pr-3.5 py-2 text-xs text-[#eef5f0] placeholder:text-[#6e887e] focus:border-[#35d6a1] focus:outline-none"
          />
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[#193330] bg-[#09181c] p-10 text-center text-sm text-[#86a397]">
          No products match that filter.
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Trust Row */}
      <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          {
            icon: KeyRound,
            title: 'Instant license unlock',
            desc: 'Receive your NTP key after verification and unlock downloads in Pro Access.',
          },
          {
            icon: ShieldCheck,
            title: 'Pay your way',
            desc: 'bKash · Nagad · Rocket · Bank · Binance · USDT · PayPal supported.',
          },
          {
            icon: MessageCircle,
            title: 'WhatsApp & Email Support',
            desc: 'Direct Bangladeshi trader support for setup, keys, and questions.',
          },
        ].map((item) => (
          <div key={item.title} className="rounded-2xl border border-[#17302c] bg-[#081519] p-5">
            <item.icon className="w-5 h-5 text-[#74ef9e]" />
            <h3 className="mt-2.5 text-sm font-semibold text-[#eef5f0]">{item.title}</h3>
            <p className="mt-1 text-xs text-[#8da89d]">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
