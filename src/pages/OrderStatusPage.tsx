import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Copy, KeyRound, RefreshCw, XCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { MagneticButton } from '../components/Effects';

interface OrderResult {
  id: string;
  created_at: string;
  name: string;
  items: Array<{ id: string; name: string; price_bdt: number }>;
  total_bdt: number;
  amount_text: string;
  method: string;
  trx: string;
  status: 'pending' | 'approved' | 'rejected';
  note?: string;
  license_key?: string | null;
}

export default function OrderStatusPage() {
  const { query, navigate, toast, settings } = useStore();
  const [orderId, setOrderId] = useState(query.get('id') || '');
  const [phone, setPhone] = useState(query.get('phone') || '');
  const [order, setOrder] = useState<OrderResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const checkStatus = async (idVal: string, phoneVal: string) => {
    if (!idVal.trim() || !phoneVal.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `/api/orders/status?id=${encodeURIComponent(idVal.trim())}&phone=${encodeURIComponent(phoneVal.trim())}`
      );
      const data = await res.json();
      if (!data.ok) {
        setOrder(null);
        setError(data.error || 'Order not found.');
      } else {
        setOrder(data.order);
      }
    } catch {
      setError('Could not connect to server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qId = query.get('id');
    const qPhone = query.get('phone');
    if (qId && qPhone) {
      setOrderId(qId);
      setPhone(qPhone);
      void checkStatus(qId, qPhone);
    }
  }, [query]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="text-xs text-[#7c978d]">Home / Order Status</div>
      <p className="mt-2 text-xs font-semibold tracking-wider text-[#35d6a1]">VERIFICATION &amp; DELIVERY</p>
      <h1 className="font-display mt-1 text-3xl sm:text-4xl font-bold text-[#eef5f0]">Check Order Status</h1>
      <p className="mt-2 text-sm text-[#95b0a5]">
        Enter your Order ID (e.g. NT8F3A2B) and the WhatsApp/phone number used during checkout.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void checkStatus(orderId, phone);
        }}
        className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-12 rounded-2xl border border-[#1a3631] bg-[#081519] p-4 sm:p-5"
      >
        <input
          required
          value={orderId}
          onChange={(e) => setOrderId(e.target.value.toUpperCase())}
          placeholder="Order ID (NT...)"
          className="font-mono-num sm:col-span-4 rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
        />
        <input
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone / WhatsApp number"
          className="sm:col-span-5 rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
        />
        <MagneticButton type="submit" disabled={loading} variant="mint" className="sm:col-span-3 w-full">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Checking' : 'Check'}</span>
        </MagneticButton>
      </form>

      {error && (
        <div className="mt-5 rounded-xl border border-red-500/35 bg-red-950/30 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {order && (
        <div className="mt-6 rounded-2xl border border-[#1c3933] bg-[#08161a] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#162f2b] pb-4">
            <div>
              <div className="text-xs text-[#7c978d]">Order ID</div>
              <div className="font-mono-num text-xl font-bold text-[#eef5f0]">{order.id}</div>
            </div>

            {order.status === 'pending' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5e4d1d] bg-[#1b1506] px-3.5 py-1.5 text-xs font-semibold text-[#ffd479]">
                <Clock className="w-3.5 h-3.5" /> Pending Verification
              </span>
            )}
            {order.status === 'approved' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#245946] bg-[#0b231b] px-3.5 py-1.5 text-xs font-semibold text-[#74ef9e]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Approved
              </span>
            )}
            {order.status === 'rejected' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-950/40 px-3.5 py-1.5 text-xs font-semibold text-red-200">
                <XCircle className="w-3.5 h-3.5" /> Rejected
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
            <div>
              <span className="text-[#7c978d]">Customer</span>
              <div className="mt-0.5 font-semibold text-[#eef5f0]">{order.name}</div>
            </div>
            <div>
              <span className="text-[#7c978d]">Payment</span>
              <div className="mt-0.5 font-semibold text-[#eef5f0]">{order.method}</div>
            </div>
            <div>
              <span className="text-[#7c978d]">TrxID</span>
              <div className="font-mono-num mt-0.5 font-semibold text-[#ffd479]">{order.trx}</div>
            </div>
          </div>

          <div className="rounded-xl border border-[#162f2b] bg-[#061015] p-4 space-y-2">
            <div className="text-xs font-semibold text-[#90aba0]">Items ({order.amount_text})</div>
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-xs text-[#d6ede2]">
                <span>{item.name}</span>
                <span className="font-mono-num">৳{Number(item.price_bdt).toLocaleString('en-US')}</span>
              </div>
            ))}
          </div>

          {order.status === 'pending' && (
            <div className="rounded-xl border border-[#3a331d] bg-[#131108] p-4 text-xs leading-relaxed text-[#d9c48c]">
              The owner has been alerted and will verify your payment TrxID shortly. Refresh this page after a few minutes, or message WhatsApp +{settings.whatsapp} if urgent.
            </div>
          )}

          {order.status === 'rejected' && (
            <div className="rounded-xl border border-red-500/30 bg-red-950/25 p-4 text-xs text-red-200">
              Reason: {order.note || 'Payment could not be confirmed. Please contact support.'}
            </div>
          )}

          {order.status === 'approved' && order.license_key && (
            <div className="rounded-2xl border border-[#2c5e4b] bg-[#0a201b] p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#74ef9e]">
                <KeyRound className="w-4 h-4" />
                <span>Your License Key is Ready</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#214a3b] bg-[#061015] px-4 py-3">
                <span className="font-mono-num text-lg sm:text-xl font-bold tracking-widest text-[#ffd479]">
                  {order.license_key}
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(order.license_key || '');
                    toast('License key copied!', 'mint');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#244e3f] px-3 py-1.5 text-xs font-semibold text-[#eef5f0] hover:border-[#35d6a1] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
              </div>
              <MagneticButton
                variant="gold"
                onClick={() => navigate(`/access?key=${encodeURIComponent(order.license_key || '')}`)}
                className="w-full"
              >
                <span>Unlock Library &amp; PRO Now →</span>
              </MagneticButton>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
