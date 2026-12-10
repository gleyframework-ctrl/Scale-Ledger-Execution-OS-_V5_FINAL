import React, { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppState, TabId } from '../types';
import {
  buildKpiPerformanceHistory,
  fmtMoney,
  fmtPct,
  KpiHistoryPoint,
} from '../utils/metrics';

interface KpiPerformanceHistorySectionProps {
  state: AppState;
  windowDays: number;
  onChangeWindow: (days: number) => void;
  onSwitchTab: (tab: TabId) => void;
}

type HistoryFocusView = 'all' | 'cash' | 'conversion' | 'leads';

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
  payload?: KpiHistoryPoint;
}

interface HistoryTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  mode: 'cash' | 'conversion' | 'leads';
}

const HistoryTooltip: React.FC<HistoryTooltipProps> = ({
  active,
  payload,
  mode,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0]?.payload;

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151a26] px-3 py-2.5 shadow-lg text-xs min-w-[200px]">
      <div className="flex items-center justify-between gap-3 mb-1.5 pb-1 border-b border-slate-100 dark:border-slate-800">
        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
          {pt?.date || ''}
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {pt?.hasLog ? 'Logged' : 'No EOD log'}
        </span>
      </div>

      <div className="space-y-1">
        {payload.map((entry) => {
          const val = Number(entry.value || 0);
          const formatted =
            mode === 'cash'
              ? fmtMoney(val)
              : mode === 'conversion'
                ? fmtPct(val)
                : val.toLocaleString();
          return (
            <div
              key={String(entry.dataKey || entry.name)}
              className="flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span
                  className="inline-block w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.name}
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {formatted}
              </span>
            </div>
          );
        })}
      </div>

      {pt && mode === 'cash' && (
        <div className="mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          <span>Cum. Cash</span>
          <span>{fmtMoney(pt.cumCash)}</span>
        </div>
      )}

      {pt && mode === 'conversion' && (
        <div className="mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800 space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          <div className="flex justify-between gap-3">
            <span>Booked / Convos</span>
            <span>
              {pt.booked}/{pt.convos}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span>Showed / Offered / Closed</span>
            <span>
              {pt.showed}/{pt.offered}/{pt.closed}
            </span>
          </div>
        </div>
      )}

      {pt && mode === 'leads' && (
        <div className="mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          <span>Booked Calls</span>
          <span>{pt.booked}</span>
        </div>
      )}
    </div>
  );
};

export const KpiPerformanceHistorySection: React.FC<
  KpiPerformanceHistorySectionProps
