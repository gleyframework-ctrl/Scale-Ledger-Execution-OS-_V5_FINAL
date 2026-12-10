import React from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { AppState, BottleneckDiagnosis, ComputedMetrics, TabId } from '../types';
import {
  computePredictiveBenchmarks,
  fmtMoney,
  fmtPct,
} from '../utils/metrics';
import { DailyGoalsSection, TodayEodMetricField } from './DailyGoalsSection';
import { RevenueInsightsSection } from './RevenueInsightsSection';
import { KpiPerformanceHistorySection } from './KpiPerformanceHistorySection';

interface CommandTabProps {
  state: AppState;
  windowDays: number;
  onChangeWindow: (days: number) => void;
  metrics: ComputedMetrics;
  diagnosis: BottleneckDiagnosis;
  onSwitchTab: (tab: TabId) => void;
  onOpenCoach: () => void;
  onUpgradeClient: (clientId: string) => void;
  onAdjustTodayMetric: (field: TodayEodMetricField, nextValue: number) => void;
}

export const CommandTab: React.FC<CommandTabProps> = ({
  state,
  windowDays,
  onChangeWindow,
  metrics: m,
  diagnosis: diag,
  onSwitchTab,
  onOpenCoach,
  onUpgradeClient,
  onAdjustTodayMetric,
}) => {
  const s = state.settings;
  const goal = Math.max(1, Number(s.monthlyGoal) || 50000);
  const pct = Math.min(100, (m.totalMonthlyCash / goal) * 100);
  const predictive = computePredictiveBenchmarks(state, m);

  const kpis: {
    label: string;
    val: string;
    target: string;
    status: 'pass' | 'warn' | 'fail';
    sub: string;
  }[] = [
    {
      label: '1. New Leads / Day',
      val: `${m.avgIcpPerDay.toFixed(1)}/d`,
      target: `${s.targetIcpPerDay}/d`,
      status:
        m.avgIcpPerDay >= s.targetIcpPerDay
          ? 'pass'
          : m.avgIcpPerDay >= s.targetIcpPerDay * 0.7
            ? 'warn'
            : 'fail',
      sub: `${m.icpIn} total`,
    },
    {
      label: '2. DMs Sent / Day',
      val: `${m.avgOutreachPerDay.toFixed(1)}/d`,
      target: `${s.targetOutreachPerDay}/d`,
      status:
        m.avgOutreachPerDay >= s.targetOutreachPerDay
          ? 'pass'
          : m.avgOutreachPerDay >= 20
            ? 'warn'
            : 'fail',
      sub: `${m.outreach} DMs`,
    },
    {
      label: '3. DM → Call %',
      val: fmtPct(m.convoToBookPct),
      target: `${s.targetConvoToBookPct}%+`,
      status:
        m.convoToBookPct >= s.targetConvoToBookPct
          ? 'pass'
          : m.convoToBookPct >= 3.5
            ? 'warn'
            : 'fail',
      sub: `${m.booked} booked`,
    },
    {
      label: '4. Call Show-Up %',
      val: fmtPct(m.showRatePct),
      target: `${s.targetShowRatePct}%`,
      status:
        m.showRatePct >= s.targetShowRatePct
          ? 'pass'
          : m.showRatePct >= 70
            ? 'warn'
            : 'fail',
      sub: `${m.showed}/${m.booked} showed`,
    },
    {
      label: '5. Offer Made %',
      val: fmtPct(m.offerRatePct),
      target: `${s.targetOfferRatePct}%`,
      status:
        m.offerRatePct >= s.targetOfferRatePct
          ? 'pass'
          : m.offerRatePct >= 55
            ? 'warn'
            : 'fail',
      sub: `${m.offered}/${m.showed} pitched`,
    },
    {
      label: '6. Call Close %',
      val: fmtPct(m.closeRatePct),
      target: `${s.targetCloseRatePct}%`,
      status:
        m.closeRatePct >= s.targetCloseRatePct
          ? 'pass'
          : m.closeRatePct >= 35
            ? 'warn'
            : 'fail',
      sub: `${m.closed} closed`,
    },
    {
      label: '7. Cash Collected %',
      val: fmtPct(m.upfrontCashPct),
      target: `${s.targetUpfrontCashPct}%+`,
      status:
        m.upfrontCashPct >= s.targetUpfrontCashPct
          ? 'pass'
          : m.upfrontCashPct >= 50
            ? 'warn'
            : 'fail',
      sub: `${fmtMoney(m.cash)} / ${fmtMoney(m.rev)}`,
    },
    {
      label: '8. Avg Client Value',
      val: fmtMoney(m.avgHtLtv),
      target: `${fmtMoney(s.targetLtv)}+`,
      status:
        m.avgHtLtv >= s.targetLtv
          ? 'pass'
          : m.avgHtLtv >= 4000
            ? 'warn'
            : 'fail',
      sub: `${m.htCount} high-ticket`,
    },
    {
      label: '9. Whop → HT Upgrade %',
      val: fmtPct(m.upsellPct),
      target: `${s.targetUpsellPct}%+`,
      status: m.upsellPct >= s.targetUpsellPct ? 'pass' : 'warn',
      sub: 'Upgraded clients',
    },
    {
      label: '10. Add-On Sales %',
      val: fmtPct(m.crossSellPct),
      target: `${s.targetCrossSellPct}%+`,
      status: m.crossSellPct >= s.targetCrossSellPct ? 'pass' : 'warn',
      sub: 'Extra offers bought',
    },
  ];

  const activeClients = state.clients.filter((c) => c.status === 'active');
  const totalScore = (scores: number[]) =>
    (scores || []).reduce((a, b) => a + b, 0);

  const hotWhop = activeClients.filter(
    (c) => c.tier === 'Low-Ticket Whop' && totalScore(c.scores) >= 14
  );
  const openLeads = state.leads.filter((l) =>
    ['rapport', 'freebies', 'pitched'].includes(l.stage)
  );

  const windowLabel = windowDays >= 9000 ? 'All Time' : `Last ${windowDays} Days`;

  return (
    <div className="space-y-6">
      {/* Simple Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            Your Business at a Glance
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            See your money goal, today&apos;s checklist, and the single #1 thing to fix right now.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={windowDays}
            onChange={(e) => onChangeWindow(Number(e.target.value))}
            className="h-10 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            aria-label="Select time window"
          >
            <option value={7}>Last 7 Days</option>
            <option value={14}>Last 14 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={9999}>All Time</option>
          </select>
          <button
            type="button"
            onClick={onOpenCoach}
            className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ask Advisor
          </button>
          <button
            type="button"
            onClick={() => onSwitchTab('daily')}
            className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Log Today&apos;s Numbers
          </button>
        </div>
      </div>

      {/* 1. Monthly Money & Pace Hero */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Cash Collected vs. Monthly Goal
              </h3>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  predictive.overallStatus === 'On Pace'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : predictive.overallStatus === 'Closing Gap'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-red-600 dark:text-red-400'
                }`}
              >
                {predictive.overallStatus === 'On Pace' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : predictive.overallStatus === 'Closing Gap' ? (
                  <AlertTriangle className="w-3.5 h-3.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                {predictive.overallStatus}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {fmtMoney(m.whopMrr)}/mo recurring + {fmtMoney(m.cash)} new cash ({windowLabel}) · Projected pace:{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                {fmtMoney(predictive.projectedMonthlyCash)}/mo
              </span>
            </p>
          </div>
          <div className="text-right font-mono tabular-nums">
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {fmtMoney(m.totalMonthlyCash)}
            </span>
            <span className="ml-2 text-sm text-slate-500 dark:text-slate-400">
              / {fmtMoney(goal)} ({pct.toFixed(0)}%)
            </span>
          </div>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Monthly Memberships
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-slate-100">
              {fmtMoney(m.whopMrr)}/mo
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {m.whopCount} active members
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Cash Collected
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-slate-100">
              {fmtMoney(m.cash)}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {windowLabel}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Total Deal Value
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-slate-100">
              {fmtMoney(m.rev)}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Cash + payment plans
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Deals Closed
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-slate-100">
              {m.closed}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              From {m.showed} calls ({fmtPct(m.closeRatePct)} close)
            </div>
          </div>
        </div>
      </section>

      {/* 2. Today's Interactive Checklist */}
      <DailyGoalsSection
        state={state}
        onAdjustTodayMetric={onAdjustTodayMetric}
        onSwitchTab={onSwitchTab}
      />

      {/* 3. What to Fix Right Now */}
      <section
        className={`rounded-xl border p-5 ${
          diag.healthy
            ? 'border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/15'
            : 'border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/15'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div
              className={`text-xs font-semibold ${
                diag.healthy
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {diag.healthy ? 'All Systems Green' : 'Your #1 Bottleneck Right Now'}
            </div>
            <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-50">
              {diag.title}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {diag.why}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSwitchTab(diag.tab)}
            className="h-9 px-3.5 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            Fix This Now
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-200/70 dark:border-slate-800/70">
          {diag.actions.map((act, i) => (
            <div key={i} className="text-sm text-slate-700 dark:text-slate-300">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                Step {i + 1}:
              </span>{' '}
              {act}
            </div>
          ))}
        </div>
      </section>

      {/* 4. The 10 Key Numbers */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            The 10 Key Numbers ({windowLabel})
          </h3>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Green = On Track · Yellow = Close · Red = Needs Fix
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {kpis.map((k) => {
            const statusConfig =
              k.status === 'pass'
                ? {
                    label: 'On Track',
                    cls: 'text-emerald-600 dark:text-emerald-400',
                    Icon: CheckCircle2,
                  }
                : k.status === 'warn'
                  ? {
                      label: 'Close',
                      cls: 'text-amber-600 dark:text-amber-400',
                      Icon: AlertTriangle,
                    }
                  : {
                      label: 'Needs Fix',
                      cls: 'text-red-600 dark:text-red-400',
                      Icon: XCircle,
                    };
            const StatusIcon = statusConfig.Icon;

            return (
              <div
                key={k.label}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] p-3.5 flex flex-col justify-between"
              >
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400 leading-snug">
                  {k.label}
                </span>
                <div className="my-2 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-50">
                  {k.val}
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    Goal {k.target}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${statusConfig.cls}`}
                  >
                    <StatusIcon className="w-3.5 h-3.5" />
                    {statusConfig.label}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-500">
                  {k.sub}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. AI Revenue Tweaks */}
      <RevenueInsightsSection
        state={state}
        windowDays={windowDays}
        metrics={m}
        onSwitchTab={onSwitchTab}
      />

      {/* 6. KPI Performance History (Recharts, windowDays-aware) */}
      <KpiPerformanceHistorySection
        state={state}
        windowDays={windowDays}
        onChangeWindow={onChangeWindow}
        onSwitchTab={onSwitchTab}
      />

      {/* 7. Today's Fast Wins (Upgrades & Follow-Ups) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Members Ready to Upgrade
            </h3>
            <button
              type="button"
              onClick={() => onSwitchTab('clients')}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              View Clients
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Low-ticket members scoring 14+/20. Invite them to a quick 10-minute upgrade call:
          </p>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
            {hotWhop.length === 0 ? (
              <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
                No members at 14+/20 yet. Score active members in Clients.
              </p>
            ) : (
              hotWhop.map((c) => (
                <div
                  key={c.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {c.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Score {totalScore(c.scores)}/20 · Paid {fmtMoney(c.cash)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpgradeClient(c.id)}
                    className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Upgrade
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              DM Follow-Ups Due
            </h3>
            <button
              type="button"
              onClick={() => onSwitchTab('pipeline')}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Open Pipeline
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Active DM chats waiting for their next message or call invite:
          </p>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
            {openLeads.length === 0 ? (
              <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
                All active DM leads are followed up.
              </p>
            ) : (
              openLeads.slice(0, 4).map((l) => (
                <div
                  key={l.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {l.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {l.opener} ({(l.steps || []).length}/7 steps)
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                    {fmtMoney(l.value)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
