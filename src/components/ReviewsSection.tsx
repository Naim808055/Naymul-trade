import React, { useState } from 'react';
import { Star, ThumbsUp, ShieldCheck, MessageSquarePlus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Review } from '../types';
import { MagneticButton, SpotlightCard } from './Effects';

export function ReviewsSection({
  productId,
  title = 'Verified Trader Reviews',
  subtitle = 'Feedback from customers using our guides, journals, and PRO workspace.',
  initialReviews,
}: {
  productId?: string;
  title?: string;
  subtitle?: string;
  initialReviews?: Review[];
}) {
  const { reviews: globalReviews, products, licenseInfo, licenseToken, toast, refreshBootstrap } = useStore();
  const [localReviews, setLocalReviews] = useState<Review[] | null>(initialReviews ?? null);
  const [showForm, setShowForm] = useState(false);

  const [selectedProd, setSelectedProd] = useState(productId || 'pro');
  const [authorName, setAuthorName] = useState(licenseInfo?.customerName || '');
  const [authorRole, setAuthorRole] = useState('');
  const [rating, setRating] = useState(5);
  const [headline, setHeadline] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const list = localReviews ?? (productId ? globalReviews.filter((r) => r.product_id === productId) : globalReviews);
  const avg = list.length > 0 ? (list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1) : '5.0';

  const handleHelpful = async (id: number) => {
    try {
      const res = await fetch(`/api/reviews/${id}/helpful`, { method: 'POST' });
      const data = await res.json();
      if (data.ok) {
        if (localReviews) {
          setLocalReviews(localReviews.map((r) => (r.id === id ? { ...r, helpful_count: data.helpful_count } : r)));
        } else {
          await refreshBootstrap();
        }
      }
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (licenseToken) headers['X-License-Token'] = licenseToken;
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          productId: selectedProd,
          authorName,
          authorRole: authorRole || 'Trader',
          rating,
          title: headline,
          body,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        toast(data.error || 'Could not submit review.', 'red');
      } else {
        toast(data.message || 'Review submitted!', 'mint');
        setHeadline('');
        setBody('');
        setShowForm(false);
        await refreshBootstrap();
        if (productId) {
          const r2 = await fetch(`/api/reviews?product_id=${encodeURIComponent(productId)}`);
          const d2 = await r2.json();
          if (d2.ok) setLocalReviews(d2.reviews);
        }
      }
    } catch {
      toast('Network error while submitting review.', 'red');
    } finally {
      setSubmitting(false);
    }
  };

  const productNameMap = new Map(products.map((p) => [p.id, p.name]));

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">CUSTOMER FEEDBACK</p>
          <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold text-[#eef5f0]">{title}</h2>
          <p className="mt-1.5 text-sm text-[#90aba0] max-w-2xl">{subtitle}</p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5">
              <Star className="w-4 h-4 fill-[#ffd479] text-[#ffd479]" />
              <span className="font-mono-num text-lg font-bold text-[#eef5f0]">{avg}</span>
              <span className="text-xs text-[#7c978d]">/ 5.0</span>
            </div>
            <p className="text-[11px] text-[#7c978d]">{list.length} approved reviews</p>
          </div>
          <MagneticButton
            variant="ghost"
            onClick={() => setShowForm((v) => !v)}
            className="!px-4 !py-2.5 !text-xs"
          >
            <MessageSquarePlus className="w-4 h-4 text-[#74ef9e]" />
            <span>{showForm ? 'Close form' : 'Write a review'}</span>
          </MagneticButton>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-2xl border border-[#22443c] bg-[#08161a] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#eef5f0]">Share your experience</h3>
            {licenseInfo?.authenticated ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#74ef9e]">
                <ShieldCheck className="w-4 h-4" /> Active License Detected — Instant Verified Publish
              </span>
            ) : (
              <span className="text-xs text-[#8da79c]">
                Unverified submissions go to Admin review before publishing.
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#9fb8ad] mb-1">Your name *</label>
              <input
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Tariqul Islam"
                className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9fb8ad] mb-1">Role / City</label>
              <input
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                placeholder="e.g. Intraday Trader · Dhaka"
                className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9fb8ad] mb-1">Resource</label>
              <select
                value={selectedProd}
                onChange={(e) => setSelectedProd(e.target.value)}
                className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#9fb8ad] mb-1">Rating</label>
              <div className="flex items-center gap-1.5 pt-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className="p-1 cursor-pointer"
                    aria-label={`${n} stars`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        n <= rating ? 'fill-[#ffd479] text-[#ffd479]' : 'text-[#314b44]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#9fb8ad] mb-1">Headline *</label>
              <input
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Concise summary of how this helped your routine"
                className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#9fb8ad] mb-1">Your review *</label>
            <textarea
              required
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share honest feedback about clarity, structure, and practical usefulness..."
              className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <MagneticButton type="submit" disabled={submitting} variant="mint">
              {submitting ? 'Submitting...' : 'Submit Review'}
            </MagneticButton>
          </div>
        </form>
      )}

      {list.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#193330] bg-[#0a181c]/70 p-8 text-center text-sm text-[#84a196]">
          No reviews yet for this product. Be the first verified customer to share feedback.
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {list.slice(0, 6).map((rev) => (
            <SpotlightCard key={rev.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < rev.rating ? 'fill-[#ffd479] text-[#ffd479]' : 'text-[#28423b]'
                        }`}
                      />
                    ))}
                  </div>
                  {rev.verified === 1 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#74ef9e]">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified Buyer
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-sm font-semibold text-[#eef5f0]">{rev.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#9ab4a9]">{rev.body}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#152d29] pt-3 text-[11px] text-[#779287]">
                <div>
                  <div className="font-semibold text-[#d3eae0]">{rev.author_name}</div>
                  <div>
                    {rev.author_role} · {productNameMap.get(rev.product_id)?.split('—')[0].trim() || rev.product_id}
                  </div>
                </div>
                <button
                  onClick={() => handleHelpful(rev.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#1c3832] px-2.5 py-1 text-[11px] text-[#98b4a8] hover:border-[#35d6a1]/50 hover:text-[#eef5f0] transition-colors cursor-pointer"
                >
                  <ThumbsUp className="w-3 h-3" />
                  <span className="font-mono-num">{rev.helpful_count}</span>
                </button>
              </div>
            </SpotlightCard>
          ))}
        </div>
      )}
    </section>
  );
}
