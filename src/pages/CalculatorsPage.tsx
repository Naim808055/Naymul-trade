import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { MagneticButton } from '../components/Effects';

export default function CalculatorsPage() {
  const { navigate } = useStore();

  // 01 Risk & Position Size
  const [balance, setBalance] = useState(100);
  const [riskPct, setRiskPct] = useState(1);
  const [entry, setEntry] = useState(100);
  const [stop, setStop] = useState(99);
  const [target, setTarget] = useState(106);
  const [valPerMove, setValPerMove] = useState(1);

  const riskAmount = Math.max(0, (balance * riskPct) / 100);
  const stopDist = Math.abs(entry - stop);
  const targetDist = Math.abs(target - entry);
  const rr = stopDist > 0 ? targetDist / stopDist : 0;
  const estUnits = stopDist > 0 && valPerMove > 0 ? riskAmount / (stopDist * valPerMove) : 0;
  const potReward = riskAmount * rr;

  // 02 Profit / Loss
  const [plDir, setPlDir] = useState<'long' | 'short'>('long');
  const [plEntry, setPlEntry] = useState(100);
  const [plExit, setPlExit] = useState(106);
  const [plQty, setPlQty] = useState(1);
  const [entryFee, setEntryFee] = useState(0);
  const [exitFee, setExitFee] = useState(0);

  const grossPl = plDir === 'long' ? (plExit - plEntry) * plQty : (plEntry - plExit) * plQty;
  const totalFees = entryFee + exitFee;
  const netPl = grossPl - totalFees;

  // 03 Period & Compounding
  const [startCap, setStartCap] = useState(100);
  const [retPct, setRetPct] = useState(1);
  const [periods, setPeriods] = useState(30);
  const [deposit, setDeposit] = useState(0);
  const [compound, setCompound] = useState<'compound' | 'simple'>('compound');

  const projection = useMemo(() => {
    const rows: Array<{ period: number; deposit: number; balance: number }> = [];
    let cur = startCap;
    const n = Math.min(365, Math.max(1, periods));
    for (let i = 1; i <= n; i++) {
      if (compound === 'compound') {
        cur = cur * (1 + retPct / 100) + deposit;
      } else {
        cur = cur + startCap * (retPct / 100) + deposit;
      }
      rows.push({ period: i, deposit, balance: cur });
    }
    return rows;
  }, [startCap, retPct, periods, deposit, compound]);

  const endBalance = projection[projection.length - 1]?.balance ?? startCap;
  const totalDeposits = deposit * projection.length;
  const netGain = endBalance - startCap - totalDeposits;
  const totalReturnPct = startCap > 0 ? ((endBalance - startCap - totalDeposits) / startCap) * 100 : 0;

  // 04 Additional Tools
  const [avgWin, setAvgWin] = useState(60);
  const [avgLoss, setAvgLoss] = useState(40);
  const breakevenWr = avgWin + avgLoss > 0 ? (avgLoss / (avgWin + avgLoss)) * 100 : 0;

  const [expWr, setExpWr] = useState(45);
  const [expWin, setExpWin] = useState(60);
  const [expLoss, setExpLoss] = useState(40);
  const expectancy = (expWr / 100) * expWin - (1 - expWr / 100) * expLoss;

  const [drawdownPct, setDrawdownPct] = useState(20);
  const recoveryPct = drawdownPct < 100 ? (drawdownPct / (100 - drawdownPct)) * 100 : 0;

  const [winTrades, setWinTrades] = useState(3);
  const [lossTrades, setLossTrades] = useState(2);
  const [sessWin, setSessWin] = useState(15);
  const [sessLoss, setSessLoss] = useState(10);
  const sessPl = winTrades * sessWin - lossTrades * sessLoss;

  const [pipRisk, setPipRisk] = useState(5);
  const [stopPips, setStopPips] = useState(25);
  const [pipPerLot, setPipPerLot] = useState(10);
  const estLots = stopPips > 0 && pipPerLot > 0 ? pipRisk / (stopPips * pipPerLot) : 0;

  const [notional, setNotional] = useState(1000);
  const [commPct, setCommPct] = useState(0.05);
  const [spreadCost, setSpreadCost] = useState(0.2);
  const [swapNight, setSwapNight] = useState(0);
  const [nights, setNights] = useState(0);
  const totalCost = notional * (commPct / 100) * 2 + spreadCost + swapNight * nights;

  // SVG polyline for compounding chart
  const chartPoints = useMemo(() => {
    if (projection.length === 0) return '';
    const minB = Math.min(startCap, ...projection.map((p) => p.balance));
    const maxB = Math.max(startCap + 1, ...projection.map((p) => p.balance));
    const span = maxB - minB || 1;
    return [
      `0,120`,
      ...projection.map((p, idx) => {
        const x = ((idx + 1) / projection.length) * 400;
        const y = 120 - ((p.balance - minB) / span) * 105;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }),
    ].join(' ');
  }, [projection, startCap]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-12">
      <div>
        <div className="text-xs text-[#7c978d]">
          <button onClick={() => navigate('/')} className="hover:text-[#74ef9e] cursor-pointer">Home</button>
          {' / '}
          <span>Trading Calculators</span>
        </div>
        <p className="mt-2 text-xs font-semibold tracking-wider text-[#35d6a1]">YOUR TRADING MATH TOOLKIT</p>
        <h1 className="font-display mt-1 text-3xl sm:text-5xl font-bold text-[#eef5f0]">
          Calculate with clarity. <span className="text-[#74ef9e]">Trade with a plan.</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#95b0a5]">
          Practical calculators for trade planning, profit and loss, account compounding, probability and risk control.
        </p>
      </div>

      {/* 01 TRADING CALCULATOR */}
      <section className="grid grid-cols-1 gap-6 rounded-2xl border border-[#1a3631] bg-[#081519] p-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-3">
          <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">01 / RISK MANAGEMENT</p>
          <h2 className="font-display text-2xl font-bold text-[#eef5f0]">Trading Calculator</h2>
          <p className="text-xs leading-relaxed text-[#90aba0]">
            Plan your trade before entry. Calculate how much you may risk, approximate position size, and potential reward based on your stop and target.
          </p>
          <div className="rounded-xl border border-[#17302c] bg-[#061015] p-3.5 text-xs text-[#9cb5aa]">
            <strong className="text-[#eef5f0]">Use it for:</strong> Forex · Gold · Crypto · Indices · Stocks
          </div>
        </div>
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Account balance ($)</label>
              <input type="number" value={balance} onChange={(e) => setBalance(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Risk per trade (%)</label>
              <input type="number" step="0.1" value={riskPct} onChange={(e) => setRiskPct(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Entry price</label>
              <input type="number" step="any" value={entry} onChange={(e) => setEntry(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Stop-loss price</label>
              <input type="number" step="any" value={stop} onChange={(e) => setStop(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Take-profit price</label>
              <input type="number" step="any" value={target} onChange={(e) => setTarget(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Value per 1.00 move ($)</label>
              <input type="number" step="any" value={valPerMove} onChange={(e) => setValPerMove(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-[#1a342f] bg-[#061015] p-3">
              <div className="text-[11px] text-[#84a095]">Risk amount</div>
              <div className="font-mono-num text-lg font-bold text-[#74ef9e]">${riskAmount.toFixed(2)}</div>
            </div>
            <div className="rounded-xl border border-[#1a342f] bg-[#061015] p-3">
              <div className="text-[11px] text-[#84a095]">Potential reward</div>
              <div className="font-mono-num text-lg font-bold text-[#74ef9e]">${potReward.toFixed(2)}</div>
            </div>
            <div className="rounded-xl border border-[#1a342f] bg-[#061015] p-3">
              <div className="text-[11px] text-[#84a095]">Risk / Reward</div>
              <div className="font-mono-num text-lg font-bold text-[#ffd479]">1 : {rr.toFixed(2)}</div>
            </div>
            <div className="rounded-xl border border-[#1a342f] bg-[#061015] p-3">
              <div className="text-[11px] text-[#84a095]">Estimated size</div>
              <div className="font-mono-num text-base font-bold text-[#eef5f0]">{estUnits.toFixed(2)} units</div>
            </div>
            <div className="rounded-xl border border-[#1a342f] bg-[#061015] p-3">
              <div className="text-[11px] text-[#84a095]">Stop distance</div>
              <div className="font-mono-num text-base font-bold text-[#eef5f0]">{stopDist.toFixed(4)}</div>
            </div>
            <div className="rounded-xl border border-[#1a342f] bg-[#061015] p-3">
              <div className="text-[11px] text-[#84a095]">Target distance</div>
              <div className="font-mono-num text-base font-bold text-[#eef5f0]">{targetDist.toFixed(4)}</div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 PROFIT / LOSS */}
      <section className="grid grid-cols-1 gap-6 rounded-2xl border border-[#1a3631] bg-[#081519] p-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-3">
          <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">02 / TRADE RESULT</p>
          <h2 className="font-display text-2xl font-bold text-[#eef5f0]">Profit / Loss Calculator</h2>
          <p className="text-xs leading-relaxed text-[#90aba0]">
            Calculate gross and net trade result for a long or short position including entry and exit fees.
          </p>
        </div>
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Trade direction</label>
              <select value={plDir} onChange={(e) => setPlDir(e.target.value as 'long' | 'short')} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]">
                <option value="long">Buy / Long</option>
                <option value="short">Sell / Short</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Quantity / Units</label>
              <input type="number" step="any" value={plQty} onChange={(e) => setPlQty(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Entry price</label>
              <input type="number" step="any" value={plEntry} onChange={(e) => setPlEntry(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Exit price</label>
              <input type="number" step="any" value={plExit} onChange={(e) => setPlExit(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Entry fee ($)</label>
              <input type="number" step="any" value={entryFee} onChange={(e) => setEntryFee(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Exit fee ($)</label>
              <input type="number" step="any" value={exitFee} onChange={(e) => setExitFee(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-[#1a342f] bg-[#061015] p-3">
              <div className="text-[11px] text-[#84a095]">Gross P/L</div>
              <div className={`font-mono-num text-lg font-bold ${grossPl >= 0 ? 'text-[#74ef9e]' : 'text-red-400'}`}>
                ${grossPl.toFixed(2)}
              </div>
            </div>
            <div className="rounded-xl border border-[#1a342f] bg-[#061015] p-3">
              <div className="text-[11px] text-[#84a095]">Total fees</div>
              <div className="font-mono-num text-lg font-bold text-[#eef5f0]">${totalFees.toFixed(2)}</div>
            </div>
            <div className="rounded-xl border border-[#1a342f] bg-[#061015] p-3">
              <div className="text-[11px] text-[#84a095]">Net P/L</div>
              <div className={`font-mono-num text-lg font-bold ${netPl >= 0 ? 'text-[#74ef9e]' : 'text-red-400'}`}>
                ${netPl.toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 03 PERIOD & COMPOUNDING */}
      <section className="rounded-2xl border border-[#1a3631] bg-[#081519] p-6 space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">03 / TIME-BASED ACCOUNT PROJECTION</p>
            <h2 className="font-display mt-1 text-2xl sm:text-3xl font-bold text-[#eef5f0]">Period &amp; Compounding Calculator</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              ['5D', 5],
              ['10D', 10],
              ['30D', 30],
              ['2M', 60],
              ['1Y', 252],
            ].map(([label, n]) => (
              <button
                key={String(label)}
                onClick={() => setPeriods(Number(n))}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  periods === Number(n)
                    ? 'bg-[#74ef9e] text-[#05130d]'
                    : 'border border-[#1d3933] bg-[#061015] text-[#9fb8ad]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Starting balance ($)</label>
              <input type="number" value={startCap} onChange={(e) => setStartCap(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Return per period (%)</label>
              <input type="number" step="0.1" value={retPct} onChange={(e) => setRetPct(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Number of periods</label>
              <input type="number" min={1} max={365} value={periods} onChange={(e) => setPeriods(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">Deposit / period ($)</label>
              <input type="number" value={deposit} onChange={(e) => setDeposit(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-[#9fb8ad] mb-1">Method</label>
              <select value={compound} onChange={(e) => setCompound(e.target.value as 'compound' | 'simple')} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]">
                <option value="compound">Compound (reinvest gains)</option>
                <option value="simple">Simple (fixed base)</option>
              </select>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-[#1a342f] bg-[#061015] p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <div className="text-[11px] font-semibold tracking-wider text-[#35d6a1]">PROJECTED END BALANCE</div>
                <div className="font-mono-num text-3xl font-bold text-[#74ef9e]">${endBalance.toFixed(2)}</div>
              </div>
              <div className="flex gap-5 text-xs">
                <div>
                  <span className="text-[#7c978d]">Net change</span>
                  <div className="font-mono-num font-bold text-[#eef5f0]">+${netGain.toFixed(2)}</div>
                </div>
                <div>
                  <span className="text-[#7c978d]">Return</span>
                  <div className="font-mono-num font-bold text-[#74ef9e]">{totalReturnPct.toFixed(2)}%</div>
                </div>
              </div>
            </div>

            <svg viewBox="0 0 400 130" className="w-full h-32">
              <polyline fill="none" stroke="#74ef9e" strokeWidth="2.5" points={chartPoints} />
            </svg>
          </div>
        </div>
      </section>

      {/* 04 MORE CALCULATORS */}
      <section>
        <p className="text-xs font-semibold tracking-wider text-[#35d6a1]">04 / PERFORMANCE &amp; RISK INSIGHTS</p>
        <h2 className="font-display mt-1 text-2xl sm:text-3xl font-bold text-[#eef5f0]">More Trading Calculators</h2>
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-[#1a3631] bg-[#081519] p-5 space-y-3">
            <h3 className="text-base font-bold text-[#eef5f0]">Break-even Win Rate</h3>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" value={avgWin} onChange={(e) => setAvgWin(Number(e.target.value))} placeholder="Avg win ($)" className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
              <input type="number" value={avgLoss} onChange={(e) => setAvgLoss(Number(e.target.value))} placeholder="Avg loss ($)" className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div className="font-mono-num text-xl font-bold text-[#74ef9e]">{breakevenWr.toFixed(2)}%</div>
          </div>

          <div className="rounded-2xl border border-[#1a3631] bg-[#081519] p-5 space-y-3">
            <h3 className="text-base font-bold text-[#eef5f0]">Trade Expectancy</h3>
            <div className="grid grid-cols-3 gap-2.5">
              <input type="number" value={expWr} onChange={(e) => setExpWr(Number(e.target.value))} placeholder="Win %" className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
              <input type="number" value={expWin} onChange={(e) => setExpWin(Number(e.target.value))} placeholder="Avg win" className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
              <input type="number" value={expLoss} onChange={(e) => setExpLoss(Number(e.target.value))} placeholder="Avg loss" className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div className={`font-mono-num text-xl font-bold ${expectancy >= 0 ? 'text-[#74ef9e]' : 'text-red-400'}`}>
              {expectancy >= 0 ? `+$${expectancy.toFixed(2)}` : `-$${Math.abs(expectancy).toFixed(2)}`} / trade
            </div>
          </div>

          <div className="rounded-2xl border border-[#1a3631] bg-[#081519] p-5 space-y-3">
            <h3 className="text-base font-bold text-[#eef5f0]">Drawdown Recovery</h3>
            <input type="number" max={99} value={drawdownPct} onChange={(e) => setDrawdownPct(Number(e.target.value))} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            <div className="font-mono-num text-xl font-bold text-[#74ef9e]">Gain needed: {recoveryPct.toFixed(2)}%</div>
          </div>

          <div className="rounded-2xl border border-[#1a3631] bg-[#081519] p-5 space-y-3">
            <h3 className="text-base font-bold text-[#eef5f0]">Trade Session P/L</h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <input type="number" value={winTrades} onChange={(e) => setWinTrades(Number(e.target.value))} className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-2.5 py-2 text-sm text-[#eef5f0]" />
              <input type="number" value={lossTrades} onChange={(e) => setLossTrades(Number(e.target.value))} className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-2.5 py-2 text-sm text-[#eef5f0]" />
              <input type="number" value={sessWin} onChange={(e) => setSessWin(Number(e.target.value))} className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-2.5 py-2 text-sm text-[#eef5f0]" />
              <input type="number" value={sessLoss} onChange={(e) => setSessLoss(Number(e.target.value))} className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-2.5 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div className="font-mono-num text-xl font-bold text-[#74ef9e]">+${sessPl.toFixed(2)}</div>
          </div>

          <div className="rounded-2xl border border-[#1a3631] bg-[#081519] p-5 space-y-3">
            <h3 className="text-base font-bold text-[#eef5f0]">Pip &amp; Lot Size</h3>
            <div className="grid grid-cols-3 gap-2.5">
              <input type="number" value={pipRisk} onChange={(e) => setPipRisk(Number(e.target.value))} className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
              <input type="number" value={stopPips} onChange={(e) => setStopPips(Number(e.target.value))} className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
              <input type="number" value={pipPerLot} onChange={(e) => setPipPerLot(Number(e.target.value))} className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div className="font-mono-num text-xl font-bold text-[#74ef9e]">{estLots.toFixed(4)} lots</div>
          </div>

          <div className="rounded-2xl border border-[#1a3631] bg-[#081519] p-5 space-y-3">
            <h3 className="text-base font-bold text-[#eef5f0]">Trading Cost Calculator</h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <input type="number" value={notional} onChange={(e) => setNotional(Number(e.target.value))} className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-2.5 py-2 text-sm text-[#eef5f0]" />
              <input type="number" step="0.01" value={commPct} onChange={(e) => setCommPct(Number(e.target.value))} className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-2.5 py-2 text-sm text-[#eef5f0]" />
              <input type="number" step="0.01" value={spreadCost} onChange={(e) => setSpreadCost(Number(e.target.value))} className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-2.5 py-2 text-sm text-[#eef5f0]" />
              <input type="number" value={nights} onChange={(e) => { setNights(Number(e.target.value)); setSwapNight(0.5); }} className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-2.5 py-2 text-sm text-[#eef5f0]" />
            </div>
            <div className="font-mono-num text-xl font-bold text-red-300">${totalCost.toFixed(2)}</div>
          </div>
        </div>
      </section>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-[#1d3d35] bg-[#08161a] p-6">
        <div>
          <div className="text-xs font-semibold text-[#35d6a1]">IMPORTANT</div>
          <h3 className="font-display text-xl font-bold text-[#eef5f0]">Use calculators as tools, not guarantees.</h3>
          <p className="text-xs text-[#8da89d]">All outputs are estimates based on your entered values.</p>
        </div>
        <MagneticButton variant="mint" onClick={() => navigate('/journal')}>
          <span>Open Trading Journal</span>
          <ArrowRight className="w-4 h-4" />
        </MagneticButton>
      </div>
    </div>
  );
}
