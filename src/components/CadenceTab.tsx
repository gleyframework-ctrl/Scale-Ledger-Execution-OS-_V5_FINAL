import React, { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import {
  AppState,
  AuditTask,
  BottleneckDiagnosis,
  ComputedMetrics,
  TimeBlockItem,
  WEEK_DAYS,
  WeekDayKey,
  WEEKLY_CADENCE,
} from '../types';
import { WeeklySyncCalendar } from './WeeklySyncCalendar';
import { CadenceAutoScheduler } from './CadenceAutoScheduler';
import { DailyTimeBlockingSection } from './DailyTimeBlockingSection';
import { DailyHabitsSection } from './DailyHabitsSection';

interface CadenceTabProps {
  state: AppState;
  metrics: ComputedMetrics;
  diagnosis: BottleneckDiagnosis;
  onUpdateCompass: (mission: string, standards: string) => void;
  onAddAuditTask: (
    task: string,
    action: AuditTask['action'],
    day?: WeekDayKey
  ) => void;
  onMoveAuditTaskDay: (id: string, day?: WeekDayKey) => void;
  onToggleAuditTask: (id: string) => void;
  onDeleteAuditTask: (id: string) => void;
  onAddTimeBlock: (block: Omit<TimeBlockItem, 'id' | 'done'>) => void;
  onToggleTimeBlock: (id: string) => void;
  onDeleteTimeBlock: (id: string) => void;
  onToggleDailyHabit: (habitId: string) => void;
  onAddDailyHabit: (title: string, cue?: string) => void;
  onDeleteDailyHabit: (habitId: string) => void;
  onApplyAutoSchedule: (
    assignments: { taskId: string; day: WeekDayKey }[],
    blocks: Omit<TimeBlockItem, 'id' | 'done'>[]
  ) => void;
}

export const CadenceTab: React.FC<CadenceTabProps> = ({
  state,
  metrics,
  diagnosis,
  onUpdateCompass,
  onAddAuditTask,
  onMoveAuditTaskDay,
  onToggleAuditTask,
  onDeleteAuditTask,
  onAddTimeBlock,
  onToggleTimeBlock,
  onDeleteTimeBlock,
  onToggleDailyHabit,
  onAddDailyHabit,
  onDeleteDailyHabit,
  onApplyAutoSchedule,
}) => {
  const [taskName, setTaskName] = useState('');
  const [taskAction, setTaskAction] = useState<AuditTask['action']>(
    'Automate / Template'
  );
  const [taskDay, setTaskDay] = useState<WeekDayKey | ''>('Monday');

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskName.trim()) return;
    onAddAuditTask(taskName.trim(), taskAction, taskDay || undefined);
    setTaskName('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
          Weekly Plan &amp; Time Blocks
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Plan today&apos;s focus blocks, check off daily habits, and organize your week in one place.
        </p>
      </div>

      {/* Today's Time Blocks & Daily Habits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <DailyTimeBlockingSection
          state={state}
          onAddTimeBlock={onAddTimeBlock}
          onToggleTimeBlock={onToggleTimeBlock}
          onDeleteTimeBlock={onDeleteTimeBlock}
        />

        <DailyHabitsSection
          state={state}
          onToggleHabit={onToggleDailyHabit}
          onAddHabit={onAddDailyHabit}
          onDeleteHabit={onDeleteDailyHabit}
        />
      </div>

      {/* Gemini AI Auto-Scheduler */}
      <CadenceAutoScheduler
        state={state}
        metrics={metrics}
        diagnosis={diagnosis}
        onMoveAuditTaskDay={onMoveAuditTaskDay}
        onApplyFullSchedule={onApplyAutoSchedule}
        onAddTimeBlock={onAddTimeBlock}
      />

      {/* Weekly Drag-and-Drop Calendar */}
      <WeeklySyncCalendar
        tasks={state.auditTasks}
        onMoveTaskDay={onMoveAuditTaskDay}
        onToggleTask={onToggleAuditTask}
        onDeleteTask={onDeleteAuditTask}
      />

      {/* 5-Day Focus Guide */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {WEEKLY_CADENCE.map((c) => (
          <section
            key={c.day}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {c.day} · {c.title}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
              {c.tasks.map((t, idx) => (
                <li key={idx}>{t}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {/* Mission & Task Cleanup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Your Mission &amp; Standards
          </h3>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Why You&apos;re Building This
            </label>
            <textarea
              rows={2}
              value={state.compass.mission}
              onChange={(e) =>
                onUpdateCompass(e.target.value, state.compass.standards)
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Daily Non-Negotiables
            </label>
            <textarea
              rows={3}
              value={state.compass.standards}
              onChange={(e) =>
                onUpdateCompass(state.compass.mission, e.target.value)
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Busywork to Automate, Outsource, or Drop
            </h3>
            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
              Save your time
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            List low-value tasks so you can automate or hand them off and focus on content and closing.
          </p>

          <form onSubmit={handleAddTask} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
              placeholder="Task (e.g., Manually cutting raw video pauses)"
              className="flex-1 min-w-[180px] h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              required
            />
            <select
              value={taskAction}
              onChange={(e) =>
                setTaskAction(e.target.value as AuditTask['action'])
              }
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              <option value="Automate / Template">Automate / AI</option>
              <option value="Outsource ($15/reel)">Outsource</option>
              <option value="Eliminate">Drop It</option>
            </select>
            <select
              value={taskDay}
              onChange={(e) => setTaskDay(e.target.value as WeekDayKey | '')}
              aria-label="Scheduled day of week"
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              <option value="">Unscheduled</option>
              {WEEK_DAYS.map((w) => (
                <option key={w.day} value={w.day}>
                  {w.day}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Add
            </button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {state.auditTasks.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                Add a task above to schedule or remove it from your week.
              </p>
            ) : (
              state.auditTasks.map((t) => (
                <div
                  key={t.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <button
                    type="button"
                    onClick={() => onToggleAuditTask(t.id)}
                    className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        t.done
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {t.done && <Check className="w-3 h-3" />}
                    </span>
                    <span
                      className={`truncate ${
                        t.done
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {t.task}
                    </span>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    {t.day && (
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {t.day.slice(0, 3)}
                      </span>
                    )}
                    <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                      {t.action}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteAuditTask(t.id)}
                      className="p-1 rounded text-slate-400 hover:text-red-500 cursor-pointer"
                      aria-label={`Delete task ${t.task}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
