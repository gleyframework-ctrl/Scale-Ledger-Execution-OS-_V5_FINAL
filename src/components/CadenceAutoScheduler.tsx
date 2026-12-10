import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  Check,
  Clock,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AppState,
  BottleneckDiagnosis,
  ComputedMetrics,
  TimeBlockItem,
  WEEK_DAYS,
  WeekDayKey,
} from '../types';
import { build10KpiRadialProgress, fmtMoney } from '../utils/metrics';

export interface SuggestedAuditAssignment {
  taskId: string;
  taskTitle: string;
  recommendedDay: WeekDayKey;
  reason: string;
}

export interface SuggestedDeepWorkBlock {
  day: WeekDayKey;
  startTime: string;
  endTime: string;
  title: string;
  focus: string;
  reason: string;
}

export interface AutoScheduleResult {
  strategySummary: string;
  auditAssignments: SuggestedAuditAssignment[];
  deepWorkBlocks: SuggestedDeepWorkBlock[];
  generatedAt: string;
}

interface CadenceAutoSchedulerProps {
  state: AppState;
  metrics: ComputedMetrics;
  diagnosis: BottleneckDiagnosis;
  onMoveAuditTaskDay: (id: string, day?: WeekDayKey) => void;
  onApplyFullSchedule: (
    assignments: { taskId: string; day: WeekDayKey }[],
    blocks: Omit<TimeBlockItem, 'id' | 'done'>[]
  ) => void;
  onAddTimeBlock: (block: Omit<TimeBlockItem, 'id' | 'done'>) => void;
}

