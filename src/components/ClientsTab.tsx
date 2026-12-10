import React from 'react';
import { AlertTriangle, Check, Plus, Sparkles, Trash2 } from 'lucide-react';
import { AppState, ONBOARDING_STEPS, SCORE_PILLARS } from '../types';
import { fmtMoney } from '../utils/metrics';

interface ClientsTabProps {
  state: AppState;
  onOpenAddClient: () => void;
  onToggleScore: (clientId: string, idx: number) => void;
  onToggleOnboarding: (clientId: string, idx: number) => void;
  onToggleCrossSell: (clientId: string) => void;
  onUpdateSentiment: (clientId: string, sentiment: number) => void;
  onUpgradeClient: (clientId: string) => void;
  onOpenExitInterview: (clientId: string) => void;
  onDeleteClient: (clientId: string) => void;
}

export const ClientsTab: React.FC<ClientsTabProps> = ({
  state,
  onOpenAddClient,
  onToggleScore,
  onToggleOnboarding,
  onToggleCrossSell,
  onUpdateSentiment,
  onUpgradeClient,
  onOpenExitInterview,
  onDeleteClient,
}) => {
  const active = state.clients.filter((c) => c.status === 'active');
  const totalScore = (scores: number[]) =>
    (scores || []).reduce((a, b) => a + b, 0);

  const whopCount = active.filter((c) => c.tier === 'Low-Ticket Whop').length;
  const htCount = active.filter((c) => c.tier !== 'Low-Ticket Whop').length;
  const hotCount = active.filter((c) => totalScore(c.scores) >= 14).length;
  const avgLtv =
    active.length > 0
      ? active.reduce((a, c) => a + (Number(c.ltv) || 0), 0) / active.length
      : 0;

  const atRiskClients = active.filter(
    (c) => Math.min(5, Math.max(1, Number(c.sentiment) || 4)) <= 2
  );
  const readyToUpgrade = active.filter(
    (c) => c.tier === 'Low-Ticket Whop' && totalScore(c.scores) >= 14
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            Clients
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track happiness, check off onboarding steps, and upgrade top Whop members (14+/20) to High-Ticket.
          </p>
        </div>
        <button
          onClick={onOpenAddClient}
          className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Client
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Whop Members
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100">
            {whopCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            High-Ticket Clients
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100">
            {htCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Hot Score (14+/20)
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {hotCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Avg Client Value
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100">
            {fmtMoney(avgLtv)}
          </div>
        </div>
      </div>

      {/* Client Watchlist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              Needs Attention (Low Mood)
            </h3>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {atRiskClients.length} at risk
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Clients rated 1 or 2 out of 5. Check in with them today before they cancel:
          </p>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
            {atRiskClients.length === 0 ? (
              <p className="py-4 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                All clients are rated 3/5 or higher. No one is at risk right now.
              </p>
            ) : (
              atRiskClients.map((c) => {
                const sent = Math.min(5, Math.max(1, Number(c.sentiment) || 4));
                return (
                  <div
                    key={c.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {c.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {c.tier} · Mood {sent}/5
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => onUpdateSentiment(c.id, val)}
                          className={`w-6 h-6 rounded border font-mono text-[11px] font-semibold cursor-pointer ${
                            sent === val
                              ? 'border-red-500 bg-red-500/15 text-red-700 dark:text-red-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-emerald-500'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => onOpenExitInterview(c.id)}
                        className="ml-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Churn
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
              Ready to Upgrade (14+/20 Score)
            </h3>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {readyToUpgrade.length} ready
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Active Whop members getting great results—invite them to High-Ticket:
          </p>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
            {readyToUpgrade.length === 0 ? (
              <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
                No Whop members at 14+/20 yet. Click the 0–4 score boxes below to update scores.
              </p>
            ) : (
              readyToUpgrade.map((c) => (
                <div
                  key={c.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {c.name}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      Score {totalScore(c.scores)}/20 · Paid {fmtMoney(c.cash)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpgradeClient(c.id)}
                    className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Upgrade to HT
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Clients Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            All Active Clients
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Tap any 0–4 box to update score, or check off onboarding steps
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-[#0d1018] text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4">Client</th>
                <th className="py-2.5 px-3">Plan</th>
                <th className="py-2.5 px-3 text-right">Paid / Value</th>
                <th className="py-2.5 px-3">Score &amp; Mood</th>
                <th className="py-2.5 px-3">Onboarding Checklist</th>
                <th className="py-2.5 px-3">Upgrade</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {active.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No active members or clients yet. Add your first client above.
                  </td>
                </tr>
              ) : (
                active.map((c) => {
                  const scoreSum = totalScore(c.scores);
                  const hot = c.tier === 'Low-Ticket Whop' && scoreSum >= 14;
                  const caseStudy = c.tier !== 'Low-Ticket Whop' && scoreSum >= 15;
                  const onboardDone = (c.onboarding || []).filter(Boolean).length;

                  const tierTextColor =
                    c.tier === 'Low-Ticket Whop'
                      ? 'text-blue-600 dark:text-blue-400'
                      : c.tier === 'High-Ticket + Upsell'
                        ? 'text-purple-600 dark:text-purple-400'
                        : 'text-emerald-600 dark:text-emerald-400';

                  return (
                    <tr key={c.id} className="align-top">
                      <td className="py-3.5 px-4 max-w-[280px]">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {c.name}
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleCrossSell(c.id)}
                          className="mt-1 text-xs text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer text-left"
                        >
                          {c.cash > 0 ? 'Paid' : 'Pending'} ·{' '}
                          <span
                            className={
                              c.crossSold
                                ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                : ''
                            }
                          >
                            {c.crossSold ? 'Cross-sold (click to toggle)' : 'No cross-sell (click to add)'}
                          </span>
                        </button>

                        {/* Read-only Notes List */}
                        <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Notes
                          </div>
                          {!c.notes || c.notes.length === 0 ? (
                            <p className="text-[11px] text-slate-400 dark:text-slate-500">
                              No notes recorded
                            </p>
                          ) : (
                            <ul className="list-disc pl-4 space-y-0.5 text-xs text-slate-600 dark:text-slate-300">
                              {c.notes.map((note, idx) => (
                                <li key={idx}>{note}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </td>

                      <td className={`py-3.5 px-3 text-xs font-semibold ${tierTextColor}`}>
                        {c.tier}
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {fmtMoney(c.cash)}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          LTV {fmtMoney(c.ltv)}
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex flex-wrap gap-1 mb-1.5">
                          {(c.scores || [0, 0, 0, 0, 0]).map((sc, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => onToggleScore(c.id, i)}
                              title={`${SCORE_PILLARS[i]} (${sc}/4) — click to cycle`}
                              className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1018] hover:border-emerald-500 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer transition-colors"
                            >
                              {sc}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2 font-mono text-xs font-bold">
                          <span>{scoreSum}/20</span>
                          {hot && (
                            <span className="font-sans text-emerald-600 dark:text-emerald-400">
                              Hot Upgrade
                            </span>
                          )}
                          {caseStudy && (
                            <span className="font-sans text-purple-600 dark:text-purple-400">
                              Case Study
                            </span>
                          )}
                        </div>

                        {/* 1-5 Sentiment Score */}
                        {(() => {
                          const sent = Math.min(
                            5,
                            Math.max(1, Number(c.sentiment) || 4)
                          );
                          return (
                            <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                              <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                                <span className="text-slate-500 dark:text-slate-400 font-medium">
                                  Sentiment
                                </span>
                                <span
                                  className={`font-mono font-semibold ${
                                    sent <= 2
                                      ? 'text-red-600 dark:text-red-400'
                                      : sent === 3
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : 'text-emerald-600 dark:text-emerald-400'
                                  }`}
                                >
                                  {sent}/5 ·{' '}
                                  {sent <= 2
                                    ? 'At-Risk'
                                    : sent === 3
                                      ? 'Neutral'
                                      : 'Healthy'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((val) => (
                                  <button
                                    key={val}
                                    type="button"
                                    onClick={() => onUpdateSentiment(c.id, val)}
                                    title={`Set ${c.name} sentiment to ${val}/5`}
                                    className={`w-6 h-6 rounded border font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                                      sent === val
                                        ? val <= 2
                                          ? 'border-red-500 bg-red-500/15 text-red-700 dark:text-red-300'
                                          : val === 3
                                            ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                            : 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1018] text-slate-500 dark:text-slate-400 hover:border-emerald-500'
                                    }`}
                                  >
                                    {val}
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })()}
                      </td>

                      <td className="py-3.5 px-3 min-w-[230px]">
                        <div className="space-y-1">
                          {(c.onboarding || [false, false, false, false, false]).map(
                            (done, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => onToggleOnboarding(c.id, i)}
                                className="w-full flex items-center gap-2 text-left text-xs text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                              >
                                <span
                                  className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                    done
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'border-slate-300 dark:border-slate-700'
                                  }`}
                                >
                                  {done && <Check className="w-3 h-3" />}
                                </span>
                                <span className={done ? 'line-through opacity-60' : ''}>
                                  {ONBOARDING_STEPS[i]}
                                </span>
                              </button>
                            )
                          )}
                        </div>
                        <div className="mt-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {onboardDone}/5 complete
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-xs">
                        {c.tier === 'Low-Ticket Whop' ? (
                          <div className="space-y-1.5">
                            <div className="text-slate-500 dark:text-slate-400">
                              Tier 1 (Whop)
                            </div>
                            <button
                              type="button"
                              onClick={() => onUpgradeClient(c.id)}
                              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                            >
                              Upgrade to HT
                            </button>
                          </div>
                        ) : (
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            Ascended
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex flex-col items-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenExitInterview(c.id)}
                            className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            Churn
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteClient(c.id)}
                            className="p-1.5 rounded text-slate-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                            aria-label={`Delete ${c.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Exit Interview Log */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Why Clients Left (Exit Log)
          </h3>
          <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
            Fix root causes
          </span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {state.exitInterviews.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
              No churn interviews logged yet.
            </p>
          ) : (
            [...state.exitInterviews].reverse().map((ex) => (
              <div key={ex.id} className="py-3 text-sm">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {ex.name}{' '}
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                    ({ex.tier} · {ex.date})
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  <strong>Reason:</strong> {ex.reason}
                </div>
                <div className="mt-0.5 text-xs text-emerald-600 dark:text-emerald-400">
                  <strong>System fix shipped:</strong> {ex.fix}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
