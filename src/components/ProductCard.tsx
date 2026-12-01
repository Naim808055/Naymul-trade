import React from 'react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { MagneticButton, SpotlightCard } from './Effects';
import { ProductCover } from './ProductCover';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, addToCart, settings } = useStore();
  const rate = Math.max(1, Number(settings.usd_bdt_rate) || 122);

  const primaryPrice =
    product.currency === 'USD'
      ? `$${product.effective_price}`
      : `৳${product.effective_bdt.toLocaleString('en-US')}`;
  const listPrice =
    product.currency === 'USD'
      ? `$${product.list_price}`
      : `৳${product.list_price.toLocaleString('en-US')}`;
  const secondaryPrice =
    product.currency === 'USD'
      ? `≈ ৳${Math.round(product.effective_price * rate).toLocaleString('en-US')}`
      : `≈ $${product.effective_usd.toFixed(2)}`;

  return (
    <SpotlightCard className="flex flex-col p-4 sm:p-5 h-full">
      <div
        onClick={() => navigate(product.type === 'pro' ? '/pro' : `/product/${product.id}`)}
        className="cursor-pointer"
      >
        <ProductCover product={product} aspect="aspect-[4/5]" />
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        {/* Quiet unboxed metadata kicker */}
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-wider text-[#74ef9e]">
          <span className="truncate">
            {product.badge ? `${product.badge} · ` : ''}
            {product.category}
          </span>
          {product.discount_pct > 0 && (
            <span className="font-mono-num text-[#ffd479] shrink-0">-{product.discount_pct}%</span>
          )}
        </div>

        <h3
          onClick={() => navigate(product.type === 'pro' ? '/pro' : `/product/${product.id}`)}
          className="mt-1.5 text-base font-semibold leading-snug text-[#eef5f0] hover:text-[#74ef9e] transition-colors cursor-pointer"
        >
          {product.name}
        </h3>

        <p className="mt-1.5 text-xs leading-relaxed text-[#92ada2] line-clamp-2">
          {product.short_text}
        </p>

        {/* Clean unboxed spec line */}
        {product.chips.length > 0 && (
          <div className="mt-3 text-[11px] text-[#789388]">
            {product.chips.join(' · ')}
          </div>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2 border-t border-[#162d2a] pt-3">
            <div className="flex items-baseline gap-2">
              <span className="font-mono-num text-xl font-bold text-[#eef5f0]">{primaryPrice}</span>
              {product.list_price > product.effective_price && (
                <span className="font-mono-num text-xs text-[#6e887e] line-through">{listPrice}</span>
              )}
            </div>
            <span className="font-mono-num text-xs text-[#ffd479]">{secondaryPrice}</span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              onClick={() => navigate(product.type === 'pro' ? '/pro' : `/product/${product.id}`)}
              className="rounded-xl border border-[#22433c] bg-[#081519] px-3 py-2.5 text-xs font-semibold text-[#d2ebe0] hover:border-[#35d6a1]/60 hover:bg-[#0d2025] transition-colors cursor-pointer"
            >
              Details
            </button>
            <MagneticButton
              variant="mint"
              onClick={() => addToCart(product.id)}
              className="!px-3 !py-2.5 !text-xs w-full"
            >
              Add to cart
            </MagneticButton>
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}
