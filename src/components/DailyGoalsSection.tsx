import React from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { AppState, TabId } from '../types';
import { todayIso } from '../data/defaultState';

export type TodayEodMetricField =
  | 'outreach'
  | 'convos'
  | 'icpIn'
  | 'freebies'
  | 'booked';

interface DailyGoalsSectionProps {
  state: AppState;
  onAdjustTodayMetric: (field: TodayEodMetricField, nextValue: number) => void;
  onSwitchTab: (tab: TabId) => void;
}

export const DailyGoalsSection: React.FC<DailyGoalsSectionProps> = ({
  state,
  onAdjustTodayMetric,
  onSwitchTab,
}) => {
  const s = state.settings;
  const todayStr = todayIso();
  const todayLogs = state.eodLogs.filter((l) => l.date === todayStr);

  const sumToday = (field: TodayEodMetricField) =>
    todayLogs.reduce((acc, log) => acc + (Number(log[field]) || 0), 0);

  const outreachTarget = Math.max(1, Number(s.targetOutreachPerDay) || 30);
  const engagementTarget = Math.max(1, Number(s.targetEngagementPerDay) || 20);
  const icpTarget = Math.max(1, Number(s.targetIcpPerDay) || 15);
  const freebiesTarget = Math.max(5, Math.round(engagementTarget * 0.5));
  const bookedTarget = Math.max(1, Number(s.minDailyBooked) || 1);

  const checklist: {
    field: TodayEodMetricField;
    title: string;
    hint: string;
    current: number;
    target: number;
    step: number;
  }[] = [
    {
      field: 'outreach',
      title: 'Send DMs',
      hint: 'Friendly non-sales messages',
      current: sumToday('outreach'),
      target: outreachTarget,
      step: 5,
    },
    {
      field: 'convos',
      title: 'Reply & Chat',
      hint: 'Active DM conversations',
      current: sumToday('convos'),
      target: engagementTarget,
      step: 5,
    },
    {
      field: 'icpIn',
      title: 'Get New Leads',
      hint: 'Right-fit people from content',
      current: sumToday('icpIn'),
      target: icpTarget,
      step: 5,
    },
    {
      field: 'freebies',
      title: 'Send Free Guides',
      hint: 'Helpful resources before pitching',
      current: sumToday('freebies'),
      target: freebiesTarget,
      step: 1,
    },
    {
      field: 'booked',
      title: 'Book Sales Calls',
      hint: 'Booked calls on calendar',
      current: sumToday('booked'),
      target: bookedTarget,
      step: 1,
    },
  ];

  const completedCount = checklist.filter((item) => item.current >= item.target).length;
  const overallPct = Math.round(
    (checklist.reduce(
      (acc, item) => acc + Math.min(1, item.current / item.target),
      0
    ) /
      checklist.length) *
      100
  );

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Today&apos;s Checklist
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {completedCount}/{checklist.length} done · {overallPct}%
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Tap +1 or +5 as you work today ({todayStr}). Everything updates automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSwitchTab('settings')}
          className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
        >
          Edit Daily Targets
        </button>
      </div>

      {/* Overall Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 mb-4">
        <div
          className="h-full bg-emerald-500 transition-all duration-300"
          style={{ width: `${overallPct}%` }}
        />
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {checklist.map((item) => {
          const isDone = item.current >= item.target;
          const pct = Math.min(100, (item.current / item.target) * 100);
          const isClose = !isDone && pct >= 70;

          return (
            <div
              key={item.field}
              className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() =>
                    onAdjustTodayMetric(item.field, isDone ? 0 : item.target)
                  }
                  aria-label={
                    isDone ? `Uncheck ${item.title}` : `Complete ${item.title}`
                  }
                  className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isDone
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1018] hover:border-emerald-500'
                  }`}
                >
                  {isDone && <Check className="w-3.5 h-3.5" />}
                </button>

                <div className="min-w-0 flex-1">
                  <div
                    className={`text-sm font-semibold ${
                      isDone
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {item.hint}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 pl-9 sm:pl-0 shrink-0">
                <div className="w-32 sm:w-40">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.current} / {item.target}
                    </span>
                    <span
                      className={`font-sans font-semibold ${
                        isDone
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isClose
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isDone ? 'Done' : `${pct.toFixed(0)}%`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full transition-all duration-200 ${
                        isDone
                          ? 'bg-emerald-500'
                          : isClose
                            ? 'bg-amber-500'
                            : 'bg-blue-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onAdjustTodayMetric(
                        item.field,
                        Math.max(0, item.current - 1)
                      )
                    }
                    disabled={item.current === 0}
                    aria-label={`Decrease ${item.title}`}
                    className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1018] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAdjustTodayMetric(item.field, item.current + 1)
                    }
                    aria-label={`Add 1 to ${item.title}`}
                    className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1018] font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />1
                  </button>
                  {item.step > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        onAdjustTodayMetric(item.field, item.current + item.step)
                      }
                      aria-label={`Add ${item.step} to ${item.title}`}
                      className="h-8 px-2.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 inline-flex items-center gap-0.5 cursor-pointer"
                    >
                      +{item.step}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
