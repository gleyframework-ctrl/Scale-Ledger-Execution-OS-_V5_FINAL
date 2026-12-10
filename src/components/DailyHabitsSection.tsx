import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AppState } from '../types';
import { todayIso } from '../data/defaultState';

interface DailyHabitsSectionProps {
  state: AppState;
  onToggleHabit: (habitId: string) => void;
  onAddHabit: (title: string, cue?: string) => void;
  onDeleteHabit: (habitId: string) => void;
}

export const DailyHabitsSection: React.FC<DailyHabitsSectionProps> = ({
  state,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit,
}) => {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [cue, setCue] = useState('');

  const todayStr = todayIso();
  const habits = state.dailyHabits || [];
  const todayHabitMap = state.habitLogs?.[todayStr] || {};

  const completedCount = habits.filter((h) => Boolean(todayHabitMap[h.id])).length;
  const pct =
    habits.length > 0 ? Math.round((completedCount / habits.length) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddHabit(trimmed, cue.trim() || undefined);
    setTitle('');
    setCue('');
    setAdding(false);
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Daily Habits
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {completedCount}/{habits.length} completed · {pct}%
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Non-KPI founder operating habits for {todayStr}. Toggle each switch as you complete it today.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1018] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {adding ? 'Cancel' : 'Add Habit'}
        </button>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 mb-4">
        <div
          className="h-full bg-emerald-500 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Inline Add Habit Form */}
      {adding && (
        <form
          onSubmit={handleSubmit}
          className="mb-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] p-3 flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Habit name (e.g., Morning Reflection)"
            className="flex-1 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            autoFocus
          />
          <input
            type="text"
            value={cue}
            onChange={(e) => setCue(e.target.value)}
            placeholder="Optional cue (e.g., 15 min before DMs)"
            className="flex-1 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            Save Habit
          </button>
        </form>
      )}

      {/* Habit Toggle Grid */}
      {habits.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          No daily habits configured yet. Click &ldquo;Add Habit&rdquo; above to create one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {habits.map((habit) => {
            const done = Boolean(todayHabitMap[habit.id]);
            return (
              <div
                key={habit.id}
                className="group rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-sm font-medium transition-colors ${
                      done
                        ? 'text-slate-500 dark:text-slate-400 line-through'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {habit.title}
                  </div>
                  {habit.cue && (
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {habit.cue}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onDeleteHabit(habit.id)}
                    aria-label={`Remove ${habit.title}`}
                    className="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <span
                    className={`text-xs font-semibold w-12 text-right ${
                      done
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {done ? 'Done' : 'Off'}
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={done}
                    aria-label={`Toggle ${habit.title} for today`}
                    onClick={() => onToggleHabit(habit.id)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      done
                        ? 'border-emerald-600 bg-emerald-600'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                        done ? 'translate-x-5.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
