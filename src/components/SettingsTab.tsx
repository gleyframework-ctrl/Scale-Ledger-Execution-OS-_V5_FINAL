import React from 'react';
import {
  Download,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppState, SettingsState } from '../types';

interface SettingsTabProps {
  state: AppState;
  onUpdateSettings: (patch: Partial<SettingsState>) => void;
  onToggleTheme: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onRestoreSample: () => void;
  onWipeAll: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  state,
  onUpdateSettings,
  onToggleTheme,
  onExportJson,
  onImportJson,
  onRestoreSample,
  onWipeAll,
}) => {
  const s = state.settings;

  const inputCls =
    'w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500';
  const labelCls =
    'block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
          Settings &amp; Backup
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Set your goals, prices, theme, and save or restore backups of your data.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Goals &amp; Prices
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Monthly Cash Goal ($)</label>
              <input
                type="number"
                value={s.monthlyGoal}
                onChange={(e) =>
                  onUpdateSettings({ monthlyGoal: Number(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Whop Price ($/mo)</label>
              <input
                type="number"
                value={s.whopPrice}
                onChange={(e) =>
                  onUpdateSettings({ whopPrice: Number(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>High-Ticket Price ($)</label>
              <input
                type="number"
                value={s.htPrice}
                onChange={(e) =>
                  onUpdateSettings({ htPrice: Number(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Target Client Value ($)</label>
              <input
                type="number"
                value={s.targetLtv}
                onChange={(e) =>
                  onUpdateSettings({ targetLtv: Number(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>New Leads / Day Goal</label>
              <input
                type="number"
                value={s.targetIcpPerDay}
                onChange={(e) => {
                  const val = Number(e.target.value) || 0;
                  onUpdateSettings({
                    targetIcpPerDay: val,
                    minDailyIcp: val,
                  });
                }}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>DMs Sent / Day Goal</label>
              <input
                type="number"
                value={s.targetOutreachPerDay}
                onChange={(e) => {
                  const val = Number(e.target.value) || 0;
                  onUpdateSettings({
                    targetOutreachPerDay: val,
                    minDailyOutreach: val,
                  });
                }}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>DM Chats / Day Goal</label>
              <input
                type="number"
                value={s.targetEngagementPerDay}
                onChange={(e) =>
                  onUpdateSettings({
                    targetEngagementPerDay: Number(e.target.value) || 0,
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Calls Booked / Day Goal</label>
              <input
                type="number"
                value={s.minDailyBooked}
                onChange={(e) =>
                  onUpdateSettings({
                    minDailyBooked: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>DM → Call Goal (%)</label>
              <input
                type="number"
                value={s.targetConvoToBookPct}
                onChange={(e) =>
                  onUpdateSettings({
                    targetConvoToBookPct: Number(e.target.value) || 0,
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Call Show-Up Goal (%)</label>
              <input
                type="number"
                value={s.targetShowRatePct}
                onChange={(e) =>
                  onUpdateSettings({
                    targetShowRatePct: Number(e.target.value) || 0,
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Call Close Goal (%)</label>
              <input
                type="number"
                value={s.targetCloseRatePct}
                onChange={(e) =>
                  onUpdateSettings({
                    targetCloseRatePct: Number(e.target.value) || 0,
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Cash Collected Goal (%)</label>
              <input
                type="number"
                value={s.targetUpfrontCashPct}
                onChange={(e) =>
                  onUpdateSettings({
                    targetUpfrontCashPct: Number(e.target.value) || 0,
                  })
                }
                className={inputCls}
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onToggleTheme}
              className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1018] text-sm font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {state.theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4" /> Switch to Light Mode
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" /> Switch to Dark Mode
                </>
              )}
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={s.kpiAlertsEnabled}
              onClick={() =>
                onUpdateSettings({ kpiAlertsEnabled: !s.kpiAlertsEnabled })
              }
              className={`h-9 px-3.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                s.kpiAlertsEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1018] text-slate-500 dark:text-slate-400'
              }`}
            >
              {s.kpiAlertsEnabled ? 'Daily Reminders: On' : 'Daily Reminders: Off'}
            </button>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Backup &amp; Reset
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Your numbers are saved automatically in your browser. Download a backup file anytime to keep a safe copy.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onExportJson}
              className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download Backup
            </button>

            <label className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1018] text-sm font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
              <Upload className="w-4 h-4" />
              Restore Backup
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onImportJson(f);
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onRestoreSample}
              className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Load Sample Data
            </button>

            <button
              type="button"
              onClick={onWipeAll}
              className="h-9 px-3.5 rounded-lg border border-red-500/30 bg-red-500/10 text-xs font-semibold text-red-600 dark:text-red-400 inline-flex items-center gap-1.5 hover:bg-red-500/20 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All &amp; Start Blank
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
