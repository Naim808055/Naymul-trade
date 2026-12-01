import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookMarked,
  Calculator,
  CalendarDays,
  Check,
  ChevronDown,
  Copy,
  FileUp,
  Layers,
  Lock,
  MoonStar,
  NotebookPen,
  TrendingUp,
  WifiOff,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CountdownTimer, MagneticButton, Reveal, SpotlightCard } from '../components/Effects';
import { ReviewsSection } from '../components/ReviewsSection';

export default function ProSalesPage() {
  const { products, settings, navigate, toast } = useStore();
  const pro = products.find((p) => p.id === (settings.main_pro_product || 'pro'));
  const rate = Math.max(1, Number(settings.usd_bdt_rate) || 122);
  const saleUsd = pro?.effective_usd ?? 90;
  const listUsd = pro?.list_price ?? 300;
  const saleBdt = pro?.effective_bdt ?? Math.round(saleUsd * rate);
  const saveUsd = Math.max(0, listUsd - saleUsd);

  const [currency, setCurrency] = useState<'BDT' | 'USD'>('BDT');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [method, setMethod] = useState('bKash');
  const [trx, setTrx] = useState('');
  const [sender, setSender] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const switchCurrency = (c: 'BDT' | 'USD') => {
    setCurrency(c);
    setMethod(c === 'USD' ? 'Binance Pay' : 'bKash');
  };

  const payNumberMap: Record<string, string> = {
    bKash: settings.bkash_number,
    Nagad: settings.nagad_number,
    Rocket: settings.rocket_number,
    'Bank transfer': settings.bank_details,
    'Binance Pay': settings.binance_pay_id,
    'USDT (TRC20)': settings.usdt_trc20_wallet,
    PayPal: settings.paypal_email,
  };
  const targetPay = payNumberMap[method] || '';

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          email,
          items: [pro?.id || 'pro'],
          currency,
          method,
          trx,
          sender,
          acceptedTerms: accepted,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        toast(data.error || 'Could not place order.', 'red');
      } else {
        toast(`Order ${data.order.id} placed!`, 'mint');
        navigate(`/order?id=${encodeURIComponent(data.order.id)}&phone=${encodeURIComponent(phone)}`);
      }
    } catch {
      toast('Network error submitting PRO order.', 'red');
    } finally {
      setSubmitting(false);
    }
  };

  const features = [
    { icon: BarChart3, title: 'Smart Dashboard', desc: 'Net P/L, win rate, profit factor, hourly performance and your recent trades at a glance.' },
    { icon: CalendarDays, title: 'Trading Calendar', desc: "See every day's result in a monthly calendar and spot your best and worst days instantly." },
    { icon: TrendingUp, title: 'Reports & Analytics', desc: 'Win/loss, average win vs loss, drawdown and equity curve to understand your real edge.' },
    { icon: BookMarked, title: 'Trade Journal', desc: 'Log pair, direction, entry, exit, risk, strategy, emotion and attach chart screenshots.' },
    { icon: NotebookPen, title: 'Notebook', desc: 'Keep your trading plan, rules and lessons together with your trades.' },
    { icon: Calculator, title: 'Risk Calculator', desc: 'Position size, risk %, stop distance and reward-to-risk before every entry.' },
    { icon: TrendingUp, title: 'Compound Calculator', desc: 'Project hypothetical growth over days, weeks, months or a year.' },
    { icon: FileUp, title: 'Import & Backup', desc: 'Import trades from CSV and export a full JSON backup anytime.' },
    { icon: MoonStar, title: 'Light & Dark Theme', desc: 'Clean interface that switches effortlessly between day and night.' },
    { icon: Layers, title: 'Multiple Journals', desc: 'Separate journals for each account, strategy or prop challenge.' },
    { icon: WifiOff, title: 'Works Offline', desc: 'Installs like a real app on Android & desktop and works offline.' },
    { icon: Lock, title: 'Private by Design', desc: 'Licensed to you personally with zero recurring monthly fee.' },
  ];

  const comparison = [
    ['Trade journal with screenshots', true, true],
    ['Risk & P/L calculators', true, true],
    ['Full dashboard & equity analytics', false, true],
    ['Monthly P/L trading calendar', false, true],
    ['Reports (profit factor, win rate, hourly)', false, true],
    ['Multiple journals & trading notebook', false, true],
    ['CSV import & full JSON backup', false, true],
    ['Installable PWA app, works offline', false, true],
  ] as const;

  const faqs = [
    { q: 'How do I get the app after paying?', a: 'After we verify your payment TrxID, your order is approved with a unique NTP license key. Enter it in Pro Access to launch NAYMUL TRADE PRO immediately.' },
    { q: 'Can I use it on my phone and computer?', a: `Yes. Each license key supports up to ${settings.max_devices || 3} devices and installs as a PWA on Android, iOS, Windows, and macOS.` },
    { q: 'Is this a one-time payment?', a: 'Yes! One-time lifetime license payment with no monthly subscription fees.' },
    { q: 'Does the app give trading signals or guarantee profit?', a: 'No. NAYMUL TRADE PRO is an analytics and journaling system built for discipline and self-review. It never sends signals or guarantees profits.' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-16">
      {/* PRO HERO */}
      <div
        className="rounded-[26px] border border-[#3c341c] p-6 sm:p-10"
        style={{
          background:
            'radial-gradient(circle at 80% 35%, rgba(230,182,90,0.16), transparent 55%), linear-gradient(150deg, #0b1b1d 0%, #061015 100%)',
        }}
      >
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold tracking-wider text-[#ffd479]">
              BLACK FRIDAY SALE · {pro?.discount_pct ?? 70}% OFF
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight text-[#eef5f0]">
              NAYMUL TRADE <span className="text-[#ffd479]">PRO</span>
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#a6beb3]">
              Your complete trading journal, analytics dashboard and risk calculators in one professional app. Trade smarter. Track better. Improve consistently.
            </p>

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-mono-num text-5xl font-bold text-[#eef5f0]">${saleUsd}</span>
              <span className="font-mono-num text-xl text-[#758f85] line-through">${listUsd}</span>
              <span className="rounded-lg bg-red-500/25 border border-red-400/35 px-3 py-1 text-xs font-bold text-red-200">
                SAVE ${saveUsd}
              </span>
            </div>
            <p className="font-mono-num text-xs font-semibold text-[#ffd479]">
              ≈ ৳{saleBdt.toLocaleString('en-US')} via bKash / Nagad / Rocket · one-time payment
            </p>

            <CountdownTimer endsAt={settings.offer_ends_at} />

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <MagneticButton
                variant="gold"
                onClick={() => {
                  switchCurrency('USD');
                  document.getElementById('pro-checkout')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Buy with Dollar ($)
              </MagneticButton>
              <MagneticButton
                variant="ghost"
                onClick={() => {
                  switchCurrency('BDT');
                  document.getElementById('pro-checkout')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Buy with Taka (৳)
              </MagneticButton>
            </div>

            <div className="pt-1">
              <button
                onClick={() => navigate('/access')}
                className="text-xs font-semibold text-[#ffd479] hover:underline cursor-pointer"
              >
                Already bought? Enter your license key →
              </button>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#89d9ab]">
              <span>✓ Lifetime license</span>
              <span>✓ Works offline</span>
              <span>✓ Android &amp; desktop</span>
              <span>✓ No monthly fee</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#2a4a42] bg-[#061015] shadow-2xl">
              <img
                src="/src/assets/images/pro_dashboard_preview_1796142402937.jpg"
                alt="NAYMUL TRADE PRO Dashboard"
                referrerPolicy="no-referrer"
                className="w-full aspect-video object-cover"
              />
              <div className="flex items-center justify-between border-t border-[#18332f] bg-[#08161a] px-4 py-2.5 text-xs">
                <span className="font-mono-num font-semibold text-[#74ef9e]">Net P/L · Equity Curve</span>
                <span className="text-[#d6ede2]">Dark &amp; Light themes</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 12 FEATURES */}
      <Reveal>
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">EVERYTHING IN ONE APP</p>
          <h2 className="font-display mt-1.5 text-3xl font-bold text-[#eef5f0]">Built for serious traders.</h2>
          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <SpotlightCard key={f.title} className="p-5">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#3a331d] bg-[#161409] text-[#ffd479]">
                  <f.icon className="w-4 h-4" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-[#eef5f0]">{f.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#90aba0]">{f.desc}</p>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </Reveal>

      {/* COMPARISON TABLE */}
      <Reveal>
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">FREE VS PRO</p>
          <h2 className="font-display mt-1.5 text-3xl font-bold text-[#eef5f0]">Why upgrade?</h2>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-[#1a3631] bg-[#081519]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#17302c] text-[#8da89d]">
                  <th className="px-5 py-3.5 font-semibold">Feature</th>
                  <th className="px-5 py-3.5 text-center font-semibold">Website tools</th>
                  <th className="px-5 py-3.5 text-center font-semibold text-[#ffd479]">PRO App</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#132925]">
                {comparison.map(([label, free, proHas]) => (
                  <tr key={label} className="hover:bg-[#0b1c21]">
                    <td className="px-5 py-3 text-[#d8eee4]">{label}</td>
                    <td className="px-5 py-3 text-center text-[#74ef9e]">{free ? '✓' : '—'}</td>
                    <td className="px-5 py-3 text-center font-bold text-[#74ef9e]">{proHas ? '✓' : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Reveal>

      {/* PRO DIRECT CHECKOUT */}
      <section id="pro-checkout" className="scroll-mt-24">
        <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">CHECKOUT</p>
        <h2 className="font-display mt-1.5 text-3xl font-bold text-[#eef5f0]">Get NAYMUL TRADE PRO.</h2>

        <div className="mt-6 grid grid-cols-1 gap-7 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 rounded-2xl border border-[#3d351d] bg-[#081519] p-6 space-y-4">
            <p className="text-xs font-semibold tracking-wider text-[#ffd479]">BLACK FRIDAY {pro?.discount_pct ?? 70}% OFF</p>
            <h3 className="text-xl font-bold text-[#eef5f0]">NAYMUL TRADE PRO</h3>
            <p className="text-xs text-[#8da89d]">Lifetime license · Up to {settings.max_devices || 3} devices</p>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono-num text-4xl font-bold text-[#eef5f0]">${saleUsd}</span>
              <span className="font-mono-num text-base text-[#758f85] line-through">${listUsd}</span>
            </div>
            <div className="font-mono-num text-xs font-semibold text-[#ffd479]">
              ≈ ৳{saleBdt.toLocaleString('en-US')}
            </div>
            <CountdownTimer endsAt={settings.offer_ends_at} />
            <ul className="space-y-2 border-t border-[#18312d] pt-4 text-xs text-[#b7cfc4]">
              {[
                'Dashboard, calendar & reports',
                'Trade journal + notebook',
                'Risk, P/L & compound calculators',
                'Installable PWA, works offline',
                'CSV import & JSON backup',
              ].map((b) => (
                <li key={b} className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[#74ef9e]" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <form
            onSubmit={handleOrder}
            className="lg:col-span-7 rounded-2xl border border-[#1a3631] bg-[#081519] p-6 space-y-4"
          >
            <div className="inline-flex rounded-xl border border-[#1d3933] bg-[#061015] p-1 text-xs">
              <button
                type="button"
                onClick={() => switchCurrency('BDT')}
                className={`rounded-lg px-4 py-2 font-semibold cursor-pointer ${
                  currency === 'BDT' ? 'bg-[#ffd479] text-[#150f03]' : 'text-[#9ab4a9]'
                }`}
              >
                Pay in Taka (৳)
              </button>
              <button
                type="button"
                onClick={() => switchCurrency('USD')}
                className={`rounded-lg px-4 py-2 font-semibold cursor-pointer ${
                  currency === 'USD' ? 'bg-[#ffd479] text-[#150f03]' : 'text-[#9ab4a9]'
                }`}
              >
                Pay in Dollar ($)
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name *"
                className="rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              />
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="WhatsApp / mobile *"
                className="rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-2.5">
              {(currency === 'USD'
                ? ['Binance Pay', 'USDT (TRC20)', 'PayPal']
                : ['bKash', 'Nagad', 'Rocket', 'Bank transfer']
              ).map((m) => (
                <label
                  key={m}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer ${
                    method === m
                      ? 'border-[#35d6a1] bg-[#0d2224] text-[#eef5f0]'
                      : 'border-[#1a3530] bg-[#061015] text-[#9fb8ad]'
                  }`}
                >
                  <input
                    type="radio"
                    name="pro_method"
                    checked={method === m}
                    onChange={() => setMethod(m)}
                    className="accent-[#35d6a1]"
                  />
                  <span>{m}</span>
                </label>
              ))}
            </div>

            <div className="rounded-xl border border-dashed border-[#5c4f24] bg-[#101209] p-3.5 text-xs">
              <div className="text-[#9cb5aa]">
                Send exactly{' '}
                <strong className="font-mono-num text-[#eef5f0]">
                  {currency === 'BDT' ? `৳${saleBdt.toLocaleString('en-US')}` : `$${saleUsd}`}
                </strong>{' '}
                to ({method}):
              </div>
              {targetPay ? (
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="font-mono-num font-bold text-[#ffd479]">{targetPay}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(targetPay);
                      toast('Copied!', 'mint');
                    }}
                    className="inline-flex items-center gap-1 text-[#ffd479] cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
              ) : (
                <div className="mt-1 text-[#ffd479] font-semibold">
                  Owner payment number not configured yet — check with WhatsApp +{settings.whatsapp}.
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                required
                value={trx}
                onChange={(e) => setTrx(e.target.value.toUpperCase())}
                placeholder="Transaction ID (TrxID) *"
                className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              />
              <input
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                placeholder="Sender number / account"
                className="rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#9cb5aa] cursor-pointer">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-0.5 accent-[#35d6a1]"
              />
              <span>
                I understand NAYMUL TRADE PRO is an educational journaling tool, not financial advice, and my license is for personal use.
              </span>
            </label>

            <MagneticButton type="submit" disabled={submitting} variant="gold" className="w-full">
              <span>
                {submitting
                  ? 'Submitting...'
                  : `Order PRO — ${currency === 'BDT' ? `৳${saleBdt.toLocaleString('en-US')}` : `$${saleUsd}`}`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>
          </form>
        </div>
      </section>

      {/* PRO REVIEWS */}
      <ReviewsSection
        productId={pro?.id || 'pro'}
        title="PRO Customer Reviews"
        subtitle="Verified traders running their daily workflow inside NAYMUL TRADE PRO."
      />

      {/* FAQ */}
      <div className="max-w-4xl">
        <h2 className="font-display text-2xl font-bold text-[#eef5f0]">Before you buy.</h2>
        <div className="mt-4 divide-y divide-[#17302c] rounded-2xl border border-[#17302c] bg-[#081519]">
          {faqs.map((f, i) => (
            <div key={f.q} className="px-5 py-4">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="flex w-full items-center justify-between text-left text-sm font-semibold text-[#eef5f0] cursor-pointer"
              >
                <span>{f.q}</span>
                <ChevronDown className={`w-4 h-4 text-[#74ef9e] transition-transform ${openFaq === i ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === i && <p className="mt-2 text-xs text-[#90aba0]">{f.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