> = ({ state, windowDays, onChangeWindow, onSwitchTab }) => {
  const [focusView, setFocusView] = useState<HistoryFocusView>('all');

  const history = useMemo(
    () => buildKpiPerformanceHistory(state, windowDays),
    [state, windowDays]
  );

  const xAxisInterval = useMemo(() => {
    const len = history.points.length;
    if (len <= 8) return 0;
    if (len <= 16) return 1;
    if (len <= 32) return 4;
    return Math.max(1, Math.floor(len / 8));
  }, [history.points.length]);

  if (state.eodLogs.length === 0 || history.loggedDays === 0) {
    return (
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              KPI Performance History
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {state.eodLogs.length === 0
                ? 'Log your first End-of-Day entry to visualize daily conversion, cash flow, and lead intake trends.'
                : `No EOD logs recorded within ${history.windowLabel}. Switch to All Time or log today's numbers.`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {state.eodLogs.length > 0 && windowDays < 9000 && (
              <button
                type="button"
                onClick={() => onChangeWindow(9999)}
                className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1018] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                View All Time
              </button>
            )}
            <button
              type="button"
              onClick={() => onSwitchTab('daily')}
              className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              Log First EOD Entry
            </button>
          </div>
        </div>
      </section>
    );
  }

  const singleHeight = 290;
  const multiCashHeight = 230;
  const multiSubHeight = 220;
  const syncId = focusView === 'all' ? 'kpi-performance-history' : undefined;

  const renderCashChart = (height: number) => (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Daily Cash Flow
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Upfront cash collected vs. contracted revenue per day
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {fmtMoney(history.totalCash)} collected · {fmtMoney(history.avgDailyCash)}/d avg
        </div>
      </div>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={history.points}
            syncId={syncId}
            margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148, 163, 184, 0.16)"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              interval={xAxisInterval}
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              width={54}
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) =>
                v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`
              }
            />
            <Tooltip content={<HistoryTooltip mode="cash" />} />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              iconType="circle"
              iconSize={8}
            />
            <Bar
              dataKey="cash"
              name="Upfront Cash"
              fill="#10b981"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
            <Line
              type="monotone"
              dataKey="rev"
              name="Contracted Revenue"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={history.points.length <= 15 ? { r: 2.5 } : false}
              activeDot={{ r: 4 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  const renderConversionChart = (height: number) => (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Daily Conversion Trends
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Close %, Show-Up %, and Convo-to-Book %
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          Target Close: {state.settings.targetCloseRatePct}%
        </div>
      </div>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={history.points}
            syncId={syncId}
            margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148, 163, 184, 0.16)"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              interval={xAxisInterval}
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              width={44}
              domain={[0, 100]}
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => `${v}%`}
            />
            <Tooltip content={<HistoryTooltip mode="conversion" />} />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              iconType="circle"
              iconSize={8}
            />
            <ReferenceLine
              y={state.settings.targetCloseRatePct}
              stroke="#10b981"
              strokeDasharray="4 4"
              strokeOpacity={0.5}
            />
            <Line
              type="monotone"
              dataKey="closeRatePct"
              name="HT Close %"
              stroke="#10b981"
              strokeWidth={2}
              dot={history.points.length <= 15 ? { r: 2.5 } : false}
              activeDot={{ r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="showRatePct"
              name="Show-Up %"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={history.points.length <= 15 ? { r: 2.5 } : false}
              activeDot={{ r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="convoToBookPct"
              name="Convo to Book %"
              stroke="#8b5cf6"
              strokeWidth={2}
              dot={history.points.length <= 15 ? { r: 2.5 } : false}
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  const renderLeadIntakeChart = (height: number) => (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Daily Lead Intake
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Qualified ICP inbound, Outbound DMs, and DM convos
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {history.totalIcpIn} ICP · {history.totalOutreach} DMs
        </div>
      </div>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={history.points}
            syncId={syncId}
            margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148, 163, 184, 0.16)"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              interval={xAxisInterval}
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              width={40}
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip content={<HistoryTooltip mode="leads" />} />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              iconType="circle"
              iconSize={8}
            />
            <Bar
              dataKey="icpIn"
              name="Qualified ICP In"
              fill="#10b981"
              radius={[3, 3, 0, 0]}
              maxBarSize={20}
            />
            <Bar
              dataKey="outreach"
              name="Outbound DMs"
              fill="#3b82f6"
              radius={[3, 3, 0, 0]}
              maxBarSize={20}
            />
            <Line
              type="monotone"
              dataKey="convos"
              name="DM Convos"
              stroke="#8b5cf6"
              strokeWidth={2}
              dot={history.points.length <= 15 ? { r: 2.5 } : false}
              activeDot={{ r: 4 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5 space-y-5">
      {/* Header & Focus Filter */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              KPI Performance History
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              · {history.windowLabel} · {history.loggedDays} logged{' '}
              {history.loggedDays === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Synchronized daily conversion rates, cash collected, and top-of-funnel lead intake across the selected window.
          </p>
        </div>

        <div
          className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#0d1018] border border-slate-200 dark:border-slate-800"
          role="group"
          aria-label="KPI Performance History focus"
        >
          {(
            [
              { id: 'all', label: 'All Trends' },
              { id: 'cash', label: 'Cash Flow' },
              { id: 'conversion', label: 'Conversion %' },
              { id: 'leads', label: 'Lead Intake' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFocusView(tab.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                focusView === tab.id
                  ? 'bg-white dark:bg-[#1c2333] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Window Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Cash Flow ({history.windowLabel})
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {fmtMoney(history.totalCash)}
          </div>
          <div className="mt-0.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {fmtMoney(history.avgDailyCash)}/d avg · {fmtPct(history.upfrontCashPct)} of {fmtMoney(history.totalRev)} rev
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Window Conversion Rates
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-slate-50">
            {fmtPct(history.closeRatePct)}{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              close
            </span>
          </div>
          <div className="mt-0.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Show {fmtPct(history.showRatePct)} · Book {fmtPct(history.convoToBookPct)} ({history.totalBooked} calls)
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Lead Intake ({history.windowLabel})
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-slate-50">
            {history.totalIcpIn.toLocaleString()}{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              ICP in
            </span>
          </div>
          <div className="mt-0.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {history.avgDailyIcp.toFixed(1)} ICP/d · {history.totalOutreach.toLocaleString()} DMs · {history.totalConvos.toLocaleString()} convos
          </div>
        </div>
      </div>

      {/* Charts */}
      {focusView === 'all' ? (
        <div className="space-y-6">
          {renderCashChart(multiCashHeight)}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-5 border-t border-slate-100 dark:border-slate-800/80">
            {renderConversionChart(multiSubHeight)}
            {renderLeadIntakeChart(multiSubHeight)}
          </div>
        </div>
      ) : focusView === 'cash' ? (
        renderCashChart(singleHeight)
      ) : focusView === 'conversion' ? (
        renderConversionChart(singleHeight)
      ) : (
        renderLeadIntakeChart(singleHeight)
      )}
    </section>
  );
};
