import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { LicenseSessionInfo, Product, PublicSettings, Review } from '../types';

interface ToastItem {
  id: number;
  message: string;
  tone?: 'mint' | 'gold' | 'red';
}

interface StoreContextValue {
  path: string;
  query: URLSearchParams;
  navigate: (to: string) => void;
  settings: PublicSettings;
  products: Product[];
  reviews: Review[];
  reviewStats: { total: number; avgRating: number };
  loading: boolean;
  refreshBootstrap: () => Promise<void>;
  cart: string[];
  cartProducts: Product[];
  addToCart: (productId: string) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  currencyView: 'BDT' | 'USD';
  setCurrencyView: (c: 'BDT' | 'USD') => void;
  licenseToken: string;
  setLicenseToken: (token: string) => void;
  licenseInfo: LicenseSessionInfo | null;
  refreshLicense: (overrideToken?: string) => Promise<LicenseSessionInfo | null>;
  signOutLicense: () => Promise<void>;
  toast: (message: string, tone?: 'mint' | 'gold' | 'red') => void;
  bannerDismissed: boolean;
  dismissBanner: () => void;
}

const DEFAULT_SETTINGS: PublicSettings = {
  store_name: 'NAYMUL TRADE',
  whatsapp: '8801715740004',
  email: 'naymul270@gmail.com',
  site_url: 'https://YOUR-DOMAIN.com',
  usd_bdt_rate: '122',
  offer_ends_at: '',
  main_pro_product: 'pro',
  max_devices: '3',
  max_downloads: '10',
  pro_offline_days: '7',
  show_key_on_order_page: '1',
  bkash_number: '',
  nagad_number: '',
  rocket_number: '',
  bank_details: '',
  binance_pay_id: '',
  usdt_trc20_wallet: '',
  paypal_email: '',
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [fullUrl, setFullUrl] = useState(() => window.location.pathname + window.location.search);
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_SETTINGS);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewStats, setReviewStats] = useState({ total: 0, avgRating: 5 });
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('nt_cart_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [currencyView, setCurrencyView] = useState<'BDT' | 'USD'>('BDT');
  const [licenseToken, setLicenseToken] = useState('');
  const [licenseInfo, setLicenseInfo] = useState<LicenseSessionInfo | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const parsedUrl = new URL(fullUrl, window.location.origin);
  const path = parsedUrl.pathname || '/';
  const query = parsedUrl.searchParams;

  const toast = useCallback((message: string, tone: 'mint' | 'gold' | 'red' = 'mint') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const navigate = useCallback((to: string) => {
    const target = to.startsWith('/') ? to : `/${to}`;
    window.history.pushState({}, '', target);
    setFullUrl(target);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onPop = () => setFullUrl(window.location.pathname + window.location.search);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('nt_cart_v1', JSON.stringify(cart));
    } catch {
      // ignore storage quota
    }
  }, [cart]);

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      const data = await res.json();
      if (data.ok) {
        setSettings(data.settings);
        setProducts(data.products || []);
        setReviews(data.reviews || []);
        if (data.reviewStats) setReviewStats(data.reviewStats);
      }
    } catch {
      // keep existing state
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshLicense = useCallback(
    async (overrideToken?: string): Promise<LicenseSessionInfo | null> => {
      const tok = overrideToken !== undefined ? overrideToken : licenseToken;
      try {
        const res = await fetch('/api/license/me', {
          headers: tok ? { 'X-License-Token': tok } : {},
          credentials: 'include',
        });
        if (!res.ok) {
          setLicenseInfo(null);
          return null;
        }
        const data = await res.json();
        if (data.ok && data.authenticated) {
          setLicenseInfo(data);
          return data;
        }
        setLicenseInfo(null);
        return null;
      } catch {
        return null;
      }
    },
    [licenseToken]
  );

  useEffect(() => {
    void refreshBootstrap();
    void refreshLicense();
  }, [refreshBootstrap, refreshLicense]);

  const signOutLicense = useCallback(async () => {
    try {
      await fetch('/api/license/signout', {
        method: 'POST',
        headers: licenseToken ? { 'X-License-Token': licenseToken } : {},
        credentials: 'include',
      });
    } catch {
      // ignore
    }
    setLicenseToken('');
    setLicenseInfo(null);
    toast('Signed out from license session.', 'gold');
  }, [licenseToken, toast]);

  const addToCart = useCallback(
    (productId: string) => {
      setCart((prev) => {
        if (prev.includes(productId)) {
          toast('Already in your cart.', 'gold');
          return prev;
        }
        toast('Added to cart!', 'mint');
        return [...prev, productId];
      });
    },
    [toast]
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((id) => id !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartProducts = products.filter((p) => cart.includes(p.id));

  // Dynamic SEO Metadata & Canonical updates per route
  useEffect(() => {
    const seoMap: Record<string, { title: string; desc: string; noindex?: boolean }> = {
      '/': {
        title: `${settings.store_name} — Trading Psychology, Journals & PRO Analytics`,
        desc: 'Practical trading-psychology books, Excel journals, risk calculators, and NAYMUL TRADE PRO analytics workspace.',
      },
      '/shop': {
        title: `Digital Knowledge Library — ${settings.store_name}`,
        desc: 'Browse trading psychology books, Excel journals, strategy guides, and bundles with instant license unlock.',
      },
      '/pro': {
        title: `NAYMUL TRADE PRO — Trading Journal & Analytics App`,
        desc: 'Complete trading journal, P/L calendar, equity reports, notebook, and calculators. Offline-capable PWA.',
      },
      '/pro-app': {
        title: `PRO Workspace — ${settings.store_name}`,
        desc: 'NAYMUL TRADE PRO gated trading workspace.',
        noindex: true,
      },
      '/access': {
        title: `Pro Access & My Library — ${settings.store_name}`,
        desc: 'Enter your license key to unlock NAYMUL TRADE PRO and download your purchased digital resources.',
        noindex: true,
      },
      '/order': {
        title: `Order Status — ${settings.store_name}`,
        desc: 'Check your order approval status and retrieve your license key.',
        noindex: true,
      },
      '/cart': {
        title: `Shopping Cart — ${settings.store_name}`,
        desc: 'Review your selected digital trading resources.',
        noindex: true,
      },
      '/checkout': {
        title: `Checkout — ${settings.store_name}`,
        desc: 'Complete your order using bKash, Nagad, Rocket, Bank, Binance Pay, USDT, or PayPal.',
        noindex: true,
      },
      '/journal': {
        title: `Free 31-Day Trading Journal — ${settings.store_name}`,
        desc: 'Track trades, emotions, daily goals, and 31-day progress directly in your browser.',
      },
      '/calculators': {
        title: `Trading Calculators Toolkit — ${settings.store_name}`,
        desc: 'Position size, risk/reward, profit/loss, compounding, pip & lot size, and drawdown recovery calculators.',
      },
      '/learning': {
        title: `Learning Approach — ${settings.store_name}`,
        desc: 'Learn, practice, and review your trading decisions systematically.',
      },
      '/about': {
        title: `About — ${settings.store_name}`,
        desc: 'Why Naymul Trade exists: psychology-first trading education built on discipline.',
      },
      '/faq': {
        title: `Frequently Asked Questions — ${settings.store_name}`,
        desc: 'Answers about digital delivery, license keys, payment methods, and refunds.',
      },
      '/contact': {
        title: `Contact Support — ${settings.store_name}`,
        desc: 'Reach Naymul Trade support via WhatsApp or email.',
      },
      '/admin': {
        title: `Admin Dashboard — ${settings.store_name}`,
        desc: 'Store administration.',
        noindex: true,
      },
    };

    const match = seoMap[path] || {
      title: `${settings.store_name} — Trading Education & PRO Workspace`,
      desc: 'Educational trading psychology resources and analytics tools.',
    };
    document.title = match.title;

    const setMeta = (selector: string, attr: string, val: string) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement('meta');
        if (selector.includes('property=')) {
          el.setAttribute('property', selector.match(/property="([^"]+)"/)?.[1] || '');
        } else {
          el.setAttribute('name', selector.match(/name="([^"]+)"/)?.[1] || '');
        }
        document.head.appendChild(el);
      }
      el.setAttribute(attr, val);
    };

    setMeta('meta[name="description"]', 'content', match.desc);
    setMeta('meta[property="og:title"]', 'content', match.title);
    setMeta('meta[property="og:description"]', 'content', match.desc);

    let robotsEl = document.querySelector('meta[name="robots"]');
    if (match.noindex) {
      if (!robotsEl) {
        robotsEl = document.createElement('meta');
        robotsEl.setAttribute('name', 'robots');
        document.head.appendChild(robotsEl);
      }
      robotsEl.setAttribute('content', 'noindex, nofollow');
    } else if (robotsEl) {
      robotsEl.setAttribute('content', 'index, follow');
    }

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    const base = (settings.site_url || 'https://YOUR-DOMAIN.com').replace(/\/+$/, '');
    canonical.href = `${base}${path}`;
  }, [path, settings.store_name, settings.site_url]);

  return (
    <StoreContext.Provider
      value={{
        path,
        query,
        navigate,
        settings,
        products,
        reviews,
        reviewStats,
        loading,
        refreshBootstrap,
        cart,
        cartProducts,
        addToCart,
        removeFromCart,
        clearCart,
        currencyView,
        setCurrencyView,
        licenseToken,
        setLicenseToken,
        licenseInfo,
        refreshLicense,
        signOutLicense,
        toast,
        bannerDismissed,
        dismissBanner: () => setBannerDismissed(true),
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2 pointer-events-none max-w-xs w-full px-3 sm:px-0">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-md transition-all ${
              t.tone === 'red'
                ? 'bg-[#210b0e]/95 border-red-500/40 text-red-200'
                : t.tone === 'gold'
                ? 'bg-[#1b1507]/95 border-[#e6b65a]/40 text-[#ffd479]'
                : 'bg-[#081b18]/95 border-[#35d6a1]/40 text-[#b9ff79]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
