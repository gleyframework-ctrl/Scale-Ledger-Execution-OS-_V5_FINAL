import React, { useState } from 'react';
import { CalendarDays, Check, GripVertical, Trash2 } from 'lucide-react';
import { AuditTask, WEEK_DAYS, WeekDayKey } from '../types';

interface WeeklySyncCalendarProps {
  tasks: AuditTask[];
  onMoveTaskDay: (id: string, day?: WeekDayKey) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

export const WeeklySyncCalendar: React.FC<WeeklySyncCalendarProps> = ({
  tasks,
  onMoveTaskDay,
  onToggleTask,
  onDeleteTask,
}) => {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverZone, setDragOverZone] = useState<WeekDayKey | 'unassigned' | null>(
    null
  );

  const unassignedTasks = tasks.filter((t) => !t.day);
  const scheduledCount = tasks.length - unassignedTasks.length;

  const activeByDay = WEEK_DAYS.map(({ day }) => ({
    day,
    activeCount: tasks.filter((t) => t.day === day && !t.done).length,
    totalCount: tasks.filter((t) => t.day === day).length,
  }));

  const maxActive = activeByDay.reduce((max, d) => Math.max(max, d.activeCount), 0);
  const heaviestDays = activeByDay
    .filter((d) => d.activeCount > 0 && d.activeCount === maxActive)
    .map((d) => d.day.slice(0, 3));

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (
    e: React.DragEvent,
    zone: WeekDayKey | 'unassigned'
  ) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverZone !== zone) {
      setDragOverZone(zone);
    }
  };

  const handleDrop = (
    e: React.DragEvent,
    zone: WeekDayKey | 'unassigned'
  ) => {
    e.preventDefault();
    const droppedId = e.dataTransfer.getData('text/plain') || draggedId;
    if (droppedId) {
      onMoveTaskDay(droppedId, zone === 'unassigned' ? undefined : zone);
    }
    setDraggedId(null);
    setDragOverZone(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverZone(null);
  };

  const renderTaskCard = (t: AuditTask) => {
    const isDragging = draggedId === t.id;
    return (
      <div
        key={t.id}
        draggable
        onDragStart={(e) => handleDragStart(e, t.id)}
        onDragEnd={handleDragEnd}
        className={`group rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151a26] p-2.5 text-xs space-y-2 transition-all cursor-grab active:cursor-grabbing ${
          isDragging ? 'opacity-45 scale-[0.98]' : 'hover:border-emerald-500/50'
        }`}
      >
        <div className="flex items-start gap-2">
          <GripVertical
            className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={() => onToggleTask(t.id)}
            aria-label={t.done ? `Mark ${t.task} incomplete` : `Mark ${t.task} complete`}
            className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
              t.done
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-slate-300 dark:border-slate-700 hover:border-emerald-500'
            }`}
          >
            {t.done && <Check className="w-3 h-3" />}
          </button>
          <span
            className={`flex-1 leading-snug ${
              t.done
                ? 'line-through text-slate-400 dark:text-slate-500'
                : 'text-slate-800 dark:text-slate-100 font-medium'
            }`}
          >
            {t.task}
          </span>
        </div>

        <div className="flex items-center justify-between gap-1.5 pl-5">
          <span
            className={`text-[10.5px] font-medium truncate ${
              t.action === 'Eliminate'
                ? 'text-red-600 dark:text-red-400'
                : t.action === 'Outsource ($15/reel)'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-blue-600 dark:text-blue-400'
            }`}
          >
            {t.action}
          </span>

          <div className="flex items-center gap-1 shrink-0">
            <select
              value={t.day || ''}
              onChange={(e) =>
                onMoveTaskDay(
                  t.id,
                  (e.target.value || undefined) as WeekDayKey | undefined
                )
              }
              aria-label={`Assign day for ${t.task}`}
              className="h-6 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0d1018] px-1 text-[10px] text-slate-600 dark:text-slate-300 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="">Unscheduled</option>
              {WEEK_DAYS.map((w) => (
                <option key={w.day} value={w.day}>
                  {w.day.slice(0, 3)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onDeleteTask(t.id)}
              aria-label={`Delete task ${t.task}`}
              className="p-1 rounded text-slate-400 hover:text-red-500 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Weekly Sync · Audit Task Workload Calendar
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Drag and drop audit tasks across days of the week to balance automation, outsourcing, and elimination workload.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
          <span className="text-slate-600 dark:text-slate-300">
            {scheduledCount}/{tasks.length} scheduled
          </span>
          <span className="text-slate-400" aria-hidden="true">
            ·
          </span>
          <span
            className={
              maxActive >= 3
                ? 'text-amber-600 dark:text-amber-400 font-semibold'
                : 'text-emerald-600 dark:text-emerald-400 font-semibold'
            }
          >
            {maxActive === 0
              ? 'All clear'
              : maxActive >= 3
                ? `Heavy load: ${heaviestDays.join(', ')} (${maxActive} active)`
                : `Balanced (max ${maxActive}/day)`}
          </span>
        </div>
      </div>

      {/* Unassigned Tray (shows when tasks have no day or while dragging) */}
      {(unassignedTasks.length > 0 || draggedId !== null) && (
        <div
          onDragOver={(e) => handleDragOver(e, 'unassigned')}
          onDragLeave={() => {
            if (dragOverZone === 'unassigned') setDragOverZone(null);
          }}
          onDrop={(e) => handleDrop(e, 'unassigned')}
          className={`rounded-lg border border-dashed p-3 transition-colors ${
            dragOverZone === 'unassigned'
              ? 'border-emerald-500 bg-emerald-500/10'
              : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0d1018]'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Unscheduled Audit Backlog
            </span>
            <span className="font-mono text-slate-500 dark:text-slate-400">
              {unassignedTasks.length} tasks
            </span>
          </div>
          {unassignedTasks.length === 0 ? (
            <div className="py-2 text-center text-[11px] text-slate-500 dark:text-slate-400">
              Drop a task here to unschedule it from the calendar
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {unassignedTasks.map(renderTaskCard)}
            </div>
          )}
        </div>
      )}

      {/* 7-Day Drag-and-Drop Calendar Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
        {WEEK_DAYS.map(({ day, focus }) => {
          const dayTasks = tasks.filter((t) => t.day === day);
          const activeCount = dayTasks.filter((t) => !t.done).length;
          const isOver = dragOverZone === day;
          const isHeavy = activeCount >= 3;

          return (
            <div
              key={day}
              onDragOver={(e) => handleDragOver(e, day)}
              onDragLeave={() => {
                if (dragOverZone === day) setDragOverZone(null);
              }}
              onDrop={(e) => handleDrop(e, day)}
              className={`rounded-lg border p-2.5 min-h-[210px] flex flex-col gap-2 transition-colors ${
                isOver
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018]'
              }`}
            >
              <div className="pb-2 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-1">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {day.slice(0, 3)}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                    {focus}
                  </div>
                </div>
                <span
                  className={`font-mono tabular-nums text-[11px] font-semibold shrink-0 ${
                    isHeavy
                      ? 'text-amber-600 dark:text-amber-400'
                      : dayTasks.length > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-400 dark:text-slate-600'
                  }`}
                >
                  {dayTasks.length}
                </span>
              </div>

              <div className="flex-1 space-y-2">
                {dayTasks.length === 0 ? (
                  <div
                    className={`h-full min-h-[110px] rounded-md border border-dashed flex items-center justify-center text-center px-2 text-[11px] transition-colors ${
                      isOver
                        ? 'border-emerald-500/60 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800/80 text-slate-400 dark:text-slate-600'
                    }`}
                  >
                    {isOver ? 'Drop task here' : 'Drop task'}
                  </div>
                ) : (
                  dayTasks.map(renderTaskCard)
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
