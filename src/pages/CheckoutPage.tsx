import React, { useState } from 'react';
import { ArrowRight, Copy, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { MagneticButton } from '../components/Effects';
import { ProductCover } from '../components/ProductCover';

const BDT_METHODS = ['bKash', 'Nagad', 'Rocket', 'Bank transfer'];
const USD_METHODS = ['Binance Pay', 'USDT (TRC20)', 'PayPal'];

export default function CheckoutPage() {
  const {
    cartProducts,
    currencyView,
    setCurrencyView,
    settings,
    navigate,
    clearCart,
    toast,
  } = useStore();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [method, setMethod] = useState(currencyView === 'USD' ? 'Binance Pay' : 'bKash');
  const [trx, setTrx] = useState('');
  const [sender, setSender] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const rate = Math.max(1, Number(settings.usd_bdt_rate) || 122);
  const totalBdt = cartProducts.reduce((s, p) => s + p.effective_bdt, 0);
  const totalUsd = Number((totalBdt / rate).toFixed(2));

  const switchCurrency = (cur: 'BDT' | 'USD') => {
    setCurrencyView(cur);
    setMethod(cur === 'USD' ? 'Binance Pay' : 'bKash');
  };

  const getPaymentTarget = (): { label: string; value: string } => {
    switch (method) {
      case 'bKash':
        return { label: 'bKash number', value: settings.bkash_number };
      case 'Nagad':
        return { label: 'Nagad number', value: settings.nagad_number };
      case 'Rocket':
        return { label: 'Rocket number', value: settings.rocket_number };
      case 'Bank transfer':
        return { label: 'Bank details', value: settings.bank_details };
      case 'Binance Pay':
        return { label: 'Binance Pay ID', value: settings.binance_pay_id };
      case 'USDT (TRC20)':
        return { label: 'USDT (TRC20) wallet', value: settings.usdt_trc20_wallet };
      case 'PayPal':
        return { label: 'PayPal email', value: settings.paypal_email };
      default:
        return { label: method, value: '' };
    }
  };

  const payInfo = getPaymentTarget();
  const methods = currencyView === 'USD' ? USD_METHODS : BDT_METHODS;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartProducts.length === 0) {
      toast('Your cart is empty.', 'red');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          email,
          items: cartProducts.map((p) => p.id),
          currency: currencyView,
          method,
          trx,
          sender,
          acceptedTerms: accepted,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        toast(data.error || 'Could not submit order.', 'red');
      } else {
        clearCart();
        toast(`Order ${data.order.id} submitted!`, 'mint');
        navigate(`/order?id=${encodeURIComponent(data.order.id)}&phone=${encodeURIComponent(phone)}`);
      }
    } catch {
      toast('Network error submitting order.', 'red');
    } finally {
      setSubmitting(false);
    }
  };

  if (cartProducts.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-[#eef5f0]">Checkout</h1>
        <p className="mt-2 text-sm text-[#8da89d]">Your cart is currently empty. Select a digital product or PRO first.</p>
        <div className="mt-6 flex justify-center gap-3">
          <MagneticButton variant="mint" onClick={() => navigate('/shop')}>
            Go to Shop
          </MagneticButton>
          <MagneticButton variant="ghost" onClick={() => navigate('/order')}>
            Track Existing Order
          </MagneticButton>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="text-xs text-[#7c978d]">
        <button onClick={() => navigate('/')} className="hover:text-[#74ef9e] cursor-pointer">Home</button>
        {' / '}
        <span>Checkout</span>
      </div>
      <p className="mt-2 text-xs font-semibold tracking-wider text-[#35d6a1]">ORDER REQUEST</p>
      <h1 className="font-display mt-1 text-3xl sm:text-5xl font-bold text-[#eef5f0]">Checkout</h1>
      <p className="mt-2 text-sm text-[#95b0a5]">
        Send payment to the account below, enter your Transaction ID (TrxID), and receive your license key after verification.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-7 lg:grid-cols-12 items-start">
        {/* Left Summary */}
        <div className="lg:col-span-5 rounded-2xl border border-[#3a331d] bg-[#081519] p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#eef5f0]">Your order</h2>
          <div className="space-y-3">
            {cartProducts.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 shrink-0">
                    <ProductCover product={p} aspect="aspect-[4/5]" className="!rounded-lg" />
                  </div>
                  <span className="text-xs font-medium text-[#d8eee4] truncate">{p.name}</span>
                </div>
                <span className="font-mono-num text-xs font-semibold text-[#eef5f0] shrink-0">
                  {currencyView === 'BDT'
                    ? `৳${p.effective_bdt.toLocaleString('en-US')}`
                    : `$${p.effective_usd.toFixed(2)}`}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-baseline justify-between border-t border-[#1e3730] pt-4">
            <span className="text-sm font-semibold text-[#eef5f0]">Total</span>
            <span className="font-mono-num text-2xl font-bold text-[#ffd479]">
              {currencyView === 'BDT'
                ? `৳${totalBdt.toLocaleString('en-US')}`
                : `$${totalUsd.toFixed(2)}`}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[#7ea194]">
            <ShieldCheck className="w-4 h-4 text-[#74ef9e] shrink-0" />
            <span>Server verifies product pricing and prevents duplicate TrxIDs.</span>
          </div>
        </div>

        {/* Right Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl border border-[#1a3631] bg-[#081519] p-6 space-y-5"
        >
          <div className="inline-flex rounded-xl border border-[#1d3933] bg-[#061015] p-1 text-xs">
            <button
              type="button"
              onClick={() => switchCurrency('BDT')}
              className={`rounded-lg px-4 py-2 font-semibold cursor-pointer ${
                currencyView === 'BDT' ? 'bg-[#ffd479] text-[#150f03]' : 'text-[#9ab4a9]'
              }`}
            >
              Pay in Taka (৳)
            </button>
            <button
              type="button"
              onClick={() => switchCurrency('USD')}
              className={`rounded-lg px-4 py-2 font-semibold cursor-pointer ${
                currencyView === 'USD' ? 'bg-[#ffd479] text-[#150f03]' : 'text-[#9ab4a9]'
              }`}
            >
              Pay in Dollar ($)
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#9fb8ad] mb-1.5">Full name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9fb8ad] mb-1.5">WhatsApp / mobile number *</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 017XXXXXXXX"
                className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#9fb8ad] mb-1.5">Email address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#9fb8ad] mb-2">Payment method *</label>
            <div className="grid grid-cols-2 gap-2.5">
              {methods.map((m) => (
                <label
                  key={m}
                  className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
                    method === m
                      ? 'border-[#35d6a1] bg-[#0d2224] text-[#eef5f0]'
                      : 'border-[#1a3530] bg-[#061015] text-[#9fb8ad]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={method === m}
                    onChange={() => setMethod(m)}
                    className="accent-[#35d6a1]"
                  />
                  <span>{m}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Owner Payment Destination Box */}
          <div className="rounded-xl border border-dashed border-[#5c4f24] bg-[#101209] p-4 space-y-1.5">
            <div className="text-xs text-[#9cb5aa]">
              Send{' '}
              <strong className="font-mono-num text-[#eef5f0]">
                {currencyView === 'BDT'
                  ? `৳${totalBdt.toLocaleString('en-US')}`
                  : `$${totalUsd.toFixed(2)}`}
              </strong>{' '}
              via {method}:
            </div>
            {payInfo.value ? (
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="font-mono-num text-sm sm:text-base font-bold text-[#ffd479] break-all">
                  {payInfo.value}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(payInfo.value);
                    toast('Payment number copied!', 'mint');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#443b1d] px-2.5 py-1 text-[11px] font-semibold text-[#ffd479] shrink-0 cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>
            ) : (
              <div className="text-xs font-semibold text-[#ffd479]">
                Payment number not yet set in Admin Settings — contact WhatsApp +{settings.whatsapp} if needed, or enter your reference once sent.
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#9fb8ad] mb-1.5">Transaction ID (TrxID) *</label>
              <input
                required
                value={trx}
                onChange={(e) => setTrx(e.target.value.toUpperCase())}
                placeholder="e.g. BL98X2K4P1"
                className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9fb8ad] mb-1.5">Sender number / account</label>
              <input
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                placeholder="Number you paid from"
                className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#9cb5aa] cursor-pointer">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5 accent-[#35d6a1]"
            />
            <span>
              I understand these are educational digital materials, not financial advice, with no profit guarantee.{' '}
              <button
                type="button"
                onClick={() => navigate('/refund')}
                className="text-[#ffd479] underline cursor-pointer"
              >
                Refund policy
              </button>
            </span>
          </label>

          <MagneticButton type="submit" disabled={submitting} variant="gold" className="w-full">
            <span>
              {submitting
                ? 'Submitting Order...'
                : `Submit Order — ${
                    currencyView === 'BDT'
                      ? `৳${totalBdt.toLocaleString('en-US')}`
                      : `$${totalUsd.toFixed(2)}`
                  }`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </MagneticButton>
        </form>
      </div>
    </div>
  );
}
