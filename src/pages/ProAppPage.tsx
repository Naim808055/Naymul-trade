import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calculator,
  CalendarDays,
  Download,
  FileUp,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Moon,
  NotebookPen,
  Plus,
  Sun,
  Trash2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { ProNote, ProTrade } from '../types';
import { MagneticButton } from '../components/Effects';

type ProTab = 'dashboard' | 'calendar' | 'reports' | 'journal' | 'notebook' | 'calculators';

const SAMPLE_TRADES: ProTrade[] = [
  {
    id: 'sample-1',
    journal: 'Main Account',
    date: new Date().toISOString().slice(0, 10),
    pair: 'XAUUSD',
    direction: 'Buy',
    session: 'London',
    entry: 2634.5,
    exit: 2648.2,
    risk: 100,
    netPl: 274,
    setup: 'Liquidity Sweep + Retest',
    emotion: 'Calm',
    why: 'Asian low swept cleanly at London open.',
    lesson: 'Patience paid off waiting for confirmation.',
  },
  {
    id: 'sample-2',
    journal: 'Main Account',
    date: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
    pair: 'EURUSD',
    direction: 'Sell',
    session: 'New York',
    entry: 1.056,
    exit: 1.053,
    risk: 100,
    netPl: 195,
    setup: 'Session High Sweep',
    emotion: 'Focused',
    why: 'Clean rejection wick above PDH.',
    lesson: 'Followed stop rule.',
  },
];

