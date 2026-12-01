import React, { useState } from 'react';
import { Menu, X, ShoppingBag, KeyRound, Star, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CountdownTimer, MagneticButton } from './Effects';

export function Layout({ children }: { children: React.ReactNode }) {
  const { path, navigate, settings, products, cart, bannerDismissed, dismissBanner, licenseInfo } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const proProduct = products.find((p) => p.id === (settings.main_pro_product || 'pro'));
  const proSale = proProduct?.effective_usd ?? 90;
  const proList = proProduct?.list_price ?? 300;
  const proPct = proProduct?.discount_pct ?? 70;

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Shop', to: '/shop' },
    { label: 'Learning', to: '/learning' },
    { label: 'Journal', to: '/journal' },
    { label: 'Calculators', to: '/calculators' },
    { label: 'Pro Access', to: '/access', isGold: true },
  ];

  const handleNav = (to: string) => {
    setMobileOpen(false);
    navigate(to);
  };

  return (
    <div className="min-h-screen flex flex-col nt-radial-bg text-[#eef5f0]">
      {/* Slim Dismissible Black Friday Banner */}
      {!bannerDismissed && (
        <div className="relative z-40 border-b border-[#25362c] bg-[#081519]/95 px-3 py-1.5 text-xs">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 pr-7">
            <span className="hidden sm:inline font-mono-num tracking-wider text-[#ffd479] font-semibold">
              BLACK FRIDAY
            </span>
            <span className="text-[#c6ded2] truncate">
              NAYMUL TRADE PRO{' '}
              <span className="line-through text-[#738d82]">${proList}</span>{' '}
              <strong className="text-[#ffd479]">${proSale}</strong> · {proPct}% OFF
            </span>
            <CountdownTimer endsAt={settings.offer_ends_at} compact />
            <button
              onClick={() => handleNav('/pro')}
              className="nt-btn-gold inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get PRO <ArrowRight className="w-3 h-3" />
            </button>
            <button
              aria-label="Dismiss offer banner"
              onClick={dismissBanner}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#789288] hover:text-[#eef5f0] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 3-Zone Top Bar Header */}
      <header className="sticky top-0 z-40 border-b border-[#142c29]/80 bg-[#061015]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            onClick={() => handleNav('/')}
            className="text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#35d6a1]"
          >
            <span className="text-[#eef5f0]">NAYMUL</span>{' '}
            <span className="text-[#74ef9e]">TRADE</span>
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden xl:flex items-center gap-6 text-sm font-medium">
            {navLinks.map((item) => {
              const active = path === item.to || (item.to !== '/' && path.startsWith(item.to));
              return (
                <button
                  key={item.to}
                  onClick={() => handleNav(item.to)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    item.isGold
                      ? active
                        ? 'text-[#ffd479] font-semibold'
                        : 'text-[#e6b65a] hover:text-[#ffd479]'
                      : active
                      ? 'text-[#74ef9e]'
                      : 'text-[#b5cbc1] hover:text-[#eef5f0]'
                  }`}
                >
                  {item.isGold && <KeyRound className="w-3.5 h-3.5" />}
                  {item.label}
                </button>
              );
            })}
            <button
              onClick={() => handleNav('/about')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                path === '/about' ? 'text-[#74ef9e]' : 'text-[#b5cbc1] hover:text-[#eef5f0]'
              }`}
            >
              About
            </button>
            <button
              onClick={() => handleNav('/faq')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                path === '/faq' ? 'text-[#74ef9e]' : 'text-[#b5cbc1] hover:text-[#eef5f0]'
              }`}
            >
              FAQ
            </button>
          </nav>

          {/* Zone 3: Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <MagneticButton
              variant="gold"
              onClick={() => handleNav(licenseInfo?.hasPro ? '/pro-app' : '/pro')}
              className="!px-3.5 !py-2 !text-xs sm:!text-sm"
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{licenseInfo?.hasPro ? 'Open PRO' : `Get PRO $${proSale}`}</span>
            </MagneticButton>

            <button
              onClick={() => handleNav('/cart')}
              className="inline-flex items-center gap-2 rounded-xl border border-[#21423b] bg-[#0a191e] px-3 py-2 text-xs sm:text-sm font-medium text-[#d7efe4] hover:border-[#35d6a1]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#74ef9e]" />
              <span className="hidden sm:inline">Cart</span>
              <span className="font-mono-num inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#35d6a1] px-1.5 text-[11px] font-bold text-[#05130d]">
                {cart.length}
              </span>
            </button>

            <button
              aria-label="Toggle menu"
              onClick={() => setMobileOpen((v) => !v)}
              className="xl:hidden inline-flex items-center justify-center rounded-xl border border-[#1d3934] bg-[#0a181c] p-2 text-[#cbe2d7] hover:border-[#35d6a1]/50 cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileOpen && (
          <div className="xl:hidden border-t border-[#142c29] bg-[#071318] px-4 py-4 space-y-1.5">
            {[
              ...navLinks,
              { label: 'About', to: '/about' },
              { label: 'FAQ', to: '/faq' },
              { label: 'Order Status', to: '/order' },
              { label: 'Contact', to: '/contact' },
              { label: 'Admin Panel', to: '/admin' },
            ].map((item) => (
              <button
                key={item.to}
                onClick={() => handleNav(item.to)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  path === item.to
                    ? 'bg-[#112925] text-[#74ef9e]'
                    : 'text-[#c3d9cf] hover:bg-[#0d1f23]'
                }`}
              >
                <span>{item.label}</span>
                <ArrowRight className="w-4 h-4 opacity-50" />
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="mt-20 border-t border-[#142a26] bg-[#050d11]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <div className="text-base font-bold tracking-tight">
                <span className="text-[#eef5f0]">NAYMUL</span>{' '}
                <span className="text-[#74ef9e]">TRADE</span>
              </div>
              <p className="text-xs leading-relaxed text-[#88a398]">
                Learn trading psychology, build discipline and improve your review process. Educational resources for responsible traders.
              </p>
              <p className="text-xs text-[#6e877d]">
                Educational content only — not financial advice. No profit guarantee.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <h3 className="font-semibold text-[#eef5f0]">Explore</h3>
              <div className="flex flex-col gap-2 text-[#8da89d]">
                <button onClick={() => handleNav('/pro')} className="text-left hover:text-[#74ef9e] cursor-pointer">NAYMUL TRADE PRO</button>
                <button onClick={() => handleNav('/shop')} className="text-left hover:text-[#74ef9e] cursor-pointer">Digital Shop</button>
                <button onClick={() => handleNav('/learning')} className="text-left hover:text-[#74ef9e] cursor-pointer">Learning Approach</button>
                <button onClick={() => handleNav('/journal')} className="text-left hover:text-[#74ef9e] cursor-pointer">Free 31-Day Journal</button>
                <button onClick={() => handleNav('/calculators')} className="text-left hover:text-[#74ef9e] cursor-pointer">Trading Calculators</button>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <h3 className="font-semibold text-[#eef5f0]">Support</h3>
              <div className="flex flex-col gap-2 text-[#8da89d]">
                <button onClick={() => handleNav('/access')} className="text-left hover:text-[#ffd479] cursor-pointer">Pro Access &amp; Downloads</button>
                <button onClick={() => handleNav('/order')} className="text-left hover:text-[#74ef9e] cursor-pointer">Check Order Status</button>
                <button onClick={() => handleNav('/contact')} className="text-left hover:text-[#74ef9e] cursor-pointer">Contact</button>
                <button onClick={() => handleNav('/faq')} className="text-left hover:text-[#74ef9e] cursor-pointer">FAQs</button>
                <button onClick={() => handleNav('/admin')} className="text-left hover:text-[#74ef9e] cursor-pointer">Owner Admin</button>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <h3 className="font-semibold text-[#eef5f0]">Policies</h3>
              <div className="flex flex-col gap-2 text-[#8da89d]">
                <button onClick={() => handleNav('/privacy')} className="text-left hover:text-[#74ef9e] cursor-pointer">Privacy Policy</button>
                <button onClick={() => handleNav('/terms')} className="text-left hover:text-[#74ef9e] cursor-pointer">Terms &amp; Conditions</button>
                <button onClick={() => handleNav('/refund')} className="text-left hover:text-[#74ef9e] cursor-pointer">Refund Policy</button>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#112320] pt-6 text-[11px] text-[#6a8379]">
            <span>© {new Date().getFullYear()} {settings.store_name}. All rights reserved.</span>
            <span>Built for learning. Trade responsibly.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