const JS_WEEKDAYS: WeekDayKey[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function nextIsoDateForWeekday(targetDay: WeekDayKey): string {
  const now = new Date();
  const targetIdx = JS_WEEKDAYS.indexOf(targetDay);
  if (targetIdx === -1) return now.toISOString().slice(0, 10);
  const diff = (targetIdx - now.getDay() + 7) % 7;
  const d = new Date(now);
  d.setDate(now.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

export const CadenceAutoScheduler: React.FC<CadenceAutoSchedulerProps> = ({
  state,
  metrics: m,
  diagnosis: diag,
  onMoveAuditTaskDay,
  onApplyFullSchedule,
  onAddTimeBlock,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AutoScheduleResult | null>(null);
  const [appliedBlockKeys, setAppliedBlockKeys] = useState<Record<string, boolean>>(
    {}
  );
  const [fullApplied, setFullApplied] = useState(false);

  const radial = build10KpiRadialProgress(state, m, 'window');
  const goal = Math.max(1, Number(state.settings.monthlyGoal) || 50000);
  const goalPct = Math.round((m.totalMonthlyCash / goal) * 100);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setFullApplied(false);
    setAppliedBlockKeys({});

    try {
      const now = new Date();
      const todayDate = now.toISOString().slice(0, 10);
      const todayWeekday = JS_WEEKDAYS[now.getDay()];

      const response = await fetch('/api/auto-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          todayDate,
          todayWeekday,
          weeklyCadenceDays: WEEK_DAYS,
          auditTasks: state.auditTasks.map((t) => ({
            id: t.id,
            task: t.task,
            action: t.action,
            done: t.done,
            day: t.day || 'Unscheduled',
          })),
          existingTimeBlocks: (state.timeBlocks || [])
            .filter((b) => b.date === todayDate)
            .map((b) => ({
              startTime: b.startTime,
              endTime: b.endTime,
              title: b.title,
              focus: b.focus,
              done: b.done,
            })),
          goalProgress: {
            monthlyGoal: goal,
            totalMonthlyCash: m.totalMonthlyCash,
            goalPct,
            overallKpiPct: radial.overallPct,
            onTargetKpis: `${radial.onTargetCount}/10`,
            bottleneckStage: diag.stage,
            bottleneckTitle: diag.title,
            avgIcpPerDay: Number(m.avgIcpPerDay.toFixed(1)),
            targetIcpPerDay: state.settings.targetIcpPerDay,
            avgOutreachPerDay: Number(m.avgOutreachPerDay.toFixed(1)),
            targetOutreachPerDay: state.settings.targetOutreachPerDay,
            convoToBookPct: Number(m.convoToBookPct.toFixed(1)),
            targetConvoToBookPct: state.settings.targetConvoToBookPct,
            showRatePct: Number(m.showRatePct.toFixed(1)),
            closeRatePct: Number(m.closeRatePct.toFixed(1)),
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `Request failed (${response.status})`);
      }

      setResult({
        strategySummary: data.strategySummary || '',
        auditAssignments: data.auditAssignments || [],
        deepWorkBlocks: data.deepWorkBlocks || [],
        generatedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to generate optimized weekly schedule.'
      );
    } finally {
      setLoading(false);
    }
  };

  const blockKey = (b: SuggestedDeepWorkBlock, idx: number) =>
    `${b.day}-${b.startTime}-${b.title}-${idx}`;

  const handleAddSingleBlock = (b: SuggestedDeepWorkBlock, idx: number) => {
    const key = blockKey(b, idx);
    if (appliedBlockKeys[key]) return;
    onAddTimeBlock({
      date: nextIsoDateForWeekday(b.day),
      startTime: b.startTime,
      endTime: b.endTime,
      title: b.title,
      focus: b.focus,
    });
    setAppliedBlockKeys((prev) => ({ ...prev, [key]: true }));
  };

  const handleApplyAll = () => {
    if (!result) return;
    const assignments = result.auditAssignments.map((a) => ({
      taskId: a.taskId,
      day: a.recommendedDay,
    }));

    const blocksToAdd: Omit<TimeBlockItem, 'id' | 'done'>[] = [];
    const nextApplied: Record<string, boolean> = { ...appliedBlockKeys };

    result.deepWorkBlocks.forEach((b, idx) => {
      const key = blockKey(b, idx);
      if (!nextApplied[key]) {
        blocksToAdd.push({
          date: nextIsoDateForWeekday(b.day),
          startTime: b.startTime,
          endTime: b.endTime,
          title: b.title,
          focus: b.focus,
        });
        nextApplied[key] = true;
      }
    });

    onApplyFullSchedule(assignments, blocksToAdd);
    setAppliedBlockKeys(nextApplied);
    setFullApplied(true);
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              AI Weekly Auto-Scheduler
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Goal {fmtMoney(m.totalMonthlyCash)} / {fmtMoney(goal)} ({goalPct}%) ·{' '}
              {radial.overallPct}% KPI Avg
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Analyzes your pending audit tasks, weekly day themes, and goal bottlenecks to propose a balanced week of audit tasks and deep work blocks.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Optimizing Week...
            </>
          ) : result ? (
            <>
              <RefreshCw className="w-3.5 h-3.5" />
              Auto-Scheduler (Refresh)
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              Auto-Scheduler
            </>
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading && !result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] p-4 space-y-2.5 animate-pulse"
            >
              <div className="h-3.5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      )}

      {result && (
        <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          {/* Strategy Summary & Master Apply */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {result.strategySummary}
              </p>
              <div className="mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Generated {result.generatedAt} · Primary focus: {diag.stage}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleApplyAll}
                disabled={fullApplied}
                className="h-9 px-3.5 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:opacity-90 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-default"
              >
                {fullApplied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Schedule Applied
                  </>
                ) : (
                  <>
                    <CalendarCheck className="w-3.5 h-3.5" />
                    Apply Full Calendar Layout
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setResult(null)}
                aria-label="Dismiss schedule suggestion"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Suggested Audit Task Placements */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Optimized Audit Task Placements
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {result.auditAssignments.length} tasks
                </span>
              </div>

              {result.auditAssignments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                  No pending audit tasks to rebalance.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80">
                  {result.auditAssignments.map((item) => {
                    const currentTask = state.auditTasks.find(
                      (t) => t.id === item.taskId
                    );
                    const alreadyThere =
                      currentTask?.day === item.recommendedDay;
                    return (
                      <div
                        key={item.taskId}
                        className="py-2.5 flex items-start justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {currentTask?.task || item.taskTitle}
                          </div>
                          <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                            <span className="font-mono">
                              {currentTask?.day || 'Unscheduled'}
                            </span>{' '}
                            <ArrowRight className="w-3 h-3 inline mx-0.5" />{' '}
                            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                              {item.recommendedDay}
                            </span>{' '}
                            · {item.reason}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onMoveAuditTaskDay(item.taskId, item.recommendedDay)
                          }
                          disabled={alreadyThere}
                          className={`h-7 px-2.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                            alreadyThere
                              ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                              : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {alreadyThere ? 'Assigned' : `Move to ${item.recommendedDay.slice(0, 3)}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Suggested Deep Work & Execution Blocks */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Recommended Deep Work &amp; Focus Blocks
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {result.deepWorkBlocks.length} blocks
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80">
                {result.deepWorkBlocks.map((b, idx) => {
                  const key = blockKey(b, idx);
                  const added = Boolean(appliedBlockKeys[key]);
                  const isoDate = nextIsoDateForWeekday(b.day);
                  return (
                    <div
                      key={key}
                      className="py-2.5 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {b.title}
                        </div>
                        <div className="mt-0.5 font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-1.5">
                          <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>
                            {b.day.slice(0, 3)} ({isoDate})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {b.startTime}–{b.endTime}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans font-semibold text-blue-600 dark:text-blue-400">
                            {b.focus}
                          </span>
                        </div>
                        <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                          {b.reason}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddSingleBlock(b, idx)}
                        disabled={added}
                        className={`h-7 px-2.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                          added
                            ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                            : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {added ? 'Added' : 'Add Slot'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
