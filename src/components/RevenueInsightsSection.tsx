import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { AppState, ComputedMetrics, TabId } from '../types';

export interface RevenueTweak {
  title: string;
  targetMetric: string;
  expectedImpact: string;
  actionSteps: string;
  priority: 'High' | 'Medium';
  recommendedTab: TabId;
}

export interface RevenueInsightsResult {
  summary: string;
  confidenceNote: string;
  tweaks: RevenueTweak[];
  generatedAt: string;
}

interface RevenueInsightsSectionProps {
  state: AppState;
  windowDays: number;
  metrics: ComputedMetrics;
  onSwitchTab: (tab: TabId) => void;
}

export const RevenueInsightsSection: React.FC<RevenueInsightsSectionProps> = ({
  state,
  windowDays,
  metrics: m,
  onSwitchTab,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RevenueInsightsResult | null>(null);

  const handleAnalyze = async () => {
    setLoading(true);
    setError(null);

    try {
      const sortedRecentLogs = [...state.eodLogs]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-14)
        .map((l) => ({
          date: l.date,
          icpIn: l.icpIn,
          outreach: l.outreach,
          convos: l.convos,
          whopJoins: l.whopJoins,
          booked: l.booked,
          qualifiedCalls: l.qualifiedCalls ?? null,
          showed: l.showed,
          offered: l.offered,
          closed: l.closed,
          cash: l.cash,
          rev: l.rev,
          adSpend: l.adSpend ?? 0,
        }));

      const activeClients = state.clients.filter((c) => c.status === 'active');
      const whopUpgradeReady = activeClients.filter(
        (c) =>
          c.tier === 'Low-Ticket Whop' &&
          (c.scores || []).reduce((a, b) => a + b, 0) >= 14
      ).length;
      const openLeads = state.leads.filter((l) =>
        ['rapport', 'freebies', 'pitched'].includes(l.stage)
      ).length;

      const response = await fetch('/api/revenue-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          windowDays,
          targets: {
            monthlyGoal: state.settings.monthlyGoal,
            targetIcpPerDay: state.settings.targetIcpPerDay,
            targetOutreachPerDay: state.settings.targetOutreachPerDay,
            targetConvoToBookPct: state.settings.targetConvoToBookPct,
            targetShowRatePct: state.settings.targetShowRatePct,
            targetOfferRatePct: state.settings.targetOfferRatePct,
            targetCloseRatePct: state.settings.targetCloseRatePct,
            targetUpfrontCashPct: state.settings.targetUpfrontCashPct,
            targetLtv: state.settings.targetLtv,
          },
          metrics: {
            daysLogged: m.daysLogged,
            totalMonthlyCash: m.totalMonthlyCash,
            whopMrr: m.whopMrr,
            cash: m.cash,
            rev: m.rev,
            avgIcpPerDay: Number(m.avgIcpPerDay.toFixed(1)),
            avgOutreachPerDay: Number(m.avgOutreachPerDay.toFixed(1)),
            convoToBookPct: Number(m.convoToBookPct.toFixed(1)),
            proposedToBookPct: Number(m.proposedToBookPct.toFixed(1)),
            qualifiedRatePct: Number(m.qualifiedRatePct.toFixed(1)),
            showRatePct: Number(m.showRatePct.toFixed(1)),
            offerRatePct: Number(m.offerRatePct.toFixed(1)),
            closeRatePct: Number(m.closeRatePct.toFixed(1)),
            upfrontCashPct: Number(m.upfrontCashPct.toFixed(1)),
            avgHtLtv: Math.round(m.avgHtLtv),
            upsellPct: Number(m.upsellPct.toFixed(1)),
            crossSellPct: Number(m.crossSellPct.toFixed(1)),
            adSpend: m.adSpend,
            adCashRoi: Number(m.adCashRoi.toFixed(2)),
            cashPerHour: Math.round(m.cashPerHour),
            contentDaysCount: m.contentDaysCount,
          },
          recentDailyTrend: sortedRecentLogs,
          pipelineSummary: {
            openLeads,
            whopUpgradeReady,
            whopCount: m.whopCount,
            htCount: m.htCount,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `Request failed (${response.status})`);
      }

      setResult({
        summary: data.summary,
        confidenceNote: data.confidenceNote,
        tweaks: data.tweaks || [],
        generatedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate revenue insights.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Revenue Insights
            </h3>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              · {windowDays >= 9000 ? 'All Time' : `Last ${windowDays} Days`}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Analyzes your live KPI trends and funnel ratios to recommend 3 actionable revenue tweaks.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading}
          className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Analyzing Trends...
            </>
          ) : result ? (
            <>
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Insights
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              Generate 3 Tweaks
            </>
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading && !result && (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] p-4 space-y-2.5 animate-pulse"
            >
              <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      )}

      {!loading && !result && !error && (
        <div className="mt-4 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0d1018]/60 px-4 py-5 text-center">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Click <strong className="text-slate-800 dark:text-slate-200">Generate 3 Tweaks</strong> to analyze your current EOD trends, conversion rates, and pipeline readiness for tailored revenue recommendations.
          </p>
        </div>
      )}

      {result && (
        <div className="mt-4 space-y-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] px-4 py-3">
            <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {result.summary}
            </p>
            <div className="mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {result.confidenceNote} · Generated {result.generatedAt}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {result.tweaks.map((tweak, idx) => (
              <div
                key={`${tweak.title}-${idx}`}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-slate-500 dark:text-slate-400">
                      0{idx + 1} · {tweak.targetMetric}
                    </span>
                    <span
                      className={`font-sans font-semibold ${
                        tweak.priority === 'High'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-blue-600 dark:text-blue-400'
                      }`}
                    >
                      {tweak.priority} Priority
                    </span>
                  </div>

                  <h4 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    {tweak.title}
                  </h4>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tweak.actionSteps}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <span className="text-xs font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                    {tweak.expectedImpact}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSwitchTab(tweak.recommendedTab)}
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
