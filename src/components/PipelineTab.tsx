import React from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import {
  AppState,
  DM_FLOW_STEPS,
  DM_SCRIPTS,
  LeadStage,
  PIPELINE_COLUMNS,
} from '../types';
import { fmtMoney, fmtPct } from '../utils/metrics';

interface PipelineTabProps {
  state: AppState;
  onOpenAddLead: () => void;
  onToggleStep: (leadId: string, stepId: string) => void;
  onMoveStage: (leadId: string, stage: LeadStage) => void;
  onUpdateLostReason: (leadId: string, reason: string) => void;
  onDeleteLead: (leadId: string) => void;
  onCopyScript: (body: string, title: string) => void;
}

export const PipelineTab: React.FC<PipelineTabProps> = ({
  state,
  onOpenAddLead,
  onToggleStep,
  onMoveStage,
  onUpdateLostReason,
  onDeleteLead,
  onCopyScript,
}) => {
  const wonHt = state.leads.filter((l) => l.stage === 'won_ht');
  const wonWhop = state.leads.filter((l) => l.stage === 'won_whop');
  const won = [...wonHt, ...wonWhop];
  const ghosted = state.leads.filter((l) => l.stage === 'ghosted');
  const openLeads = state.leads.filter(
    (l) => l.stage === 'rapport' || l.stage === 'freebies' || l.stage === 'pitched'
  );

  const totalLeads = state.leads.length;
  const lifetimeWinRatePct = totalLeads > 0 ? (won.length / totalLeads) * 100 : 0;
  const decidedCount = won.length + ghosted.length;
  const decidedWinRatePct =
    decidedCount > 0 ? (won.length / decidedCount) * 100 : 0;
  const wonValue = won.reduce((acc, l) => acc + (Number(l.value) || 0), 0);

  const wonCasualPct =
    won.length > 0
      ? Math.round(
          (won.filter((l) => (l.steps || []).includes('casual_opener')).length /
            won.length) *
            100
        )
      : 100;
  const wonFreebiePct =
    won.length > 0
      ? Math.round(
          (won.filter(
            (l) =>
              (l.steps || []).includes('three_freebies') ||
              (l.steps || []).includes('dropped_sauce')
          ).length /
            won.length) *
            100
        )
      : 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            DM Pipeline
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Move each person from first DM chat to free guide, booked call, and paid client.
          </p>
        </div>
        <button
          onClick={onOpenAddLead}
          className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Lead
        </button>
      </div>

      {/* Simple 3-Metric Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active DM Chats
          </div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100">
            {openLeads.length}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {ghosted.length} ghosted
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Won Deals
          </div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {won.length}
            <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
              ({decidedCount > 0 ? fmtPct(decidedWinRatePct) : fmtPct(lifetimeWinRatePct)} win rate)
            </span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {wonHt.length} High-Ticket · {wonWhop.length} Whop
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Won Deal Value
          </div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100">
            {fmtMoney(wonValue)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {wonCasualPct}% started with casual opener · {wonFreebiePct}% got freebies
          </div>
        </div>
      </section>

      {/* 6-Column Kanban */}
      <div className="grid grid-flow-col auto-cols-[minmax(245px,1fr)] gap-3 overflow-x-auto pb-2">
        {PIPELINE_COLUMNS.map((col) => {
          const cards = state.leads.filter((l) => l.stage === col.key);
          return (
            <div
              key={col.key}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] p-3 min-h-[400px] flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {col.title}
                </h3>
                <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {cards.length}
                </span>
              </div>

              {cards.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-600">
                  No leads in stage
                </div>
              ) : (
                cards.map((lead) => (
                  <div
                    key={lead.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151a26] p-3 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                          {lead.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {lead.source}
                        </div>
                      </div>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {fmtMoney(lead.value)}
                      </span>
                    </div>

                    <div className="text-[11.5px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0d1018] px-2.5 py-1.5 rounded-md">
                      {lead.opener}
                    </div>

                    {lead.stage === 'ghosted' && (
                      <div>
                        <input
                          type="text"
                          value={lead.lostReason}
                          onChange={(e) =>
                            onUpdateLostReason(lead.id, e.target.value)
                          }
                          placeholder="Why did they ghost?"
                          className="w-full rounded border border-red-500/30 bg-red-500/5 px-2 py-1 text-[11px] text-red-600 dark:text-red-400 placeholder:text-red-400/60 focus:outline-none"
                        />
                      </div>
                    )}

                    {/* 7 Clickable Miro Flow Steps */}
                    <div className="flex flex-wrap gap-1">
                      {DM_FLOW_STEPS.map((st) => {
                        const done = (lead.steps || []).includes(st.id);
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => onToggleStep(lead.id, st.id)}
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] border transition-colors cursor-pointer ${
                              done
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/40 font-semibold'
                                : 'bg-slate-50 dark:bg-[#0d1018] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                          >
                            {done && <Check className="w-2.5 h-2.5" />}
                            {st.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                      <select
                        value={lead.stage}
                        onChange={(e) =>
                          onMoveStage(lead.id, e.target.value as LeadStage)
                        }
                        className="flex-1 h-7 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0d1018] px-1.5 text-[11px] text-slate-700 dark:text-slate-200 focus:outline-none"
                        aria-label={`Move ${lead.name} stage`}
                      >
                        {PIPELINE_COLUMNS.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onDeleteLead(lead.id)}
                        className="p-1.5 rounded text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                        aria-label={`Delete lead ${lead.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>

      {/* Ready-to-Copy DM Scripts */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
          Copy-Paste DM Scripts
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {DM_SCRIPTS.map((script) => (
            <div
              key={script.title}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {script.title}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {script.body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCopyScript(script.body, script.title)}
                className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151a26] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Script
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
