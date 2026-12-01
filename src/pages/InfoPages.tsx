import React, { useState } from 'react';
import { ArrowUpRight, Check, ChevronDown } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { MagneticButton } from '../components/Effects';

export function LearningPage() {
  const { navigate } = useStore();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-12">
      <div>
        <div className="text-xs text-[#7c978d]">Home / Learning</div>
        <p className="mt-2 text-xs font-semibold tracking-wider text-[#35d6a1]">A PRACTICAL PROCESS</p>
        <h1 className="font-display mt-1 text-4xl sm:text-5xl font-bold text-[#eef5f0]">Learn. Practice. Review.</h1>
        <p className="mt-2 max-w-xl text-sm text-[#95b0a5]">
          A simple framework for building awareness and improving your trading process over time.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {[
          { k: '01 — UNDERSTAND', t: 'Trading Psychology', d: 'Study emotional triggers, cognitive biases, patience, uncertainty and the role of probabilities.' },
          { k: '02 — RECORD', t: 'Daily Journal', d: 'Write down your plan, setup, risk, emotional state and whether you followed your rules.' },
          { k: '03 — REVIEW', t: 'Improve the Process', d: 'Review patterns across multiple trades. Separate execution quality from short-term outcomes.' },
        ].map((c) => (
          <div key={c.k} className="rounded-2xl border border-[#193530] bg-[#081519] p-6">
            <p className="text-[11px] font-semibold tracking-wider text-[#35d6a1]">{c.k}</p>
            <h2 className="font-display mt-2 text-xl font-bold text-[#eef5f0]">{c.t}</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#92ada2]">{c.d}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[#193530] bg-[#081519] p-6 space-y-3">
        <h2 className="font-display text-2xl font-bold text-[#eef5f0]">Important risk reminder</h2>
        <p className="text-sm leading-relaxed text-[#96b1a6]">
          Trading financial markets involves substantial risk, including the possible loss of capital. Educational resources cannot guarantee performance. Always make independent decisions and consider your financial circumstances.
        </p>
        <div className="pt-2">
          <MagneticButton variant="mint" onClick={() => navigate('/shop')}>
            Browse Learning Library
          </MagneticButton>
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-12">
      <div>
        <div className="text-xs text-[#7c978d]">Home / About</div>
        <p className="mt-2 text-xs font-semibold tracking-wider text-[#35d6a1]">ABOUT THE BRAND</p>
        <h1 className="font-display mt-1 text-4xl sm:text-5xl font-bold text-[#eef5f0]">Why Naymul Trade?</h1>
        <p className="mt-2 max-w-xl text-sm text-[#95b0a5]">
          A learning-focused trading brand built around psychology, discipline and thoughtful self-review.
        </p>
      </div>

      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-3xl font-bold text-[#eef5f0]">
            Better decisions begin with awareness.
          </h2>
          <p className="text-sm leading-relaxed text-[#9cb5aa]">
            Naymul Trade shares educational resources for traders who want to understand the mental side of trading. Our materials are designed for education and reflection — never signals, personalized financial advice, or profit guarantees.
          </p>
          <ul className="space-y-2.5 text-sm text-[#cbe2d7]">
            {[
              'Learn the psychology behind trading decisions',
              'Build a consistent journaling routine',
              'Study risk and execution discipline',
            ].map((i) => (
              <li key={i} className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#74ef9e]" />
                <span>{i}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-6 flex items-center justify-center rounded-2xl border border-[#1a3530] bg-[#081519] py-20">
          <span className="font-display text-6xl font-bold text-[#e6b65a]">NT</span>
        </div>
      </div>
    </div>
  );
}

export function FaqPage() {
  const [open, setOpen] = useState<number | null>(0);
  const items = [
    { q: 'Are these resources physical books?', a: 'All Naymul Trade products are digital resources (PDF books, Excel/CSV templates, and the PRO web app) unlocked via license key.' },
    { q: 'How do I receive my PDF or PRO access?', a: 'Submit your order at Checkout with your Transaction ID. Once verified, you receive a license key (NTP-XXXX-XXXX-XXXX) to unlock downloads and PRO at /access.' },
    { q: 'Can I get guaranteed profits from these materials?', a: 'No. Trading carries real financial risk. These resources teach discipline, risk math, and review habits—no profit guarantee is ever made.' },
    { q: 'Which payment methods are supported?', a: 'bKash, Nagad, Rocket, Bank transfer (BDT), plus Binance Pay, USDT (TRC20), and PayPal (USD).' },
    { q: 'How many devices can I use with one license key?', a: 'Default limit is 3 devices per license key. Support can reset devices anytime if you switch phones or computers.' },
    { q: 'Can I get a refund?', a: 'Please review our Refund Policy. Because digital products are delivered immediately after approval, eligibility depends on access status and verified technical issues.' },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="text-xs text-[#7c978d]">Home / FAQ</div>
      <p className="mt-2 text-xs font-semibold tracking-wider text-[#35d6a1]">HELPFUL ANSWERS</p>
      <h1 className="font-display mt-1 text-4xl font-bold text-[#eef5f0]">Frequently Asked Questions</h1>

      <div className="mt-8 divide-y divide-[#17302c] rounded-2xl border border-[#17302c] bg-[#081519]">
        {items.map((item, i) => (
          <div key={item.q} className="px-5 py-4">
            <button
              onClick={() => setOpen(open === i ? null : i)}
              className="flex w-full items-center justify-between text-left text-sm font-semibold text-[#eef5f0] cursor-pointer"
            >
              <span>{item.q}</span>
              <ChevronDown className={`w-4 h-4 text-[#74ef9e] transition-transform ${open === i ? 'rotate-180' : ''}`} />
            </button>
            {open === i && <p className="mt-2 text-xs leading-relaxed text-[#92ada2]">{item.a}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const { settings } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');

  const waUrl = `https://wa.me/${(settings.whatsapp || '8801715740004').replace(/[^0-9]/g, '')}`;
  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `Hello ${settings.store_name},\nName: ${name}\nEmail: ${email}\nMessage: ${msg}`;
    window.location.href = `${waUrl}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-10">
      <div>
        <div className="text-xs text-[#7c978d]">Home / Contact</div>
        <p className="mt-2 text-xs font-semibold tracking-wider text-[#35d6a1]">WE&apos;RE HERE TO HELP</p>
        <h1 className="font-display mt-1 text-4xl sm:text-5xl font-bold text-[#eef5f0]">Get in Touch</h1>
        <p className="mt-2 text-sm text-[#95b0a5]">Ask about products, order support or the Naymul Trade learning resources.</p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-3xl font-bold text-[#eef5f0]">Contact Naymul Trade</h2>
          <p className="text-sm text-[#9cb5aa]">For product questions and order confirmation, use WhatsApp or email.</p>
          <div className="text-sm text-[#d6ede2] space-y-1">
            <div><strong>WhatsApp:</strong> +{settings.whatsapp}</div>
            <div><strong>Email:</strong> {settings.email}</div>
          </div>
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="nt-btn-mint inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
          >
            <span>Chat on WhatsApp</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>

        <form onSubmit={handleSend} className="lg:col-span-7 rounded-2xl border border-[#1a3631] bg-[#081519] p-6 space-y-4">
          <div>
            <label className="block text-xs text-[#9fb8ad] mb-1">Your name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0]" />
          </div>
          <div>
            <label className="block text-xs text-[#9fb8ad] mb-1">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0]" />
          </div>
          <div>
            <label className="block text-xs text-[#9fb8ad] mb-1">Message</label>
            <textarea required rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0]" />
          </div>
          <MagneticButton type="submit" variant="mint" className="w-full">
            <span>Send Message via WhatsApp</span>
            <ArrowUpRight className="w-4 h-4" />
          </MagneticButton>
        </form>
      </div>
    </div>
  );
}

export function PolicyPage({ kind }: { kind: 'privacy' | 'terms' | 'refund' }) {
  const { settings } = useStore();
  if (kind === 'privacy') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <div className="text-xs text-[#7c978d]">Home / Privacy</div>
        <h1 className="font-display text-4xl font-bold text-[#eef5f0]">Privacy Policy</h1>
        <p className="text-sm text-[#9cb5aa]">When you place an order or contact us, we collect your name, phone number, email address, selected products, and payment reference (TrxID) strictly to verify payment, issue your license key, and deliver support. Never share your mobile wallet PIN or password.</p>
        <p className="text-sm text-[#9cb5aa]">For privacy questions, contact {settings.email}.</p>
      </div>
    );
  }
  if (kind === 'terms') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <div className="text-xs text-[#7c978d]">Home / Terms</div>
        <h1 className="font-display text-4xl font-bold text-[#eef5f0]">Terms &amp; Conditions</h1>
        <p className="text-sm text-[#9cb5aa]"><strong>Educational Use Only:</strong> All books, guides, spreadsheets, and PRO tools are for education and self-review. They are not investment advice, signals, or guarantees of trading profit.</p>
        <p className="text-sm text-[#9cb5aa]"><strong>Intellectual Property &amp; Licensing:</strong> Each license key is for personal single-buyer use and may not be copied, resold, or redistributed. Only sell content you hold the rights to distribute.</p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
      <div className="text-xs text-[#7c978d]">Home / Refund Policy</div>
      <h1 className="font-display text-4xl font-bold text-[#eef5f0]">Refund Policy</h1>
      <p className="text-sm text-[#9cb5aa]">Because digital files and license keys are delivered immediately after payment approval, refunds are evaluated case-by-case for corrupted, missing, or undelivered files. Contact {settings.email} or WhatsApp +{settings.whatsapp} with your Order ID.</p>
    </div>
  );
}
