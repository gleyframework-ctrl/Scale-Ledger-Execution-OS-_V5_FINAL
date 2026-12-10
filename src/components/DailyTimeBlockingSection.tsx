import React, { useState } from 'react';
import { Check, Clock, Plus, Trash2 } from 'lucide-react';
import { AppState, TimeBlockItem } from '../types';
import { todayIso } from '../data/defaultState';

interface DailyTimeBlockingSectionProps {
  state: AppState;
  onAddTimeBlock: (block: Omit<TimeBlockItem, 'id' | 'done'>) => void;
  onToggleTimeBlock: (id: string) => void;
  onDeleteTimeBlock: (id: string) => void;
}

const FOCUS_OPTIONS = [
  'Outreach',
  'Fulfillment',
  'Sales Calls',
  'Content',
  'Deep Work',
];

function computeDurationMinutes(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if (
    Number.isNaN(sh) ||
    Number.isNaN(sm) ||
    Number.isNaN(eh) ||
    Number.isNaN(em)
  ) {
    return 0;
  }
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff : 0;
}

function formatDuration(minutes: number): string {
  if (minutes <= 0) return '—';
  const hrs = minutes / 60;
  return hrs >= 1 ? `${hrs.toFixed(hrs % 1 === 0 ? 0 : 1)}h` : `${minutes}m`;
}

export const DailyTimeBlockingSection: React.FC<
  DailyTimeBlockingSectionProps
> = ({ state, onAddTimeBlock, onToggleTimeBlock, onDeleteTimeBlock }) => {
  const todayStr = todayIso();
  const [adding, setAdding] = useState(false);
  const [startTime, setStartTime] = useState('11:00');
  const [endTime, setEndTime] = useState('12:00');
  const [title, setTitle] = useState('');
  const [focus, setFocus] = useState('Outreach');

  const todayBlocks = (state.timeBlocks || [])
    .filter((b) => b.date === todayStr)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const completedCount = todayBlocks.filter((b) => b.done).length;
  const pct =
    todayBlocks.length > 0
      ? Math.round((completedCount / todayBlocks.length) * 100)
      : 0;

  const totalMinutes = todayBlocks.reduce(
    (acc, b) => acc + computeDurationMinutes(b.startTime, b.endTime),
    0
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTimeBlock({
      date: todayStr,
      startTime,
      endTime,
      title: trimmed,
      focus,
    });
    setTitle('');
    setAdding(false);
  };

  return (
    <section
      id="daily-timeblocking-section"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              Daily Time-blocking
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {completedCount}/{todayBlocks.length} blocks · {pct}% ·{' '}
              {formatDuration(totalMinutes)} scheduled
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Schedule focused execution blocks for {todayStr} and check them off as you move through your day.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1018] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {adding ? 'Cancel' : 'Add Time Slot'}
        </button>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 mb-4">
        <div
          className="h-full bg-emerald-500 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Inline Add Time-Slot Form */}
      {adding && (
        <form
          onSubmit={handleSubmit}
          className="mb-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Start
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] px-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              End
            </label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] px-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              required
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Block Name
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Outreach block, Client fulfillment"
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              autoFocus
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Focus
            </label>
            <select
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] px-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              {FOCUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={!title.trim()}
              className="w-full h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
            >
              Save Slot
            </button>
          </div>
        </form>
      )}

      {/* Time-Slot Rows */}
      {todayBlocks.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          No time blocks scheduled for today yet. Click &ldquo;Add Time Slot&rdquo; above to map out your day.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {todayBlocks.map((block) => {
            const mins = computeDurationMinutes(block.startTime, block.endTime);
            return (
              <div
                key={block.id}
                className="group py-3 first:pt-1 last:pb-1 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onToggleTimeBlock(block.id)}
                    aria-label={
                      block.done
                        ? `Mark ${block.title} incomplete`
                        : `Mark ${block.title} complete`
                    }
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      block.done
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1018] hover:border-emerald-500'
                    }`}
                  >
                    {block.done && <Check className="w-3.5 h-3.5" />}
                  </button>

                  <div className="font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-300 w-28 shrink-0">
                    {block.startTime}–{block.endTime}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-medium truncate ${
                        block.done
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {block.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {block.focus} · {formatDuration(mins)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 pl-8 sm:pl-0">
                  <span
                    className={`text-xs font-semibold ${
                      block.done
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {block.done ? 'Complete' : 'Scheduled'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteTimeBlock(block.id)}
                    aria-label={`Remove ${block.title}`}
                    className="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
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
