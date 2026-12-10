import React, { useState } from 'react';
import { AppState } from '../types';
import { fmtMoney } from '../utils/metrics';

interface PlanMathTabProps {
  state: AppState;
}

export const PlanMathTab: React.FC<PlanMathTabProps> = ({ state }) => {
  const [goal, setGoal] = useState(state.settings.monthlyGoal || 50000);
  const [days, setDays] = useState(22);
  const [whopPrice, setWhopPrice] = useState(state.settings.whopPrice || 97);
  const [whopMembers, setWhopMembers] = useState(65);
  const [upgradePct, setUpgradePct] = useState(15);
  const [htPrice, setHtPrice] = useState(state.settings.htPrice || 6000);
  const [upfrontPct, setUpfrontPct] = useState(65);
  const [targetLtv, setTargetLtv] = useState(12000);

  const safeDays = Math.max(1, Number(days) || 22);
  const whopMrr = whopMembers * whopPrice;
  const upgradesNeeded = Math.ceil((whopMembers * upgradePct) / 100);
  const htCashFromUpgrades = (upgradesNeeded * htPrice * upfrontPct) / 100;
  const gap = Math.max(0, goal - whopMrr - htCashFromUpgrades);
  const upfrontPerHt = Math.max(1, (htPrice * upfrontPct) / 100);
  const extraHtSales = Math.ceil(gap / upfrontPerHt);
  const totalHtSales = upgradesNeeded + extraHtSales;
  const callsNeeded = Math.ceil(
    totalHtSales / ((Number(state.settings.targetCloseRatePct) || 50) / 100)
  );
  const callsPerDay = (callsNeeded / safeDays).toFixed(1);
  const showsNeeded = Math.ceil(
    callsNeeded / ((Number(state.settings.targetShowRatePct) || 85) / 100)
  );
  const convosNeeded = Math.ceil(
    showsNeeded / ((Number(state.settings.targetConvoToBookPct) || 5) / 100)
  );
  const icpNeeded = Math.ceil(convosNeeded / 0.4);
  const outreachPerDay = Math.ceil(icpNeeded / safeDays);

  const scenarios = [
    { label: '$4K LTV (Beginner)', ltv: 4000, clients: 8 },
    { label: `Your Offer (${fmtMoney(targetLtv)} LTV)`, ltv: targetLtv, clients: 8, highlight: true },
    { label: '$16K LTV (Leader)', ltv: 16000, clients: 8 },
  ];

  const inputCls =
    'w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500';
  const labelCls =
    'block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
          Goal Calculator
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Pick your monthly cash goal and see exactly how many DMs, calls, and sales you need each day.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Your Goal &amp; Offer Prices
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Monthly Cash Goal ($)</label>
              <input
                type="number"
                step={1000}
                value={goal}
                onChange={(e) => setGoal(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Work Days / Month</label>
              <input
                type="number"
                min={1}
                max={31}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Whop Price ($/mo)</label>
              <input
                type="number"
                value={whopPrice}
                onChange={(e) => setWhopPrice(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Whop Members</label>
              <input
                type="number"
                value={whopMembers}
                onChange={(e) => setWhopMembers(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Whop Upgrade %</label>
              <input
                type="number"
                value={upgradePct}
                onChange={(e) => setUpgradePct(Number(e.target.value))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>High-Ticket Price ($)</label>
              <input
                type="number"
                step={500}
                value={htPrice}
                onChange={(e) => setHtPrice(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Paid Upfront (%)</label>
              <input
                type="number"
                value={upfrontPct}
                onChange={(e) => setUpfrontPct(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>6-Month Client Value ($)</label>
              <input
                type="number"
                step={500}
                value={targetLtv}
                onChange={(e) => setTargetLtv(Number(e.target.value))}
                className={inputCls}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              What You Need To Do
            </h3>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Auto-Calculated
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Monthly Cash Goal
              </div>
              <div className="mt-0.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100">
                {fmtMoney(goal)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                From Whop + Upgrades
              </div>
              <div className="mt-0.5 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {fmtMoney(whopMrr + htCashFromUpgrades)}
              </div>
            </div>
          </div>

          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              <tr>
                <td className="py-2 text-slate-600 dark:text-slate-400">
                  Whop Monthly Income ({whopMembers} x {fmtMoney(whopPrice)})
                </td>
                <td className="py-2 text-right font-mono font-semibold">
                  {fmtMoney(whopMrr)}
                </td>
              </tr>
              <tr>
                <td className="py-2 text-slate-600 dark:text-slate-400">
                  Whop Members Upgrading
                </td>
                <td className="py-2 text-right font-mono font-semibold">
                  {upgradesNeeded} ({upgradePct}%)
                </td>
              </tr>
              <tr>
                <td className="py-2 text-slate-600 dark:text-slate-400">
                  Extra High-Ticket Sales Needed
                </td>
                <td className="py-2 text-right font-mono font-semibold">
                  {extraHtSales}
                </td>
              </tr>
              <tr>
                <td className="py-2 text-slate-600 dark:text-slate-400">
                  Total Sales Needed ({callsPerDay} calls/day)
                </td>
                <td className="py-2 text-right font-mono font-semibold">
                  {totalHtSales} sales / {callsNeeded} calls
                </td>
              </tr>
              <tr>
                <td className="py-2 font-semibold text-slate-900 dark:text-slate-100">
                  DM Chats Needed This Month
                </td>
                <td className="py-2 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {convosNeeded}
                </td>
              </tr>
              <tr>
                <td className="py-2 font-semibold text-slate-900 dark:text-slate-100">
                  New Leads / DMs Needed Per Day
                </td>
                <td className="py-2 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {outreachPerDay}/day
                </td>
              </tr>
              <tr>
                <td className="py-2 text-slate-600 dark:text-slate-400">
                  Target 6-Month Client Value
                </td>
                <td className="py-2 text-right font-mono font-semibold">
                  {fmtMoney(targetLtv)}
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>

      {/* LTV Multiplier Comparison */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Why Higher Client Value Wins (Same 8 Clients = Up to 4x More Cash)
          </h3>
          <span className="text-xs text-purple-600 dark:text-purple-400 font-medium">
            8 clients comparison
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {scenarios.map((sc) => {
            const revenue = sc.ltv * sc.clients;
            return (
              <div
                key={sc.label}
                className={`rounded-lg border p-4 ${
                  sc.highlight
                    ? 'border-emerald-500/50 bg-emerald-50/40 dark:bg-emerald-950/15'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0d1018]'
                }`}
              >
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {sc.label}
                </div>
                <div
                  className={`mt-1.5 font-mono text-2xl font-bold ${
                    sc.highlight
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {fmtMoney(revenue)}
                </div>
                <div className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                  {sc.clients} clients x {fmtMoney(sc.ltv)} LTV
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
