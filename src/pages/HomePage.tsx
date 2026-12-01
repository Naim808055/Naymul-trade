import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calculator,
  Check,
  ChevronDown,
  FileSpreadsheet,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CountdownTimer, MagneticButton, Reveal, SpotlightCard } from '../components/Effects';
import { ProductCard } from '../components/ProductCard';
import { ReviewsSection } from '../components/ReviewsSection';

const TICKER_ITEMS = [
  { pair: 'BTC / USD', market: 'Crypto market', price: '$92,410', change: '+1.8%' },
  { pair: 'ETH / USD', market: 'Crypto market', price: '$3,145', change: '+2.4%' },
  { pair: 'XAU / USD', market: 'Gold market', price: '$2,648.20', change: '+0.6%' },
  { pair: 'EUR / USD', market: 'Forex market', price: '1.0542', change: '-0.2%' },
  { pair: 'GBP / USD', market: 'Forex market', price: '1.2685', change: '+0.4%' },
  { pair: 'US100', market: 'Index CFD', price: '20,890', change: '+0.9%' },
];

export default function HomePage() {
  const { navigate, products, settings } = useStore();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const proProduct = products.find((p) => p.id === (settings.main_pro_product || 'pro'));
  const featured = products
    .filter((p) => ['complete', 'psychology', 'forex'].includes(p.id))
    .slice(0, 3);
  const featuredList = featured.length > 0 ? featured : products.filter((p) => p.type !== 'pro').slice(0, 3);

  const faqs = [
    {
      q: 'Does Naymul Trade guarantee trading profits?',
      a: 'No. All resources, Excel journals, and the PRO analytics app are educational tools designed to strengthen discipline and review habits. Trading involves risk and no material guarantees profit.',
    },
    {
      q: 'How do I receive my digital products and PRO license key?',
      a: 'After completing checkout with your bKash/Nagad/Rocket or USD payment Transaction ID, the owner verifies payment and approves your order. You receive a unique NTP-XXXX-XXXX-XXXX license key to unlock downloads and PRO instantly.',
    },
    {
      q: 'Can I save chart screenshots in the 31-day journal?',
      a: 'Yes. Both our free browser 31-Day Journal and NAYMUL TRADE PRO support saving trade notes, strategy tags, and chart screenshots with full CSV/JSON export.',
    },
    {
      q: 'Are the trading calculators broker-accurate?',
      a: 'Our calculators give transparent mathematical estimates based on your entered balance, risk %, stop distance, and pip value. Always verify exact contract sizes and spreads with your broker.',
    },
  ];

  return (
    <div>
      {/* HERO SECTION */}
      <section className="mx-auto max-w-7xl px-4 pt-10 pb-14 sm:px-6 lg:pt-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-semibold tracking-wider text-[#74ef9e]">
              TRADING PSYCHOLOGY · RISK · DISCIPLINE
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.65rem] font-bold leading-[1.08] tracking-tight text-[#eef5f0] text-balance">
              Trade with a <span className="text-[#74ef9e]">Clear Mind.</span> Build Better Habits.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#9cb5aa]">
              Practical trading-psychology resources, structured journals, and analytics built to help you understand your emotions, review every execution, and build a calm, repeatable trading process.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <MagneticButton variant="mint" onClick={() => navigate('/shop')}>
                <span>Explore PDF Library</span>
                <ArrowUpRight className="w-4 h-4" />
              </MagneticButton>
              <MagneticButton variant="ghost" onClick={() => navigate('/about')}>
                <span>Discover Naymul Trade</span>
              </MagneticButton>
            </div>

            {/* Clean stats strip */}
            <div className="grid grid-cols-3 gap-4 border-t border-[#162d2a] pt-6 max-w-lg">
              <div>
                <div className="font-display text-xl sm:text-2xl font-bold text-[#74ef9e]">31 Days</div>
                <div className="mt-0.5 text-xs text-[#88a398]">Journal routine</div>
              </div>
              <div>
                <div className="font-display text-xl sm:text-2xl font-bold text-[#74ef9e]">5 Guides</div>
                <div className="mt-0.5 text-xs text-[#88a398]">Strategy frameworks</div>
              </div>
              <div>
                <div className="font-display text-xl sm:text-2xl font-bold text-[#74ef9e]">Mindset</div>
                <div className="mt-0.5 text-xs text-[#88a398]">First approach</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md overflow-hidden rounded-[26px] border border-[#183530] bg-[#050d10] shadow-2xl nt-float-slow">
              <img
                src="/src/assets/images/hero_trading_crystal_1796142399816.jpg"
                alt="Naymul Trade crystalline market discipline emblem"
                referrerPolicy="no-referrer"
                className="w-full aspect-square object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061015]/60 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* MARKET WATCHLIST TICKER STRIP */}
      <div className="border-y border-[#132926] bg-[#071317]/80 py-3 overflow-hidden">
        <div className="nt-ticker-track gap-4 px-4">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <div
              key={idx}
              className="flex items-center gap-4 rounded-xl border border-[#18312d] bg-[#09181d] px-4 py-2 shrink-0"
            >
              <div>
                <div className="text-xs font-semibold text-[#eef5f0]">{item.pair}</div>
                <div className="text-[11px] text-[#789388]">{item.market}</div>
              </div>
              <div className="text-right">
                <div className="font-mono-num text-xs font-semibold text-[#cde5da]">{item.price}</div>
                <div
                  className={`font-mono-num text-[11px] ${
                    item.change.startsWith('+') ? 'text-[#74ef9e]' : 'text-red-400'
                  }`}
                >
                  {item.change}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* BLACK FRIDAY PRO PROMO BANNER */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <Reveal>
          <div
            className="relative overflow-hidden rounded-[24px] border border-[#3a351e] p-6 sm:p-10"
            style={{
              background:
                'radial-gradient(circle at 80% 30%, rgba(230,182,90,0.14), transparent 55%), linear-gradient(145deg, #0b1b1d 0%, #071215 100%)',
            }}
          >
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-5">
                <p className="text-xs font-semibold tracking-wider text-[#ffd479]">
                  BLACK FRIDAY SALE · LIMITED TIME
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-[#eef5f0]">
                  NAYMUL TRADE <span className="text-[#ffd479]">PRO</span> is now{' '}
                  {proProduct?.discount_pct ?? 70}% OFF
                </h2>
                <p className="text-sm leading-relaxed text-[#a6beb3]">
                  The complete trading journal &amp; analytics app — dashboard, calendar, reports, risk calculators and more. Works offline on your phone and computer. Pay once, use it for life.
                </p>

                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-mono-num text-4xl font-bold text-[#eef5f0]">
                    ${proProduct?.effective_usd ?? 90}
                  </span>
                  <span className="font-mono-num text-lg text-[#758f85] line-through">
                    ${proProduct?.list_price ?? 300}
                  </span>
                  <span className="rounded-lg bg-red-500/20 border border-red-400/30 px-2.5 py-0.5 text-xs font-bold text-red-200">
                    SAVE ${(proProduct?.list_price ?? 300) - (proProduct?.effective_usd ?? 90)}
                  </span>
                </div>
                <p className="font-mono-num text-xs font-medium text-[#ffd479]">
                  ≈ ৳{(proProduct?.effective_bdt ?? 10980).toLocaleString('en-US')} via bKash / Nagad / Rocket
                </p>

                <CountdownTimer endsAt={settings.offer_ends_at} />

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <MagneticButton variant="gold" onClick={() => navigate('/pro')}>
                    <span>Buy PRO Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </MagneticButton>
                  <MagneticButton variant="ghost" onClick={() => navigate('/pro')}>
                    <span>See all features</span>
                  </MagneticButton>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative overflow-hidden rounded-2xl border border-[#28453e] bg-[#061015] shadow-2xl">
                  <img
                    src="/src/assets/images/pro_dashboard_preview_1796142402937.jpg"
                    alt="NAYMUL TRADE PRO Dashboard Interface"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full aspect-video object-cover"
                  />
                  <div className="flex items-center justify-between border-t border-[#18332f] bg-[#071519]/95 px-4 py-2.5 text-xs">
                    <span className="font-mono-num font-semibold text-[#74ef9e]">Win rate · Equity Analytics</span>
                    <span className="text-[#c5dcd1]">Offline · Private · Installable</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* TOP RESOURCES */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <Reveal>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">DIGITAL LEARNING LIBRARY</p>
              <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold text-[#eef5f0]">Top Resources</h2>
            </div>
            <p className="text-sm text-[#8da89d] max-w-md">
              Books, strategy guides and Excel journals to build your mindset, your strategy and your routine.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredList.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="mt-8 text-center">
            <MagneticButton variant="ghost" onClick={() => navigate('/shop')}>
              <span>View All Resources</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>
          </div>
        </Reveal>
      </section>

      {/* FREE WORKSPACE TOOLS */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <Reveal>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">YOUR TRADING WORKSPACE</p>
              <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold text-[#eef5f0]">
                Track. Calculate. Improve.
              </h2>
            </div>
            <p className="text-sm text-[#8da89d] max-w-md">
              Record every trade, review your daily discipline and calculate risk before entering the market.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: FileSpreadsheet,
                kicker: '31-DAY CHALLENGE',
                title: 'Trading Journal',
                desc: 'Log pairs, buy/sell direction, entry and exit, profit or loss, screenshots and lessons learned.',
                cta: 'Open Journal',
                to: '/journal',
              },
              {
                icon: Calculator,
                kicker: 'RISK MANAGEMENT',
                title: 'Trading Calculator',
                desc: 'Calculate risk, position size, stop distance and risk/reward before entering a trade.',
                cta: 'Open Trading Calculator',
                to: '/calculators',
              },
              {
                icon: TrendingUp,
                kicker: 'TRADE RESULT',
                title: 'Profit / Loss Calculator',
                desc: 'Calculate long or short trade results, fees and estimated net profit or loss.',
                cta: 'Open P/L Calculator',
                to: '/calculators',
              },
            ].map((tool) => (
              <SpotlightCard
                key={tool.title}
                onClick={() => navigate(tool.to)}
                className="p-6 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#24473f] bg-[#0b1f23] text-[#74ef9e]">
                    <tool.icon className="w-5 h-5" />
                  </div>
                  <p className="mt-4 text-[11px] font-semibold tracking-wider text-[#35d6a1]">{tool.kicker}</p>
                  <h3 className="font-display mt-1 text-xl font-bold text-[#eef5f0]">{tool.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#90aba0]">{tool.desc}</p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#74ef9e]">
                  <span>{tool.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </SpotlightCard>
            ))}
          </div>
        </Reveal>
      </section>

      {/* MINDSET & REVIEW SPLIT */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <Reveal>
          <div className="grid grid-cols-1 items-center gap-8 rounded-[24px] border border-[#18322e] bg-[#081519]/90 p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-5 flex items-center justify-center rounded-2xl border border-[#1d3a35] bg-[#061015] py-16 px-6">
              <span className="font-display text-3xl sm:text-4xl font-bold tracking-wider text-[#e6b65a]">
                DISCIPLINE
              </span>
            </div>
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">THE REAL EDGE</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#eef5f0]">
                Your mindset is part of your trading system.
              </h2>
              <p className="text-sm leading-relaxed text-[#97b2a7]">
                A strategy alone is not enough. How you manage risk, respond to losses, handle uncertainty and follow your plan shapes your long-term consistency.
              </p>
              <ul className="space-y-2 text-sm text-[#c6ded2]">
                {[
                  'Recognize emotional trading patterns early',
                  'Build a repeatable daily journaling habit',
                  'Review execution quality instead of chasing outcomes',
                  'Learn to think in probabilities across large samples',
                ].map((line) => (
                  <li key={line} className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#74ef9e] shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <MagneticButton variant="mint" onClick={() => navigate('/learning')}>
                  <BookOpen className="w-4 h-4" />
                  <span>Explore Learning Approach</span>
                </MagneticButton>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 3-STEP LEARNING PATH & PRE-TRADE CHECK */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <Reveal>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                num: '01 / UNDERSTAND',
                title: 'Know your psychology',
                desc: 'Recognize fear, greed, FOMO, revenge trading and the pressure to recover losses.',
              },
              {
                num: '02 / PREPARE',
                title: 'Plan risk before entry',
                desc: 'Define invalidation, position size and acceptable loss before placing any trade.',
              },
              {
                num: '03 / REVIEW',
                title: 'Learn from your journal',
                desc: 'Record screenshots, review execution and identify one practical improvement each day.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-[#18312d] bg-[#09171c] p-6"
              >
                <p className="text-[11px] font-semibold tracking-wider text-[#35d6a1]">{step.num}</p>
                <h3 className="font-display mt-2 text-xl font-bold text-[#eef5f0]">{step.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#90aba0]">{step.desc}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* VERIFIED CUSTOMER REVIEWS */}
      <Reveal>
        <ReviewsSection />
      </Reveal>

      {/* FAQ TEASER */}
      <section className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">QUICK ANSWERS</p>
            <h2 className="font-display mt-1.5 text-2xl sm:text-3xl font-bold text-[#eef5f0]">
              Before you get started.
            </h2>
          </div>
          <button
            onClick={() => navigate('/faq')}
            className="text-xs font-semibold text-[#74ef9e] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            All FAQs →
          </button>
        </div>

        <div className="divide-y divide-[#17302c] rounded-2xl border border-[#17302c] bg-[#081519]">
          {faqs.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q} className="px-5 py-4">
                <button
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-[#eef5f0] cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#74ef9e] transition-transform shrink-0 ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && <p className="mt-2.5 text-xs leading-relaxed text-[#92ada2]">{item.a}</p>}
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex items-center gap-3 rounded-xl border border-[#2d2917] bg-[#131209]/90 px-4 py-3 text-xs text-[#cbb883]">
          <ShieldAlert className="w-4 h-4 shrink-0 text-[#ffd479]" />
          <span>Educational content only — not financial advice, and no resource guarantees trading profits.</span>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div
          className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between rounded-[24px] border border-[#1d3f38] p-7 sm:p-10"
          style={{
            background:
              'linear-gradient(135deg, rgba(16,49,43,0.92) 0%, rgba(7,21,24,0.96) 100%)',
          }}
        >
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#eef5f0]">
              Start building your trading discipline.
            </h2>
            <p className="mt-1.5 text-sm text-[#9cb8ac]">
              Explore the Naymul Trade digital learning library and PRO analytics workspace.
            </p>
          </div>
          <MagneticButton variant="mint" onClick={() => navigate('/shop')}>
            <span>Browse the Shop</span>
            <ArrowUpRight className="w-4 h-4" />
          </MagneticButton>
        </div>
      </section>
    </div>
  );
}