export default function ProAppPage() {
  const { licenseToken, setLicenseToken, refreshLicense, signOutLicense, navigate, toast } = useStore();
  const [checking, setChecking] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [lockReason, setLockReason] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [customerName, setCustomerName] = useState('');

  const [tab, setTab] = useState<ProTab>('dashboard');
  const [darkTheme, setDarkTheme] = useState(true);
  const [trades, setTrades] = useState<ProTrade[]>([]);
  const [notes, setNotes] = useState<ProNote[]>([]);
  const [activeJournal, setActiveJournal] = useState('Main Account');
  const [startingBalance, setStartingBalance] = useState(10000);
  const [saving, setSaving] = useState(false);

  // Add trade modal/form state
  const [tPair, setTPair] = useState('XAUUSD');
  const [tDir, setTDir] = useState<'Buy' | 'Sell'>('Buy');
  const [tSession, setTSession] = useState<'Asia' | 'London' | 'New York'>('London');
  const [tDate, setTDate] = useState(new Date().toISOString().slice(0, 10));
  const [tRisk, setTRisk] = useState(100);
  const [tPl, setTPl] = useState(150);
  const [tSetup, setTSetup] = useState('Sweep + Retest');
  const [tEmotion, setTEmotion] = useState('Calm');
  const [tWhy, setTWhy] = useState('');

  // Notebook state
  const [nTitle, setNTitle] = useState('');
  const [nCat, setNCat] = useState('Trading Plan');
  const [nBody, setNBody] = useState('');

  // Calendar month state
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  // Quick calculator inside PRO
  const [calcBal, setCalcBal] = useState(10000);
  const [calcRisk, setCalcRisk] = useState(1);
  const [calcStop, setCalcStop] = useState(20);

  // Sync theme class on <html> cleanly when inside PRO App
  useEffect(() => {
    const root = document.documentElement;
    if (darkTheme) root.classList.add('dark');
    else root.classList.remove('dark');
    return () => {
      root.classList.add('dark');
    };
  }, [darkTheme]);

  // Register Service Worker for offline PWA support
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const loadWorkspace = async (overrideTok?: string) => {
    setChecking(true);
    const tok = overrideTok !== undefined ? overrideTok : licenseToken;
    try {
      const res = await fetch('/api/pro/workspace', {
        headers: tok ? { 'X-License-Token': tok } : {},
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setUnlocked(false);
        setLockReason(data.error || 'Enter a valid NAYMUL TRADE PRO license key to open the app.');
        return;
      }
      setUnlocked(true);
      setCustomerName(data.customerName || 'PRO Trader');
      const loadedTrades = Array.isArray(data.trades) && data.trades.length > 0 ? data.trades : SAMPLE_TRADES;
      setTrades(loadedTrades);
      setNotes(Array.isArray(data.notes) ? data.notes : []);
      if (data.workspaceSettings?.startingBalance) setStartingBalance(Number(data.workspaceSettings.startingBalance));
      if (data.workspaceSettings?.activeJournal) setActiveJournal(data.workspaceSettings.activeJournal);
    } catch {
      setUnlocked(false);
      setLockReason('Unable to verify license online.');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistWorkspace = async (nextTrades: ProTrade[], nextNotes: ProNote[], nextJournal = activeJournal) => {
    setSaving(true);
    try {
      const res = await fetch('/api/pro/workspace', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(licenseToken ? { 'X-License-Token': licenseToken } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          trades: nextTrades,
          notes: nextNotes,
          workspaceSettings: { startingBalance, activeJournal: nextJournal, theme: darkTheme ? 'dark' : 'light' },
        }),
      });
      if (res.status === 401 || res.status === 403) {
        setUnlocked(false);
        setLockReason('Your license key was revoked or session expired.');
        toast('Access revoked — PRO locked.', 'red');
      }
    } catch {
      toast('Saved locally (offline).', 'gold');
    } finally {
      setSaving(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/license/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ key: keyInput.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (!data.ok) {
        setLockReason(data.error || 'Invalid license key.');
        return;
      }
      if (data.sessionToken) setLicenseToken(data.sessionToken);
      await refreshLicense(data.sessionToken);
      await loadWorkspace(data.sessionToken);
    } catch {
      setLockReason('Network error activating license key.');
    }
  };

  const journalNames = useMemo(() => {
    const base = new Set(['Main Account', 'Prop Challenge', 'Crypto Swing', ...trades.map((t) => t.journal || 'Main Account')]);
    return Array.from(base);
  }, [trades]);

  const scopedTrades = useMemo(
    () => trades.filter((t) => (t.journal || 'Main Account') === activeJournal),
    [trades, activeJournal]
  );

  const metrics = useMemo(() => {
    const total = scopedTrades.length;
    const net = scopedTrades.reduce((s, t) => s + t.netPl, 0);
    const wins = scopedTrades.filter((t) => t.netPl > 0);
    const losses = scopedTrades.filter((t) => t.netPl < 0);
    const grossWin = wins.reduce((s, t) => s + t.netPl, 0);
    const grossLoss = Math.abs(losses.reduce((s, t) => s + t.netPl, 0));
    const winRate = total > 0 ? (wins.length / total) * 100 : 0;
    const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? 9.99 : 0;
    return {
      total,
      net,
      balance: startingBalance + net,
      winRate,
      profitFactor,
      avgWin: wins.length > 0 ? grossWin / wins.length : 0,
      avgLoss: losses.length > 0 ? grossLoss / losses.length : 0,
    };
  }, [scopedTrades, startingBalance]);

  const addTrade = (e: React.FormEvent) => {
    e.preventDefault();
    const item: ProTrade = {
      id: `t-${Date.now()}`,
      journal: activeJournal,
      date: tDate,
      pair: tPair.trim().toUpperCase(),
      direction: tDir,
      session: tSession,
      entry: 0,
      exit: 0,
      risk: tRisk,
      netPl: tPl,
      setup: tSetup,
      emotion: tEmotion,
      why: tWhy,
      lesson: '',
    };
    const next = [item, ...trades];
    setTrades(next);
    setTWhy('');
    void persistWorkspace(next, notes);
    toast('Trade logged to PRO!', 'mint');
  };

  const addNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nTitle.trim()) return;
    const next: ProNote[] = [
      { id: `n-${Date.now()}`, title: nTitle.trim(), category: nCat, content: nBody.trim(), updatedAt: new Date().toISOString() },
      ...notes,
    ];
    setNotes(next);
    setNTitle('');
    setNBody('');
    void persistWorkspace(trades, next);
    toast('Note saved!', 'mint');
  };

  const handleCsvImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || '').split(/\r?\n/).slice(1).filter(Boolean);
      const imported: ProTrade[] = lines.map((line, i) => {
        const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        return {
          id: `csv-${Date.now()}-${i}`,
          journal: activeJournal,
          date: cols[0] || new Date().toISOString().slice(0, 10),
          pair: cols[1] || 'XAUUSD',
          direction: cols[2]?.toLowerCase().includes('sell') ? 'Sell' : 'Buy',
          session: (cols[3] as 'Asia' | 'London' | 'New York') || 'London',
          entry: Number(cols[4]) || 0,
          exit: Number(cols[5]) || 0,
          risk: Number(cols[6]) || 100,
          netPl: Number(cols[7]) || 0,
          setup: cols[8] || 'Imported',
          emotion: cols[9] || 'Calm',
          why: cols[10] || '',
          lesson: cols[11] || '',
        };
      });
      const next = [...imported, ...trades];
      setTrades(next);
      void persistWorkspace(next, notes);
      toast(`Imported ${imported.length} trades!`, 'mint');
    };
    reader.readAsText(file);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ trades, notes, startingBalance }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'naymul_trade_pro_backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Lock Screen when unauthorized or revoked
  if (checking) {
    return (
      <div className="min-h-screen bg-[#061015] flex items-center justify-center text-sm text-[#95b0a5]">
        Verifying NAYMUL TRADE PRO license...
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="min-h-screen nt-radial-bg flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-[24px] border border-[#3c341c] bg-[#081519] p-7 text-center shadow-2xl space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#4d4121] bg-[#191408] text-[#ffd479]">
            <KeyRound className="w-7 h-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#eef5f0]">NAYMUL TRADE PRO Locked</h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#95b0a5]">
              {lockReason || 'Enter a PRO license key (NTP-XXXX-XXXX-XXXX) to open the workspace.'}
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-3">
            <input
              required
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value.toUpperCase())}
              placeholder="NTP-XXXX-XXXX-XXXX"
              className="font-mono-num w-full rounded-xl border border-[#22433c] bg-[#061015] px-4 py-3 text-center text-sm tracking-widest text-[#eef5f0]"
            />
            <MagneticButton type="submit" variant="gold" className="w-full">
              Unlock PRO Workspace
            </MagneticButton>
          </form>

          <div className="flex items-center justify-between pt-2 text-xs text-[#7c978d]">
            <button onClick={() => navigate('/pro')} className="text-[#ffd479] hover:underline cursor-pointer">
              Get PRO License
            </button>
            <button onClick={() => navigate('/')} className="hover:text-[#eef5f0] cursor-pointer">
              Back to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Monthly calendar days
  const [cy, cm] = calMonth.split('-').map(Number);
  const daysInMonth = new Date(cy, cm, 0).getDate();
  const dailyMap = new Map<string, { count: number; pl: number }>();
  for (const t of scopedTrades) {
    if (t.date.startsWith(calMonth)) {
      const cur = dailyMap.get(t.date) || { count: 0, pl: 0 };
      cur.count += 1;
      cur.pl += t.netPl;
      dailyMap.set(t.date, cur);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 text-slate-900 dark:bg-[#061015] dark:text-[#eef5f0] transition-colors">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-[#162e2a] bg-white dark:bg-[#071317] p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between px-2 py-2">
            <span className="text-base font-bold tracking-tight">
              NAYMUL <span className="text-emerald-600 dark:text-[#74ef9e]">PRO</span>
            </span>
            <span className="text-[11px] font-medium text-amber-600 dark:text-[#ffd479]">
              {saving ? 'Syncing...' : 'Synced'}
            </span>
          </div>

          <nav className="mt-4 flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'calendar', label: 'Calendar', icon: CalendarDays },
              { id: 'reports', label: 'Reports', icon: BarChart3 },
              { id: 'journal', label: 'Trade Journal', icon: BookOpen },
              { id: 'notebook', label: 'Notebook', icon: NotebookPen },
              { id: 'calculators', label: 'Calculators', icon: Calculator },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as ProTab)}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-emerald-600 text-white dark:bg-[#ffd479] dark:text-[#150f03]'
                      : 'text-slate-600 dark:text-[#9eb8ad] hover:bg-slate-100 dark:hover:bg-[#0c1f23]'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block space-y-2 border-t border-slate-200 dark:border-[#162e2a] pt-4 text-xs">
          <div className="px-2 text-slate-500 dark:text-[#7c978d] truncate">Licensed: {customerName}</div>
          <button
            onClick={() => navigate('/')}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-slate-600 dark:text-[#a6beb3] hover:bg-slate-100 dark:hover:bg-[#0c1f23] cursor-pointer"
          >
            Back to Website
          </button>
          <button
            onClick={async () => {
              await signOutLicense();
              navigate('/access');
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-red-600 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-x-hidden">
        {/* Workspace Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-[#162e2a] pb-4">
          <div className="flex items-center gap-3">
            <select
              value={activeJournal}
              onChange={(e) => {
                setActiveJournal(e.target.value);
                void persistWorkspace(trades, notes, e.target.value);
              }}
              className="rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-white dark:bg-[#0a181c] px-3 py-2 text-xs font-semibold"
            >
              {journalNames.map((j) => (
                <option key={j} value={j}>{j}</option>
              ))}
            </select>
            <button
              onClick={() => setDarkTheme((d) => !d)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-white dark:bg-[#0a181c] px-3 py-2 text-xs font-semibold cursor-pointer"
            >
              {darkTheme ? <Sun className="w-3.5 h-3.5 text-[#ffd479]" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{darkTheme ? 'Light' : 'Dark'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-white dark:bg-[#0a181c] px-3 py-2 text-xs font-semibold cursor-pointer">
              <FileUp className="w-3.5 h-3.5" /> Import CSV
              <input type="file" accept=".csv" onChange={handleCsvImport} className="hidden" />
            </label>
            <button
              onClick={exportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-white dark:bg-[#0a181c] px-3 py-2 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Backup JSON
            </button>
          </div>
        </div>

        {/* DASHBOARD TAB */}
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-5">
                <div className="text-xs text-slate-500 dark:text-[#84a095]">NET PROFIT / LOSS</div>
                <div className={`font-mono-num mt-1 text-2xl font-bold ${metrics.net >= 0 ? 'text-emerald-600 dark:text-[#74ef9e]' : 'text-red-500'}`}>
                  {metrics.net >= 0 ? `+$${metrics.net.toFixed(2)}` : `-$${Math.abs(metrics.net).toFixed(2)}`}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-5">
                <div className="text-xs text-slate-500 dark:text-[#84a095]">ACCOUNT BALANCE</div>
                <div className="font-mono-num mt-1 text-2xl font-bold">${metrics.balance.toFixed(2)}</div>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-5">
                <div className="text-xs text-slate-500 dark:text-[#84a095]">WIN RATE ({metrics.total} trades)</div>
                <div className="font-mono-num mt-1 text-2xl font-bold text-emerald-600 dark:text-[#74ef9e]">
                  {metrics.winRate.toFixed(1)}%
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-5">
                <div className="text-xs text-slate-500 dark:text-[#84a095]">PROFIT FACTOR</div>
                <div className="font-mono-num mt-1 text-2xl font-bold text-amber-600 dark:text-[#ffd479]">
                  {metrics.profitFactor.toFixed(2)}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold">Recent Trades ({activeJournal})</h2>
                <button onClick={() => setTab('journal')} className="text-xs font-semibold text-emerald-600 dark:text-[#74ef9e] cursor-pointer">
                  Log New Trade →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#17302c] text-slate-500 dark:text-[#7c978d]">
                      <th className="py-2 pr-4">DATE</th>
                      <th className="py-2 pr-4">PAIR</th>
                      <th className="py-2 pr-4">SIDE</th>
                      <th className="py-2 pr-4">SETUP</th>
                      <th className="py-2 text-right">NET P/L</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#132925]">
                    {scopedTrades.slice(0, 8).map((t) => (
                      <tr key={t.id}>
                        <td className="py-2.5 pr-4 font-mono-num">{t.date}</td>
                        <td className="py-2.5 pr-4 font-semibold">{t.pair}</td>
                        <td className="py-2.5 pr-4">{t.direction}</td>
                        <td className="py-2.5 pr-4 text-slate-500 dark:text-[#8da89d]">{t.setup}</td>
                        <td className={`py-2.5 text-right font-mono-num font-bold ${t.netPl >= 0 ? 'text-emerald-600 dark:text-[#74ef9e]' : 'text-red-500'}`}>
                          {t.netPl >= 0 ? `+$${t.netPl.toFixed(2)}` : `-$${Math.abs(t.netPl).toFixed(2)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* CALENDAR TAB */}
        {tab === 'calendar' && (
          <div className="rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Monthly P/L Calendar</h2>
              <input
                type="month"
                value={calMonth}
                onChange={(e) => setCalMonth(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-1.5 text-xs"
              />
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayStr = `${calMonth}-${String(idx + 1).padStart(2, '0')}`;
                const stat = dailyMap.get(dayStr);
                return (
                  <div
                    key={dayStr}
                    className={`rounded-xl border p-2.5 min-h-[72px] flex flex-col justify-between ${
                      stat
                        ? stat.pl >= 0
                          ? 'border-emerald-500/40 bg-emerald-50 dark:bg-[#0b241d]'
                          : 'border-red-500/40 bg-red-50 dark:bg-[#220d10]'
                        : 'border-slate-200 dark:border-[#172f2b] bg-slate-50 dark:bg-[#061015]'
                    }`}
                  >
                    <span className="font-mono-num text-[11px] text-slate-500 dark:text-[#7f9a90]">{idx + 1}</span>
                    {stat && (
                      <div>
                        <div className={`font-mono-num text-xs font-bold ${stat.pl >= 0 ? 'text-emerald-600 dark:text-[#74ef9e]' : 'text-red-500'}`}>
                          {stat.pl >= 0 ? `+$${stat.pl.toFixed(0)}` : `-$${Math.abs(stat.pl).toFixed(0)}`}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-[#8da89d]">{stat.count} trade(s)</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* REPORTS TAB */}
        {tab === 'reports' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-5 space-y-3">
              <h2 className="text-base font-bold">Average Win vs Average Loss</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 dark:bg-[#0b221c] p-4">
                  <div className="text-xs text-slate-500 dark:text-[#8da89d]">Avg Win</div>
                  <div className="font-mono-num text-xl font-bold text-emerald-600 dark:text-[#74ef9e]">+${metrics.avgWin.toFixed(2)}</div>
                </div>
                <div className="rounded-xl border border-red-500/30 bg-red-50 dark:bg-[#220d10] p-4">
                  <div className="text-xs text-slate-500 dark:text-[#8da89d]">Avg Loss</div>
                  <div className="font-mono-num text-xl font-bold text-red-500">-${metrics.avgLoss.toFixed(2)}</div>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-5 space-y-3">
              <h2 className="text-base font-bold">Starting Balance Calibration</h2>
              <label className="block text-xs text-slate-500 dark:text-[#8da89d]">Account starting capital ($)</label>
              <input
                type="number"
                value={startingBalance}
                onChange={(e) => setStartingBalance(Number(e.target.value))}
                onBlur={() => void persistWorkspace(trades, notes)}
                className="font-mono-num w-full rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3.5 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {/* JOURNAL TAB */}
        {tab === 'journal' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <form onSubmit={addTrade} className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-5 space-y-3">
              <h2 className="text-base font-bold">Log Trade ({activeJournal})</h2>
              <div className="grid grid-cols-2 gap-3">
                <input type="date" value={tDate} onChange={(e) => setTDate(e.target.value)} className="rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs" />
                <input required value={tPair} onChange={(e) => setTPair(e.target.value)} placeholder="Pair (XAUUSD)" className="rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs" />
                <select value={tDir} onChange={(e) => setTDir(e.target.value as 'Buy' | 'Sell')} className="rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs">
                  <option value="Buy">Buy</option>
                  <option value="Sell">Sell</option>
                </select>
                <select value={tSession} onChange={(e) => setTSession(e.target.value as 'Asia' | 'London' | 'New York')} className="rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs">
                  <option>Asia</option>
                  <option>London</option>
                  <option>New York</option>
                </select>
                <input type="number" value={tRisk} onChange={(e) => setTRisk(Number(e.target.value))} placeholder="Risk ($)" className="font-mono-num rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs" />
                <input type="number" step="any" value={tPl} onChange={(e) => setTPl(Number(e.target.value))} placeholder="Net P/L ($)" className="font-mono-num rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs" />
              </div>
              <input value={tSetup} onChange={(e) => setTSetup(e.target.value)} placeholder="Setup / Strategy" className="w-full rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs" />
              <input value={tEmotion} onChange={(e) => setTEmotion(e.target.value)} placeholder="Emotion (Calm, Focused...)" className="w-full rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs" />
              <textarea rows={2} value={tWhy} onChange={(e) => setTWhy(e.target.value)} placeholder="Trade notes..." className="w-full rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs" />
              <MagneticButton type="submit" variant="mint" className="w-full !py-2.5 !text-xs">
                <Plus className="w-3.5 h-3.5" /> Add Trade
              </MagneticButton>
            </form>

            <div className="lg:col-span-7 space-y-2.5">
              {scopedTrades.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-4">
                  <div>
                    <div className="text-sm font-bold">{t.pair} · {t.direction} · <span className="font-normal text-xs opacity-75">{t.date}</span></div>
                    <div className="text-xs opacity-75">{t.setup} · Emotion: {t.emotion}</div>
                    {t.why && <p className="mt-1 text-xs opacity-80">{t.why}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`font-mono-num font-bold ${t.netPl >= 0 ? 'text-emerald-600 dark:text-[#74ef9e]' : 'text-red-500'}`}>
                      {t.netPl >= 0 ? `+$${t.netPl.toFixed(2)}` : `-$${Math.abs(t.netPl).toFixed(2)}`}
                    </span>
                    <button
                      onClick={() => {
                        const next = trades.filter((x) => x.id !== t.id);
                        setTrades(next);
                        void persistWorkspace(next, notes);
                      }}
                      className="p-1.5 opacity-60 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* NOTEBOOK TAB */}
        {tab === 'notebook' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <form onSubmit={addNote} className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-5 space-y-3">
              <h2 className="text-base font-bold">New Playbook / Reflection Note</h2>
              <input required value={nTitle} onChange={(e) => setNTitle(e.target.value)} placeholder="Note title" className="w-full rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs" />
              <select value={nCat} onChange={(e) => setNCat(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs">
                <option>Trading Plan</option>
                <option>Weekly Review</option>
                <option>Psychology Rules</option>
              </select>
              <textarea required rows={5} value={nBody} onChange={(e) => setNBody(e.target.value)} placeholder="Write rules or lessons..." className="w-full rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs" />
              <MagneticButton type="submit" variant="mint" className="w-full !py-2.5 !text-xs">
                Save Note
              </MagneticButton>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {notes.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-6 text-xs opacity-75">
                  No notes yet. Save your trading rules and weekly lessons here.
                </div>
              ) : (
                notes.map((n) => (
                  <div key={n.id} className="rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-[#74ef9e]">{n.category}</span>
                      <button
                        onClick={() => {
                          const next = notes.filter((x) => x.id !== n.id);
                          setNotes(next);
                          void persistWorkspace(trades, next);
                        }}
                        className="text-xs opacity-60 hover:text-red-400 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                    <h3 className="text-sm font-bold">{n.title}</h3>
                    <p className="text-xs leading-relaxed opacity-85 whitespace-pre-wrap">{n.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* CALCULATORS TAB */}
        {tab === 'calculators' && (
          <div className="max-w-xl rounded-2xl border border-slate-200 dark:border-[#18312d] bg-white dark:bg-[#09181c] p-6 space-y-4">
            <h2 className="text-base font-bold">Quick Position Risk Calculator</h2>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] opacity-75 mb-1">Balance ($)</label>
                <input type="number" value={calcBal} onChange={(e) => setCalcBal(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] opacity-75 mb-1">Risk (%)</label>
                <input type="number" step="0.1" value={calcRisk} onChange={(e) => setCalcRisk(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] opacity-75 mb-1">Stop (pips)</label>
                <input type="number" value={calcStop} onChange={(e) => setCalcStop(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-slate-200 dark:border-[#1f3e38] bg-slate-50 dark:bg-[#061015] px-3 py-2 text-xs" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-xl border border-slate-200 dark:border-[#1a342f] p-3">
                <div className="text-[11px] opacity-75">Max Risk ($)</div>
                <div className="font-mono-num text-lg font-bold text-emerald-600 dark:text-[#74ef9e]">
                  ${((calcBal * calcRisk) / 100).toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#1a342f] p-3">
                <div className="text-[11px] opacity-75">Est. Standard Lots ($10/pip)</div>
                <div className="font-mono-num text-lg font-bold text-amber-600 dark:text-[#ffd479]">
                  {calcStop > 0 ? (((calcBal * calcRisk) / 100) / (calcStop * 10)).toFixed(3) : '0.000'} lots
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
