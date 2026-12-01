import React from 'react';
import type { Product } from '../types';

/**
 * Renders product cover art with zero-broken-image fallback.
 * Uses generated image assets for flagship products and crisp editorial SVG/CSS covers for secondary items.
 */
export function ProductCover({
  product,
  className = '',
  aspect = 'aspect-[4/5]',
}: {
  product: Product;
  className?: string;
  aspect?: string;
}) {
  const [imgFailed, setImgFailed] = React.useState(false);

  if (product.cover_image && !imgFailed) {
    return (
      <div className={`relative overflow-hidden rounded-2xl bg-[#071317] ${aspect} ${className}`}>
        <img
          src={product.cover_image}
          alt={product.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061015]/60 via-transparent to-transparent" />
      </div>
    );
  }

  // Bespoke editorial dark-fintech cover art for products without uploaded raster covers
  const isStarter = product.id === 'starter';
  const isExcel = product.category.toLowerCase().includes('excel');
  const isPlaybook = product.id === 'playbook';

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#1d3a35] p-5 ${aspect} ${className}`}
      style={{
        background: isStarter
          ? 'radial-gradient(circle at 80% 15%, rgba(230,182,90,0.22), transparent 50%), linear-gradient(155deg, #0b1f22 0%, #061015 100%)'
          : isExcel
          ? 'radial-gradient(circle at 75% 20%, rgba(53,214,161,0.18), transparent 50%), linear-gradient(155deg, #0d211d 0%, #071216 100%)'
          : 'radial-gradient(circle at 85% 20%, rgba(185,255,121,0.15), transparent 55%), linear-gradient(155deg, #0b1c24 0%, #061015 100%)',
      }}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-wider text-[#90b4a6]">
        <span>
          NAYMUL <span className="text-[#74ef9e]">TRADE</span>
        </span>
        {product.badge && (
          <span className="text-[#ffd479]">{product.badge}</span>
        )}
      </div>

      <div className="my-auto py-3">
        <p className="font-display text-xl font-bold leading-snug text-[#eef5f0]">
          {product.name.split('—')[0].trim()}
        </p>
        {product.name.includes('—') && (
          <p className="mt-1 text-xs font-medium text-[#74ef9e]">
            {product.name.split('—')[1].trim()}
          </p>
        )}

        {/* Crisp mini chart / spreadsheet preview graphic */}
        <div className="mt-4 rounded-xl border border-[#1f3e38] bg-[#061216]/85 p-3">
          {isExcel ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] text-[#84a699]">
                <span>31-DAY TRACKER</span>
                <span className="font-mono-num text-[#74ef9e]">+18.4R</span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {[1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1].map((win, idx) => (
                  <div
                    key={idx}
                    className={`h-2.5 rounded-sm ${win ? 'bg-[#35d6a1]/70' : 'bg-red-400/50'}`}
                  />
                ))}
              </div>
            </div>
          ) : isPlaybook ? (
            <svg viewBox="0 0 180 64" className="w-full h-14">
              <path
                d="M8 52 L42 38 L66 44 L104 20 L132 28 L172 10"
                fill="none"
                stroke="#74ef9e"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <line x1="8" y1="20" x2="172" y2="20" stroke="#e6b65a" strokeDasharray="3 3" strokeOpacity="0.6" />
              <circle cx="104" cy="20" r="4" fill="#ffd479" />
            </svg>
          ) : (
            <svg viewBox="0 0 180 64" className="w-full h-14">
              <line x1="10" y1="16" x2="170" y2="16" stroke="#35d6a1" strokeDasharray="4 4" strokeOpacity="0.45" />
              <path
                d="M12 46 L48 32 L78 12 L106 24 L142 38 L168 50"
                fill="none"
                stroke="#ffd479"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="78" cy="12" r="4" fill="#74ef9e" />
            </svg>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#18312d] pt-2.5 text-[11px] text-[#8da89d]">
        <span>{product.format || product.category}</span>
        {product.discount_pct > 0 && (
          <span className="font-mono-num font-semibold text-[#ffd479]">-{product.discount_pct}%</span>
        )}
      </div>
    </div>
  );
}
