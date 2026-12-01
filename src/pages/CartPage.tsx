import React from 'react';
import { ArrowRight, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { MagneticButton } from '../components/Effects';
import { ProductCover } from '../components/ProductCover';

export default function CartPage() {
  const { cartProducts, removeFromCart, navigate, currencyView, setCurrencyView, settings } = useStore();
  const rate = Math.max(1, Number(settings.usd_bdt_rate) || 122);

  const totalBdt = cartProducts.reduce((s, p) => s + p.effective_bdt, 0);
  const totalListBdt = cartProducts.reduce(
    (s, p) => s + (p.currency === 'USD' ? Math.round(p.list_price * rate) : p.list_price),
    0
  );
  const savingsBdt = Math.max(0, totalListBdt - totalBdt);
  const totalUsd = Number((totalBdt / rate).toFixed(2));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="text-xs text-[#7c978d]">
        <button onClick={() => navigate('/')} className="hover:text-[#74ef9e] cursor-pointer">Home</button>
        {' / '}
        <span>Cart</span>
      </div>
      <p className="mt-2 text-xs font-semibold tracking-wider text-[#35d6a1]">YOUR SELECTION</p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#eef5f0]">Shopping Cart</h1>

        <div className="inline-flex rounded-xl border border-[#1d3933] bg-[#081519] p-1 text-xs">
          <button
            onClick={() => setCurrencyView('BDT')}
            className={`rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
              currencyView === 'BDT' ? 'bg-[#ffd479] text-[#150f03]' : 'text-[#9ab4a9]'
            }`}
          >
            Taka (৳)
          </button>
          <button
            onClick={() => setCurrencyView('USD')}
            className={`rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
              currencyView === 'USD' ? 'bg-[#ffd479] text-[#150f03]' : 'text-[#9ab4a9]'
            }`}
          >
            Dollar ($)
          </button>
        </div>
      </div>

      {cartProducts.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[#18332f] bg-[#08161a] p-12 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-[#35d6a1]/70" />
          <h2 className="mt-4 text-lg font-semibold text-[#eef5f0]">Your cart is empty</h2>
          <p className="mt-1.5 text-sm text-[#8ea99e]">
            Explore trading psychology books, Excel journals, or NAYMUL TRADE PRO.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <MagneticButton variant="mint" onClick={() => navigate('/shop')}>
              Browse Digital Shop
            </MagneticButton>
            <MagneticButton variant="gold" onClick={() => navigate('/pro')}>
              Explore PRO App
            </MagneticButton>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-3.5">
            {cartProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#18332f] bg-[#08161a] p-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-16 shrink-0">
                    <ProductCover product={p} aspect="aspect-[4/5]" className="!rounded-xl" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      onClick={() => navigate(p.type === 'pro' ? '/pro' : `/product/${p.id}`)}
                      className="text-sm sm:text-base font-semibold text-[#eef5f0] truncate hover:text-[#74ef9e] cursor-pointer"
                    >
                      {p.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#88a398] truncate">{p.tagline || p.category}</p>
                    <p className="mt-1 text-[11px] text-[#6d877d]">Digital license · Qty 1</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="font-mono-num text-base font-bold text-[#eef5f0]">
                      {currencyView === 'BDT'
                        ? `৳${p.effective_bdt.toLocaleString('en-US')}`
                        : `$${p.effective_usd.toFixed(2)}`}
                    </div>
                    <div className="font-mono-num text-[11px] text-[#7a948a]">
                      {currencyView === 'BDT'
                        ? `≈ $${p.effective_usd.toFixed(2)}`
                        : `≈ ৳${p.effective_bdt.toLocaleString('en-US')}`}
                    </div>
                  </div>
                  <button
                    aria-label={`Remove ${p.name}`}
                    onClick={() => removeFromCart(p.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#22433c] bg-[#0a1b20] text-[#9cb5aa] hover:border-red-400/50 hover:text-red-300 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[#1d3933] bg-[#08161a] p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-base font-semibold text-[#eef5f0]">Total</span>
              <div className="text-right">
                <span className="font-mono-num text-2xl font-bold text-[#74ef9e]">
                  {currencyView === 'BDT'
                    ? `৳${totalBdt.toLocaleString('en-US')}`
                    : `$${totalUsd.toFixed(2)}`}
                </span>
                <span className="ml-2 font-mono-num text-xs text-[#84a095]">
                  {currencyView === 'BDT'
                    ? `≈ $${totalUsd.toFixed(2)}`
                    : `≈ ৳${totalBdt.toLocaleString('en-US')}`}
                </span>
              </div>
            </div>

            {savingsBdt > 0 && (
              <div className="text-xs font-semibold text-[#35d6a1]">
                You save{' '}
                <span className="font-mono-num">
                  {currencyView === 'BDT'
                    ? `৳${savingsBdt.toLocaleString('en-US')}`
                    : `$${(savingsBdt / rate).toFixed(2)}`}
                </span>
              </div>
            )}

            <div className="space-y-3 pt-1">
              <MagneticButton
                variant="gold"
                onClick={() => navigate('/checkout')}
                className="w-full"
              >
                <span>Continue to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
              <button
                onClick={() => navigate('/shop')}
                className="w-full rounded-xl border border-[#22433c] bg-transparent px-4 py-3 text-xs font-semibold text-[#9ef2be] hover:bg-[#0c2024] transition-colors cursor-pointer"
              >
                Keep shopping
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
