import React, { useEffect, useState } from 'react';
import { Download, FileJson, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { MagneticButton } from '../components/Effects';

interface FreeTrade {
  id: string;
  date: string;
  pair: string;
  direction: string;
  session: string;
  entry: string;
  exit: string;
  risk: string;
  net: number;
  setup: string;
  emotion: string;
  why: string;
  improve: string;
  screenshot?: string;
}

interface DailyCheck {
  date: string;
  goal: string;
  planFollowed: boolean;
  riskLimit: boolean;
  noOvertrade: boolean;
  reviewDone: boolean;
  reflection: string;
}

export default function JournalPage() {
  const { navigate, toast } = useStore();
  const [trades, setTrades] = useState<FreeTrade[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('nt_free_trades_v1') || '[]');
    } catch {
      return [];
    }
  });
  const [days, setDays] = useState<Record<string, DailyCheck>>(() => {
    try {
      return JSON.parse(localStorage.getItem('nt_free_days_v1') || '{}');
    } catch {
      return {};
    }
  });

  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayStr);
  const [pair, setPair] = useState('');
  const [direction, setDirection] = useState('Buy / Long');
  const [session, setSession] = useState('Asia');
  const [entry, setEntry] = useState('');
  const [exit, setExit] = useState('');
  const [risk, setRisk] = useState('5');
  const [net, setNet] = useState('');
  const [setup, setSetup] = useState('');
  const [emotion, setEmotion] = useState('Calm');
  const [why, setWhy] = useState('');
  const [improve, setImprove] = useState('');
  const [screenshot, setScreenshot] = useState('');

  const [reviewDate, setReviewDate] = useState(todayStr);
  const [goal, setGoal] = useState('');
  const [planFollowed, setPlanFollowed] = useState(false);
  const [riskLimit, setRiskLimit] = useState(false);
  const [noOvertrade, setNoOvertrade] = useState(false);
  const [reviewDone, setReviewDone] = useState(false);
  const [reflection, setReflection] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('nt_free_trades_v1', JSON.stringify(trades));
    } catch {
      // ignore
    }
  }, [trades]);

  useEffect(() => {
    try {
      localStorage.setItem('nt_free_days_v1', JSON.stringify(days));
    } catch {
      // ignore
    }
  }, [days]);

  const totalNet = trades.reduce((s, t) => s + Number(t.net || 0), 0);
  const wins = trades.filter((t) => t.net > 0).length;
  const winRate = trades.length > 0 ? ((wins / trades.length) * 100).toFixed(1) : '0.0';
  const daysCompleted = Object.keys(days).length;

  const onShot = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setScreenshot(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const saveTrade = (e: React.FormEvent) => {
    e.preventDefault();
    const numNet = parseFloat(net);
    if (!pair.trim() || Number.isNaN(numNet)) {
      toast('Enter Pair/Symbol and Net result ($).', 'red');
      return;
    }
    const item: FreeTrade = {
      id: String(Date.now()),
      date,
      pair: pair.trim().toUpperCase(),
      direction,
      session,
      entry,
      exit,
      risk,
      net: numNet,
      setup,
      emotion,
      why,
      improve,
      screenshot,
    };
    setTrades((prev) => [item, ...prev]);
    setPair('');
    setEntry('');
    setExit('');
    setNet('');
    setSetup('');
    setWhy('');
    setImprove('');
    setScreenshot('');
    toast('Trade saved to your journal!', 'mint');
  };

  const saveDailyReview = (e: React.FormEvent) => {
    e.preventDefault();
    const dayKey = reviewDate || todayStr;
    setDays((prev) => ({
      ...prev,
      [dayKey]: {
        date: dayKey,
        goal,
        planFollowed,
        riskLimit,
        noOvertrade,
        reviewDone,
        reflection,
      },
    }));
    toast('Daily discipline review saved!', 'mint');
  };

  const exportCsv = () => {
    const header = 'Date,Pair,Direction,Session,Entry,Exit,Risk,NetPL,Setup,Emotion,Why,Improve';
    const rows = trades.map((t) =>
      [t.date, t.pair, t.direction, t.session, t.entry, t.exit, t.risk, t.net, t.setup, t.emotion, t.why, t.improve]
        .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'naymul_trade_journal.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const backupJson = () => {
    const blob = new Blob([JSON.stringify({ trades, days }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'naymul_trade_journal_backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const completedList = Object.values(days);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <div className="text-xs text-[#7c978d]">
          <button onClick={() => navigate('/')} className="hover:text-[#74ef9e] cursor-pointer">Home</button>
          {' / '}
          <span>Trading Journal</span>
        </div>
        <p className="mt-2 text-xs font-semibold tracking-wider text-[#35d6a1]">31-DAY DISCIPLINE CHALLENGE</p>
        <h1 className="font-display mt-1 text-3xl sm:text-5xl font-bold text-[#eef5f0]">Your Trading Journal</h1>
        <p className="mt-2 text-sm text-[#95b0a5]">
          Track what you traded, why you entered, how much you risked, what you earned or lost and what you learned.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#18312d] bg-[#081519] p-5">
          <div className="text-xs text-[#8da89d]">Total Trades</div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#74ef9e]">{trades.length}</div>
        </div>
        <div className="rounded-2xl border border-[#18312d] bg-[#081519] p-5">
          <div className="text-xs text-[#8da89d]">Net P/L</div>
          <div className={`font-mono-num mt-1 text-2xl font-bold ${totalNet >= 0 ? 'text-[#74ef9e]' : 'text-red-400'}`}>
            {totalNet >= 0 ? `$${totalNet.toFixed(2)}` : `-$${Math.abs(totalNet).toFixed(2)}`}
          </div>
        </div>
        <div className="rounded-2xl border border-[#18312d] bg-[#081519] p-5">
          <div className="text-xs text-[#8da89d]">Win Rate</div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#74ef9e]">{winRate}%</div>
        </div>
        <div className="rounded-2xl border border-[#18312d] bg-[#081519] p-5">
          <div className="text-xs text-[#8da89d]">Days Completed</div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#74ef9e]">{Math.min(31, daysCompleted)}/31</div>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <form onSubmit={saveTrade} className="lg:col-span-6 rounded-2xl border border-[#1a3631] bg-[#081519] p-6 space-y-4">
          <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">ADD A TRADE RECORD</p>
          <h2 className="font-display text-2xl font-bold text-[#eef5f0]">Trade Details</h2>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Trade date *</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Pair / Symbol *</label>
              <input required value={pair} onChange={(e) => setPair(e.target.value)} placeholder="EURUSD, BTCUSD, XAUUSD" className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Direction *</label>
              <select value={direction} onChange={(e) => setDirection(e.target.value)} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]">
                <option>Buy / Long</option>
                <option>Sell / Short</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Session</label>
              <select value={session} onChange={(e) => setSession(e.target.value)} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]">
                <option>Asia</option>
                <option>London</option>
                <option>New York</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Entry price</label>
              <input value={entry} onChange={(e) => setEntry(e.target.value)} placeholder="0.0000" className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Exit price</label>
              <input value={exit} onChange={(e) => setExit(e.target.value)} placeholder="0.0000" className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Risk ($)</label>
              <input value={risk} onChange={(e) => setRisk(e.target.value)} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Net result ($) *</label>
              <input required type="number" step="any" value={net} onChange={(e) => setNet(e.target.value)} placeholder="Profit positive / Loss negative" className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Setup / Strategy</label>
              <input value={setup} onChange={(e) => setSetup(e.target.value)} placeholder="Liquidity sweep, break & retest..." className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Emotion before trade</label>
              <select value={emotion} onChange={(e) => setEmotion(e.target.value)} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]">
                <option>Calm</option>
                <option>Focused</option>
                <option>Anxious</option>
                <option>FOMO</option>
                <option>Revenge</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#9fb8ad] mb-1">Why did you take this trade?</label>
            <textarea rows={2} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Explain entry confirmation and market context..." className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
          </div>

          <div>
            <label className="block text-xs text-[#9fb8ad] mb-1">What could you do better next time?</label>
            <textarea rows={2} value={improve} onChange={(e) => setImprove(e.target.value)} placeholder="What was done well? What needs improvement?" className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
          </div>

          <div>
            <label className="block text-xs text-[#9fb8ad] mb-1">Chart screenshot (optional)</label>
            <input type="file" accept="image/*" onChange={onShot} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-xs text-[#9fb8ad]" />
          </div>

          <MagneticButton type="submit" variant="mint" className="w-full">
            Save Trade
          </MagneticButton>
        </form>

        {/* Daily Discipline Check */}
        <form onSubmit={saveDailyReview} className="lg:col-span-6 rounded-2xl border border-[#1a3631] bg-[#081519] p-6 space-y-4">
          <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">DAILY DISCIPLINE CHECK</p>
          <h2 className="font-display text-2xl font-bold text-[#eef5f0]">Daily Goal Tracker</h2>
          <p className="text-xs text-[#8da89d]">
            Mark each item honestly at the end of the day. A completed day means you finished the review, not that you made a profit.
          </p>

          <div>
            <label className="block text-xs text-[#9fb8ad] mb-1">Review date</label>
            <input type="date" value={reviewDate} onChange={(e) => setReviewDate(e.target.value)} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
          </div>

          <div>
            <label className="block text-xs text-[#9fb8ad] mb-1">Today&apos;s process goal</label>
            <input value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Example: Only take A+ setups" className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
          </div>

          <div className="space-y-2 text-xs text-[#cfe5db]">
            {[
              ['Followed my trading plan', planFollowed, setPlanFollowed],
              ['Stayed within my risk limit', riskLimit, setRiskLimit],
              ['Avoided overtrading / revenge trading', noOvertrade, setNoOvertrade],
              ['Completed my post-trade review', reviewDone, setReviewDone],
            ].map(([label, val, setter]) => (
              <label key={String(label)} className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(val)}
                  onChange={(e) => (setter as React.Dispatch<React.SetStateAction<boolean>>)(e.target.checked)}
                  className="accent-[#35d6a1]"
                />
                <span>{String(label)}</span>
              </label>
            ))}
          </div>

          <div>
            <label className="block text-xs text-[#9fb8ad] mb-1">Daily reflection</label>
            <textarea rows={3} value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder="What did I learn today?" className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
          </div>

          <MagneticButton type="submit" variant="mint">
            Save Daily Review
          </MagneticButton>

          <div className="pt-2">
            <div className="flex items-center justify-between text-xs text-[#90aba0] mb-2">
              <span className="font-semibold text-[#eef5f0]">31-day progress</span>
              <span className="font-mono-num">{Math.min(31, daysCompleted)} / 31 days</span>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {Array.from({ length: 31 }).map((_, idx) => {
                const rec = completedList[idx];
                return (
                  <div
                    key={idx}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] flex items-center justify-between ${
                      rec
                        ? 'border-[#35d6a1]/50 bg-[#0d2721] text-[#74ef9e]'
                        : 'border-[#162f2b] bg-[#061015] text-[#6d877d]'
                    }`}
                  >
                    <span>Day {String(idx + 1).padStart(2, '0')}</span>
                    <span>{rec ? '✓' : '—'}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </form>
      </div>

      {/* Recorded Trades */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">TRADE HISTORY</p>
            <h2 className="font-display text-2xl font-bold text-[#eef5f0]">Your Recorded Trades</h2>
          </div>
          <div className="flex items-center gap-2.5">
            <button onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-[#22433c] bg-[#081519] px-3.5 py-2 text-xs font-semibold text-[#cbe2d7] hover:border-[#35d6a1] cursor-pointer">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button onClick={backupJson} className="inline-flex items-center gap-1.5 rounded-xl border border-[#22433c] bg-[#081519] px-3.5 py-2 text-xs font-semibold text-[#cbe2d7] hover:border-[#35d6a1] cursor-pointer">
              <FileJson className="w-3.5 h-3.5" /> Backup JSON
            </button>
          </div>
        </div>

        {trades.length === 0 ? (
          <div className="rounded-2xl border border-[#18312d] bg-[#081519] p-6 text-sm text-[#8da89d]">
            No trades recorded yet. Add your first trade above.
          </div>
        ) : (
          <div className="space-y-3">
            {trades.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#18312d] bg-[#081519] p-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 text-sm font-bold text-[#eef5f0]">
                    <span>{t.pair}</span>
                    <span className="text-xs font-normal text-[#8da89d]">{t.direction} · {t.session} · {t.date}</span>
                  </div>
                  {t.why && <p className="text-xs text-[#9cb5aa]">{t.why}</p>}
                </div>
                <div className="flex items-center gap-4">
                  <span className={`font-mono-num text-base font-bold ${t.net >= 0 ? 'text-[#74ef9e]' : 'text-red-400'}`}>
                    {t.net >= 0 ? `+$${t.net.toFixed(2)}` : `-$${Math.abs(t.net).toFixed(2)}`}
                  </span>
                  <button
                    onClick={() => setTrades((prev) => prev.filter((x) => x.id !== t.id))}
                    className="p-1.5 text-[#7f9b90] hover:text-red-300 cursor-pointer"
                    aria-label="Delete trade"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
