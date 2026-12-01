import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, PackageCheck, ShieldAlert, ZoomIn, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product, Review } from '../types';
import { CountdownTimer, MagneticButton } from '../components/Effects';
import { ProductCover } from '../components/ProductCover';
import { ProductCard } from '../components/ProductCard';
import { ReviewsSection } from '../components/ReviewsSection';

export default function ProductDetailPage({ productId }: { productId: string }) {
  const { products, settings, navigate, addToCart } = useStore();
  const [detail, setDetail] = useState<Product | null>(null);
  const [included, setIncluded] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeImg, setActiveImg] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/products/${encodeURIComponent(productId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (d.ok) {
          setDetail(d.product);
          setIncluded(d.includedProducts || []);
          setReviews(d.reviews || []);
          setActiveImg(0);
        } else {
          const fallback = products.find((p) => p.id === productId) || null;
          setDetail(fallback);
        }
      })
      .catch(() => {
        const fallback = products.find((p) => p.id === productId) || null;
        setDetail(fallback);
      });
    return () => {
      active = false;
    };
  }, [productId, products]);

  // JSON-LD Product schema
  useEffect(() => {
    if (!detail) return;
    document.title = `${detail.name} — ${settings.store_name}`;
    const scriptId = 'nt-product-jsonld';
    let el = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!el) {
      el = document.createElement('script');
      el.id = scriptId;
      el.type = 'application/ld+json';
      document.head.appendChild(el);
    }
    el.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: detail.name,
      description: detail.short_text,
      category: detail.category,
      offers: {
        '@type': 'Offer',
        priceCurrency: detail.currency,
        price: detail.effective_price,
        availability: 'https://schema.org/InStock',
      },
    });
    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, [detail, settings.store_name]);

  if (!detail) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-sm text-[#8da89d]">Loading product details...</p>
      </div>
    );
  }

  const gallery = Array.from(
    new Set([detail.cover_image, ...(detail.preview_images || [])].filter(Boolean))
  );
  const currentImg = gallery[activeImg] || '';
  const related = products.filter((p) => p.id !== detail.id && p.type !== 'pro').slice(0, 3);

  const primaryPrice =
    detail.currency === 'USD'
      ? `$${detail.effective_price}`
      : `৳${detail.effective_bdt.toLocaleString('en-US')}`;
  const listPrice =
    detail.currency === 'USD'
      ? `$${detail.list_price}`
      : `৳${detail.list_price.toLocaleString('en-US')}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="text-xs text-[#7c978d]">
        <button onClick={() => navigate('/')} className="hover:text-[#74ef9e] cursor-pointer">Home</button>
        {' / '}
        <button onClick={() => navigate('/shop')} className="hover:text-[#74ef9e] cursor-pointer">Shop</button>
        {' / '}
        <span className="text-[#c5dcd1]">{detail.name}</span>
      </div>

      {/* Main Split */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative rounded-2xl border border-[#193530] bg-[#081519] p-3">
            {currentImg ? (
              <div className="relative overflow-hidden rounded-xl">
                <img
                  src={currentImg}
                  alt={detail.name}
                  referrerPolicy="no-referrer"
                  onClick={() => setZoomed(true)}
                  className="w-full aspect-[4/5] object-cover cursor-zoom-in rounded-xl"
                />
                <button
                  onClick={() => setZoomed(true)}
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-[#061015]/85 border border-[#24483f] px-3 py-1.5 text-xs text-[#d6ede2] cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" /> Click to zoom
                </button>
              </div>
            ) : (
              <ProductCover product={detail} aspect="aspect-[4/5]" />
            )}
          </div>

          {gallery.length > 1 && (
            <div className="flex flex-wrap gap-2.5">
              {gallery.map((src, idx) => (
                <button
                  key={src + idx}
                  onClick={() => setActiveImg(idx)}
                  className={`h-16 w-16 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                    activeImg === idx ? 'border-[#74ef9e]' : 'border-[#1a3430] opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={src} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Purchase Module */}
        <div className="lg:col-span-6 space-y-5 lg:sticky lg:top-24">
          <div className="text-xs font-semibold tracking-wider text-[#ffd479]">
            {detail.badge ? `${detail.badge} · ` : ''}
            <span className="text-[#35d6a1]">{detail.tagline || detail.category}</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#eef5f0] leading-tight">
            {detail.name}
          </h1>

          <p className="text-sm leading-relaxed text-[#9cb5aa]">{detail.short_text}</p>

          {detail.chips.length > 0 && (
            <div className="text-xs font-medium text-[#86a397]">
              {detail.chips.join(' · ')}
            </div>
          )}

          <div className="flex flex-wrap items-baseline gap-3 pt-1">
            <span className="font-mono-num text-4xl font-bold text-[#eef5f0]">{primaryPrice}</span>
            {detail.list_price > detail.effective_price && (
              <span className="font-mono-num text-lg text-[#758f85] line-through">{listPrice}</span>
            )}
            {detail.discount_pct > 0 && (
              <span className="rounded-lg bg-red-500/20 border border-red-400/30 px-2.5 py-0.5 text-xs font-bold text-red-200">
                -{detail.discount_pct}%
              </span>
            )}
          </div>
          <div className="font-mono-num text-sm font-medium text-[#ffd479]">
            {detail.currency === 'USD'
              ? `≈ ৳${detail.effective_bdt.toLocaleString('en-US')}`
              : `≈ $${detail.effective_usd.toFixed(2)}`}
          </div>

          {detail.discount_pct > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3c341c] bg-[#141208] px-4 py-2.5 text-xs">
              <span className="font-semibold text-[#ffd479]">BLACK FRIDAY ends in</span>
              <CountdownTimer endsAt={settings.offer_ends_at} compact />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <MagneticButton
              variant="gold"
              onClick={() => {
                addToCart(detail.id);
                navigate('/checkout');
              }}
              className="flex-1 min-w-[160px]"
            >
              <span>Buy Now</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>
            <MagneticButton
              variant="ghost"
              onClick={() => addToCart(detail.id)}
              className="flex-1 min-w-[140px]"
            >
              <span>Add to cart</span>
            </MagneticButton>
          </div>

          <ul className="space-y-2 border-t border-[#162d2a] pt-4 text-xs text-[#b5cdc2]">
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#74ef9e] shrink-0" />
              <span>Instant license unlock on Pro Access after payment verification</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#74ef9e] shrink-0" />
              <span>Pay with bKash, Nagad, Rocket, Bank — or in dollars (Binance, USDT, PayPal)</span>
            </li>
            {detail.format && (
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#74ef9e] shrink-0" />
                <span>Format: {detail.format}</span>
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* Description & What You Get */}
      <div className="mt-14 max-w-4xl space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#eef5f0]">About this product</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#a0b9ae]">{detail.long_description}</p>
        </div>

        {detail.bullets.length > 0 && (
          <div>
            <h3 className="text-base font-bold text-[#eef5f0]">What you get</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[#c2dad0]">
              {detail.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#74ef9e] mt-0.5 shrink-0" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {included.length > 0 && (
          <div className="rounded-2xl border border-[#1a3732] bg-[#08161a] p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#ffd479]">
              <PackageCheck className="w-4 h-4" />
              <span>Included in this bundle ({included.length} resources)</span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {included.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => navigate(`/product/${sub.id}`)}
                  className="flex items-center justify-between rounded-xl border border-[#16302b] bg-[#061015] px-3.5 py-2.5 text-left text-xs text-[#d6ede2] hover:border-[#35d6a1]/50 cursor-pointer"
                >
                  <span className="truncate font-medium">{sub.name}</span>
                  <span className="font-mono-num text-[#74ef9e] ml-2 shrink-0">Included</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 rounded-xl border border-[#2c2817] bg-[#131209] px-4 py-3 text-xs text-[#cbb883]">
          <ShieldAlert className="w-4 h-4 shrink-0 text-[#ffd479]" />
          <span>Educational resource — not financial advice or a profit guarantee. Trading involves risk.</span>
        </div>
      </div>

      {/* Product Reviews */}
      <div className="mt-10">
        <ReviewsSection
          productId={detail.id}
          title={`Reviews for ${detail.name.split('—')[0].trim()}`}
          subtitle="Verified feedback from customers who unlocked this resource."
          initialReviews={reviews}
        />
      </div>

      {/* Related Products */}
      <div className="mt-10">
        <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">YOU MAY ALSO LIKE</p>
        <h2 className="font-display mt-1.5 text-2xl font-bold text-[#eef5f0]">More from the library</h2>
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          {related.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>

      {/* Lightbox Zoom Modal */}
      {zoomed && currentImg && (
        <div
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <button
            aria-label="Close zoom"
            onClick={() => setZoomed(false)}
            className="absolute right-5 top-5 rounded-full bg-[#0a191e] p-2.5 text-[#eef5f0] border border-[#24483f] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={currentImg}
            alt={detail.name}
            referrerPolicy="no-referrer"
            className="max-h-[90vh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
