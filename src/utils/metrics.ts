import {
  AppState,
  BottleneckDiagnosis,
  ClientItem,
  ComputedMetrics,
  SCORE_TIERS,
  ScoreTierKey,
  WEEK_DAYS,
  WeekDayKey,
} from '../types';

export function getScoreTierKey(score: number): ScoreTierKey {
  const s = Math.max(0, Math.min(20, Number(score) || 0));
  if (s <= 4) return '0-4';
  if (s <= 9) return '5-9';
  if (s <= 13) return '10-13';
  if (s <= 17) return '14-17';
  return '18-20';
}

export function daysBetweenIso(fromIso?: string, toIso?: string): number {
  if (!fromIso) return 1;
  const start = new Date(fromIso).getTime();
  const end = toIso ? new Date(toIso).getTime() : Date.now();
  if (Number.isNaN(start) || Number.isNaN(end)) return 1;
  return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
}

export interface ScoreTierDwellStat {
  key: ScoreTierKey;
  label: string;
  shortLabel: string;
  avgUpgradeDays: number;
  upgradeSamples: number;
  avgChurnDays: number;
  churnSamples: number;
  avgActiveDays: number;
  activeCount: number;
  status: 'Smooth' | 'Watch' | 'Bottleneck';
}

export function buildScoreTierDwellStats(
  clients: ClientItem[]
): {
  tiers: ScoreTierDwellStat[];
  bottleneckTier: ScoreTierDwellStat | null;
} {
  const buckets: Record<
    ScoreTierKey,
    { upgradeDays: number[]; churnDays: number[]; activeDays: number[] }
  > = {
    '0-4': { upgradeDays: [], churnDays: [], activeDays: [] },
    '5-9': { upgradeDays: [], churnDays: [], activeDays: [] },
    '10-13': { upgradeDays: [], churnDays: [], activeDays: [] },
    '14-17': { upgradeDays: [], churnDays: [], activeDays: [] },
    '18-20': { upgradeDays: [], churnDays: [], activeDays: [] },
  };

  for (const c of clients) {
    const history = c.scoreHistory || [];
    for (const h of history) {
      const b = buckets[h.bracket];
      if (!b) continue;
      if (h.outcome === 'upgraded' || h.outcome === 'progressed') {
        b.upgradeDays.push(Number(h.daysSpent) || 1);
      } else if (h.outcome === 'churned') {
        b.churnDays.push(Number(h.daysSpent) || 1);
      }
    }

    if (c.status === 'active') {
      const total = (c.scores || []).reduce((a, b) => a + b, 0);
      const currentKey = getScoreTierKey(total);
      const dwell = daysBetweenIso(c.tierEnteredAt || c.joinedAt);
      buckets[currentKey].activeDays.push(dwell);
    }
  }

  const avg = (arr: number[]) =>
    arr.length > 0
      ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1))
      : 0;

  const tiers: ScoreTierDwellStat[] = SCORE_TIERS.map((t) => {
    const b = buckets[t.key];
    const avgUpgradeDays = avg(b.upgradeDays);
    const avgChurnDays = avg(b.churnDays);
    const avgActiveDays = avg(b.activeDays);

    const maxDwell = Math.max(avgUpgradeDays, avgChurnDays, avgActiveDays);
    const status: 'Smooth' | 'Watch' | 'Bottleneck' =
      b.churnDays.length > 0 && avgChurnDays >= 14
        ? 'Bottleneck'
        : maxDwell >= 14
          ? 'Bottleneck'
          : maxDwell >= 8
            ? 'Watch'
            : 'Smooth';

    return {
      key: t.key,
      label: t.label,
      shortLabel: t.shortLabel,
      avgUpgradeDays,
      upgradeSamples: b.upgradeDays.length,
      avgChurnDays,
      churnSamples: b.churnDays.length,
      avgActiveDays,
      activeCount: b.activeDays.length,
      status,
    };
  });

  // Identify primary bottleneck tier (highest combined churn pressure or longest dwell)
  let bottleneckTier: ScoreTierDwellStat | null = null;
  let worstScore = 0;

  for (const t of tiers) {
    const hasActivity =
      t.upgradeSamples > 0 || t.churnSamples > 0 || t.activeCount > 0;
    if (!hasActivity) continue;
    const pressure =
      t.avgChurnDays * 1.35 + t.avgUpgradeDays + t.avgActiveDays * 0.5;
    if (pressure > worstScore) {
      worstScore = pressure;
      bottleneckTier = t;
    }
  }

  return { tiers, bottleneckTier };
}

export interface TrendDataPoint {
  date: string;
  label: string;
  revenue: number;
  cash: number;
  cumRevenue: number;
  cumCash: number;
  icpLeads: number;
  outreach: number;
  convos: number;
  booked: number;
  closed: number;
  cumLeads: number;
}

export function build30DayTrendSeries(state: AppState): TrendDataPoint[] {
  const byDate: Record<
    string,
    {
      revenue: number;
      cash: number;
      icpLeads: number;
      outreach: number;
      convos: number;
      booked: number;
      closed: number;
    }
  > = {};

  for (const log of state.eodLogs) {
    if (!log.date) continue;
    if (!byDate[log.date]) {
      byDate[log.date] = {
        revenue: 0,
        cash: 0,
        icpLeads: 0,
        outreach: 0,
        convos: 0,
        booked: 0,
        closed: 0,
      };
    }
    byDate[log.date].revenue += Number(log.rev) || 0;
    byDate[log.date].cash += Number(log.cash) || 0;
    byDate[log.date].icpLeads += Number(log.icpIn) || 0;
    byDate[log.date].outreach += Number(log.outreach) || 0;
    byDate[log.date].convos += Number(log.convos) || 0;
    byDate[log.date].booked += Number(log.booked) || 0;
    byDate[log.date].closed += Number(log.closed) || 0;
  }

  const series: TrendDataPoint[] = [];
  let cumRevenue = 0;
  let cumCash = 0;
  let cumLeads = 0;

  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const label = `${dateStr.slice(5, 7)}/${dateStr.slice(8, 10)}`;
    const day = byDate[dateStr] || {
      revenue: 0,
      cash: 0,
      icpLeads: 0,
      outreach: 0,
      convos: 0,
      booked: 0,
      closed: 0,
    };

    cumRevenue += day.revenue;
    cumCash += day.cash;
    cumLeads += day.icpLeads;

    series.push({
      date: dateStr,
      label,
      revenue: day.revenue,
      cash: day.cash,
      cumRevenue,
      cumCash,
      icpLeads: day.icpLeads,
      outreach: day.outreach,
      convos: day.convos,
      booked: day.booked,
      closed: day.closed,
      cumLeads,
    });
  }

  return series;
}

export interface KpiHistoryPoint {
  date: string;
  label: string;
  hasLog: boolean;
  cash: number;
  rev: number;
  cumCash: number;
  cumRev: number;
  icpIn: number;
  outreach: number;
  convos: number;
  booked: number;
  showed: number;
  offered: number;
  closed: number;
  leadIntakeTotal: number;
  convoToBookPct: number;
  showRatePct: number;
  closeRatePct: number;
  upfrontCashPct: number;
}

export interface KpiHistorySummary {
  windowLabel: string;
  loggedDays: number;
  totalPoints: number;
  totalCash: number;
  totalRev: number;
  avgDailyCash: number;
  upfrontCashPct: number;
  totalIcpIn: number;
  totalOutreach: number;
  totalConvos: number;
  totalBooked: number;
  avgDailyIcp: number;
  convoToBookPct: number;
  showRatePct: number;
  closeRatePct: number;
  points: KpiHistoryPoint[];
}

export function buildKpiPerformanceHistory(
  state: AppState,
  windowDays: number
): KpiHistorySummary {
  const byDate: Record<
    string,
    {
      cash: number;
      rev: number;
      icpIn: number;
      outreach: number;
      convos: number;
      booked: number;
      showed: number;
      offered: number;
      closed: number;
      count: number;
    }
  > = {};

  for (const log of state.eodLogs) {
    if (!log.date) continue;
    if (!byDate[log.date]) {
      byDate[log.date] = {
        cash: 0,
        rev: 0,
        icpIn: 0,
        outreach: 0,
        convos: 0,
        booked: 0,
        showed: 0,
        offered: 0,
        closed: 0,
        count: 0,
      };
    }
    const bucket = byDate[log.date];
    bucket.cash += Number(log.cash) || 0;
    bucket.rev += Number(log.rev) || 0;
    bucket.icpIn += Number(log.icpIn) || 0;
    bucket.outreach += Number(log.outreach) || 0;
    bucket.convos += Number(log.convos) || 0;
    bucket.booked += Number(log.booked) || 0;
    bucket.showed += Number(log.showed) || 0;
    bucket.offered += Number(log.offered) || 0;
    bucket.closed += Number(log.closed) || 0;
    bucket.count += 1;
  }

  const isAllTime = windowDays >= 9000;
  const windowLabel = isAllTime ? 'All Time' : `Last ${windowDays} Days`;

  let dateList: string[] = [];
  if (isAllTime) {
    const sortedDates = Object.keys(byDate).sort();
    if (sortedDates.length > 0) {
      const start = new Date(`${sortedDates[0]}T00:00:00Z`);
      const end = new Date(`${sortedDates[sortedDates.length - 1]}T00:00:00Z`);
      const spanDays = Math.round(
        (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (spanDays <= 60) {
        for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
          dateList.push(d.toISOString().slice(0, 10));
        }
      } else {
        dateList = sortedDates;
      }
    }
  } else {
    const count = Math.max(1, Math.round(windowDays || 30));
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dateList.push(d.toISOString().slice(0, 10));
    }
  }

  let cumCash = 0;
  let cumRev = 0;
  let loggedDays = 0;
  let totalCash = 0;
  let totalRev = 0;
  let totalIcpIn = 0;
  let totalOutreach = 0;
  let totalConvos = 0;
  let totalBooked = 0;
  let totalShowed = 0;
  let totalOffered = 0;
  let totalClosed = 0;

  const points: KpiHistoryPoint[] = dateList.map((dateStr) => {
    const day = byDate[dateStr];
    const hasLog = Boolean(day && day.count > 0);
    const cash = day ? day.cash : 0;
    const rev = day ? day.rev : 0;
    const icpIn = day ? day.icpIn : 0;
    const outreach = day ? day.outreach : 0;
    const convos = day ? day.convos : 0;
    const booked = day ? day.booked : 0;
    const showed = day ? day.showed : 0;
    const offered = day ? day.offered : 0;
    const closed = day ? day.closed : 0;

    if (hasLog) loggedDays += 1;
    cumCash += cash;
    cumRev += rev;
    totalCash += cash;
    totalRev += rev;
    totalIcpIn += icpIn;
    totalOutreach += outreach;
    totalConvos += convos;
    totalBooked += booked;
    totalShowed += showed;
    totalOffered += offered;
    totalClosed += closed;

    return {
      date: dateStr,
      label: `${dateStr.slice(5, 7)}/${dateStr.slice(8, 10)}`,
      hasLog,
      cash,
      rev,
      cumCash,
      cumRev,
      icpIn,
      outreach,
      convos,
      booked,
      showed,
      offered,
      closed,
      leadIntakeTotal: icpIn + outreach,
      convoToBookPct:
        convos > 0 ? Number(((booked / convos) * 100).toFixed(1)) : 0,
      showRatePct:
        booked > 0 ? Number(((showed / booked) * 100).toFixed(1)) : 0,
      closeRatePct:
        offered > 0 ? Number(((closed / offered) * 100).toFixed(1)) : 0,
      upfrontCashPct:
        rev > 0 ? Number(((cash / rev) * 100).toFixed(1)) : 0,
    };
  });

  const denomDays = Math.max(1, loggedDays);
  return {
    windowLabel,
    loggedDays,
    totalPoints: points.length,
    totalCash,
    totalRev,
    avgDailyCash: loggedDays > 0 ? totalCash / denomDays : 0,
    upfrontCashPct: totalRev > 0 ? (totalCash / totalRev) * 100 : 0,
    totalIcpIn,
    totalOutreach,
    totalConvos,
    totalBooked,
    avgDailyIcp: loggedDays > 0 ? totalIcpIn / denomDays : 0,
    convoToBookPct: totalConvos > 0 ? (totalBooked / totalConvos) * 100 : 0,
    showRatePct: totalBooked > 0 ? (totalShowed / totalBooked) * 100 : 0,
    closeRatePct: totalOffered > 0 ? (totalClosed / totalOffered) * 100 : 0,
    points,
  };
}

export type HeatmapTier = 'hit' | 'close' | 'miss' | 'empty';

export interface HeatmapDayCell {
  date: string;
  dayShort: string;
  dateLabel: string;
  isToday: boolean;
  hasLog: boolean;
  cash: number;
  rev: number;
  closed: number;
  pctOfTarget: number;
  tier: HeatmapTier;
  statusLabel: string;
}

export interface HeatmapSummary {
  dailyTarget: number;
  usesFallbackTarget: boolean;
  hitCount: number;
  loggedCount: number;
  total7dCash: number;
  days: HeatmapDayCell[];
}

export function build7DayCashHeatmap(state: AppState): HeatmapSummary {
  const configuredMin = Number(state.settings.minDailyCash) || 0;
  const usesFallbackTarget = configuredMin <= 0;
  const dailyTarget =
    configuredMin > 0
      ? configuredMin
      : Math.max(100, Math.round((Number(state.settings.monthlyGoal) || 50000) / 30));

  const byDate: Record<
    string,
    { cash: number; rev: number; closed: number; count: number }
  > = {};

  for (const log of state.eodLogs) {
    if (!log.date) continue;
    if (!byDate[log.date]) {
      byDate[log.date] = { cash: 0, rev: 0, closed: 0, count: 0 };
    }
    byDate[log.date].cash += Number(log.cash) || 0;
    byDate[log.date].rev += Number(log.rev) || 0;
    byDate[log.date].closed += Number(log.closed) || 0;
    byDate[log.date].count += 1;
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const days: HeatmapDayCell[] = [];
  let hitCount = 0;
  let loggedCount = 0;
  let total7dCash = 0;

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const dayShort = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dateLabel = `${dateStr.slice(5, 7)}/${dateStr.slice(8, 10)}`;
    const entry = byDate[dateStr];
    const hasLog = Boolean(entry && entry.count > 0);
    const cash = entry ? entry.cash : 0;
    const rev = entry ? entry.rev : 0;
    const closed = entry ? entry.closed : 0;
    const pctOfTarget = dailyTarget > 0 ? (cash / dailyTarget) * 100 : 0;

    let tier: HeatmapTier = 'empty';
    let statusLabel = 'No Log';

    if (hasLog) {
      loggedCount++;
      total7dCash += cash;
      if (cash >= dailyTarget) {
        tier = 'hit';
        statusLabel = 'Hit';
        hitCount++;
      } else if (cash >= dailyTarget * 0.65) {
        tier = 'close';
        statusLabel = 'Close';
      } else {
        tier = 'miss';
        statusLabel = 'Below';
      }
    }

    days.push({
      date: dateStr,
      dayShort,
      dateLabel,
      isToday: dateStr === todayStr,
      hasLog,
      cash,
      rev,
      closed,
      pctOfTarget,
      tier,
      statusLabel,
    });
  }

  return {
    dailyTarget,
    usesFallbackTarget,
    hitCount,
    loggedCount,
    total7dCash,
    days,
  };
}

export type ExecutiveTaskSource = 'timeblock' | 'cadence';
export type ExecutivePriority = 'P1' | 'P2' | 'P3';

export interface ExecutiveCriticalTask {
  id: string;
  source: ExecutiveTaskSource;
  sourceLabel: string;
  title: string;
  priority: ExecutivePriority;
  priorityLabel: string;
  scheduleMeta: string;
  categoryMeta: string;
  score: number;
  sortTime: string;
}

export interface ExecutiveSyncSummary {
  todayDate: string;
  todayWeekday: WeekDayKey;
  todayFocus: string;
  pendingTimeBlocks: number;
  totalTimeBlocks: number;
  pendingCadenceTasks: number;
  todayCadenceTasks: number;
  totalPending: number;
  criticalTasks: ExecutiveCriticalTask[];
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

export function buildExecutiveSync(state: AppState): ExecutiveSyncSummary {
  const now = new Date();
  const todayDate = now.toISOString().slice(0, 10);
  const todayWeekday = JS_WEEKDAYS[now.getDay()];
  const todayFocus =
    WEEK_DAYS.find((w) => w.day === todayWeekday)?.focus || 'Execution';
  const todayDayIdx = WEEK_DAYS.findIndex((w) => w.day === todayWeekday);

  const todayBlocks = (state.timeBlocks || []).filter(
    (b) => b.date === todayDate
  );
  const pendingBlocks = todayBlocks.filter((b) => !b.done);
  const pendingAudit = (state.auditTasks || []).filter((t) => !t.done);
  const todayCadenceTasks = pendingAudit.filter(
    (t) => t.day === todayWeekday
  ).length;

  const candidates: ExecutiveCriticalTask[] = [];

  for (const b of pendingBlocks) {
    const focusLower = (b.focus || '').toLowerCase();
    let base = 72;
    let priority: ExecutivePriority = 'P2';
    let priorityLabel = 'Scheduled Block';

    if (focusLower.includes('sales')) {
      base = 96;
      priority = 'P1';
      priorityLabel = 'Revenue Priority';
    } else if (focusLower.includes('outreach')) {
      base = 91;
      priority = 'P1';
      priorityLabel = 'Pipeline Priority';
    } else if (focusLower.includes('fulfillment')) {
      base = 82;
      priority = 'P2';
      priorityLabel = 'Retention Priority';
    } else if (focusLower.includes('content')) {
      base = 79;
      priority = 'P2';
      priorityLabel = 'Top-of-Funnel';
    } else if (focusLower.includes('deep')) {
      base = 75;
      priority = 'P2';
      priorityLabel = 'Systems Build';
    }

    const focusMatch =
      todayFocus.toLowerCase().includes(focusLower) ||
      focusLower.includes(todayFocus.toLowerCase());
    const alignmentBonus = focusLower && focusMatch ? 4 : 0;

    const [hh, mm] = (b.startTime || '12:00').split(':').map(Number);
    const totalMins = (Number.isFinite(hh) ? hh : 12) * 60 + (Number.isFinite(mm) ? mm : 0);
    const chronoBonus = Math.max(0, 4 - Math.floor(totalMins / 360));
    const score = base + alignmentBonus + chronoBonus;

    candidates.push({
      id: b.id,
      source: 'timeblock',
      sourceLabel: 'Time-blocking',
      title: b.title,
      priority,
      priorityLabel,
      scheduleMeta: `${b.startTime}–${b.endTime}`,
      categoryMeta: b.focus,
      score,
      sortTime: b.startTime || '23:59',
    });
  }

  for (const t of pendingAudit) {
    const taskDayIdx = t.day
      ? WEEK_DAYS.findIndex((w) => w.day === t.day)
      : -1;

    let dayWeight = 18;
    let scheduleMeta = 'Unscheduled';

    if (t.day === todayWeekday) {
      dayWeight = 36;
      scheduleMeta = `Today (${t.day.slice(0, 3)})`;
    } else if (taskDayIdx !== -1 && todayDayIdx !== -1 && taskDayIdx < todayDayIdx) {
      dayWeight = 30;
      scheduleMeta = `${t.day!.slice(0, 3)} Overdue`;
    } else if (t.day) {
      dayWeight = 12;
      scheduleMeta = `${t.day.slice(0, 3)} Scheduled`;
    }

    let actionWeight = 48;
    let priorityLabel = 'Delegate Work';
    if (t.action === 'Eliminate') {
      actionWeight = 56;
      priorityLabel = 'Eliminate Drag';
    } else if (t.action === 'Automate / Template') {
      actionWeight = 54;
      priorityLabel = 'Automate Leverage';
    }

    const score = dayWeight + actionWeight;
    const priority: ExecutivePriority =
      score >= 84 ? 'P1' : score >= 74 ? 'P2' : 'P3';

    candidates.push({
      id: t.id,
      source: 'cadence',
      sourceLabel: 'Cadence',
      title: t.task,
      priority,
      priorityLabel,
      scheduleMeta,
      categoryMeta: t.action,
      score,
      sortTime: '99:99',
    });
  }

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.sortTime.localeCompare(b.sortTime);
  });

  return {
    todayDate,
    todayWeekday,
    todayFocus,
    pendingTimeBlocks: pendingBlocks.length,
    totalTimeBlocks: todayBlocks.length,
    pendingCadenceTasks: pendingAudit.length,
    todayCadenceTasks,
    totalPending: pendingBlocks.length + pendingAudit.length,
    criticalTasks: candidates.slice(0, 3),
  };
}

export type RadialProgressMode = 'window' | 'today';
export type RadialKpiStatus = 'pass' | 'warn' | 'fail';

export interface KpiRadialItem {
  id: string;
  index: string;
  name: string;
  shortName: string;
  actualFormatted: string;
  targetFormatted: string;
  pctCapped: number;
  pctRaw: number;
  status: RadialKpiStatus;
  statusLabel: string;
  fill: string;
}

export interface KpiRadialSummary {
  mode: RadialProgressMode;
  overallPct: number;
  onTargetCount: number;
  closeCount: number;
  belowCount: number;
  hasTodayLog: boolean;
  items: KpiRadialItem[];
}

export function build10KpiRadialProgress(
  state: AppState,
  m: ComputedMetrics,
  mode: RadialProgressMode = 'window'
): KpiRadialSummary {
  const s = state.settings;
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayLogs = state.eodLogs.filter((l) => l.date === todayStr);
  const hasTodayLog = todayLogs.length > 0;

  const tIcp = todayLogs.reduce((acc, l) => acc + (Number(l.icpIn) || 0), 0);
  const tOutreach = todayLogs.reduce((acc, l) => acc + (Number(l.outreach) || 0), 0);
  const tConvos = todayLogs.reduce((acc, l) => acc + (Number(l.convos) || 0), 0);
  const tBooked = todayLogs.reduce((acc, l) => acc + (Number(l.booked) || 0), 0);
  const tShowed = todayLogs.reduce((acc, l) => acc + (Number(l.showed) || 0), 0);
  const tOffered = todayLogs.reduce((acc, l) => acc + (Number(l.offered) || 0), 0);
  const tClosed = todayLogs.reduce((acc, l) => acc + (Number(l.closed) || 0), 0);
  const tCash = todayLogs.reduce((acc, l) => acc + (Number(l.cash) || 0), 0);
  const tRev = todayLogs.reduce((acc, l) => acc + (Number(l.rev) || 0), 0);

  const valIcp = mode === 'today' ? tIcp : m.avgIcpPerDay;
  const valOutreach = mode === 'today' ? tOutreach : m.avgOutreachPerDay;
  const valConvoToBook =
    mode === 'today'
      ? tConvos > 0
        ? (tBooked / tConvos) * 100
        : 0
      : m.convoToBookPct;
  const valShowRate =
    mode === 'today'
      ? tBooked > 0
        ? (tShowed / tBooked) * 100
        : 0
      : m.showRatePct;
  const valOfferRate =
    mode === 'today'
      ? tShowed > 0
        ? (tOffered / tShowed) * 100
        : 0
      : m.offerRatePct;
  const valCloseRate =
    mode === 'today'
      ? tOffered > 0
        ? (tClosed / tOffered) * 100
        : 0
      : m.closeRatePct;
  const valUpfrontCash =
    mode === 'today'
      ? tRev > 0
        ? (tCash / tRev) * 100
        : 0
      : m.upfrontCashPct;

  const rawDefs: {
    id: string;
    index: string;
    name: string;
    shortName: string;
    actual: number;
    target: number;
    actualFormatted: string;
    targetFormatted: string;
  }[] = [
    {
      id: 'icp',
      index: '01',
      name: 'Qualified ICP In / Day',
      shortName: 'ICP In/d',
      actual: valIcp,
      target: Math.max(1, Number(s.targetIcpPerDay) || 15),
      actualFormatted:
        mode === 'today' ? `${tIcp}` : `${valIcp.toFixed(1)}/d`,
      targetFormatted: `${s.targetIcpPerDay}/d`,
    },
    {
      id: 'outreach',
      index: '02',
      name: 'Qualified Outbound / Day',
      shortName: 'Outbound/d',
      actual: valOutreach,
      target: Math.max(1, Number(s.targetOutreachPerDay) || 30),
      actualFormatted:
        mode === 'today' ? `${tOutreach}` : `${valOutreach.toFixed(1)}/d`,
      targetFormatted: `${s.targetOutreachPerDay}/d`,
    },
    {
      id: 'book',
      index: '03',
      name: 'Convo to Booking %',
      shortName: 'Book %',
      actual: valConvoToBook,
      target: Math.max(0.5, Number(s.targetConvoToBookPct) || 5),
      actualFormatted: fmtPct(valConvoToBook),
      targetFormatted: `${s.targetConvoToBookPct}%`,
    },
    {
      id: 'show',
      index: '04',
      name: 'Call Show-Up Rate',
      shortName: 'Show %',
      actual: valShowRate,
      target: Math.max(1, Number(s.targetShowRatePct) || 85),
      actualFormatted: fmtPct(valShowRate),
      targetFormatted: `${s.targetShowRatePct}%`,
    },
    {
      id: 'offer',
      index: '05',
      name: 'Call Offer Rate',
      shortName: 'Offer %',
      actual: valOfferRate,
      target: Math.max(1, Number(s.targetOfferRatePct) || 70),
      actualFormatted: fmtPct(valOfferRate),
      targetFormatted: `${s.targetOfferRatePct}%`,
    },
    {
      id: 'close',
      index: '06',
      name: 'High-Ticket Close %',
      shortName: 'Close %',
      actual: valCloseRate,
      target: Math.max(1, Number(s.targetCloseRatePct) || 50),
      actualFormatted: fmtPct(valCloseRate),
      targetFormatted: `${s.targetCloseRatePct}%`,
    },
    {
      id: 'upfront',
      index: '07',
      name: 'Upfront Cash / Rev %',
      shortName: 'Upfront %',
      actual: valUpfrontCash,
      target: Math.max(1, Number(s.targetUpfrontCashPct) || 65),
      actualFormatted: fmtPct(valUpfrontCash),
      targetFormatted: `${s.targetUpfrontCashPct}%`,
    },
    {
      id: 'ltv',
      index: '08',
      name: 'Average Client LTV',
      shortName: 'Avg LTV',
      actual: m.avgHtLtv,
      target: Math.max(100, Number(s.targetLtv) || 6000),
      actualFormatted: fmtMoney(m.avgHtLtv),
      targetFormatted: fmtMoney(s.targetLtv),
    },
    {
      id: 'upsell',
      index: '09',
      name: 'Upsell / Upgrade Rate',
      shortName: 'Upsell %',
      actual: m.upsellPct,
      target: Math.max(1, Number(s.targetUpsellPct) || 15),
      actualFormatted: fmtPct(m.upsellPct),
      targetFormatted: `${s.targetUpsellPct}%`,
    },
    {
      id: 'cross',
      index: '10',
      name: 'Cross-Sell Rate',
      shortName: 'Cross-Sell',
      actual: m.crossSellPct,
      target: Math.max(1, Number(s.targetCrossSellPct) || 30),
      actualFormatted: fmtPct(m.crossSellPct),
      targetFormatted: `${s.targetCrossSellPct}%`,
    },
  ];

  let onTargetCount = 0;
  let closeCount = 0;
  let belowCount = 0;

  const items: KpiRadialItem[] = rawDefs.map((def) => {
    const pctRaw = def.target > 0 ? (def.actual / def.target) * 100 : 0;
    const pctCapped = Math.round(Math.min(100, Math.max(0, pctRaw)));
    let status: RadialKpiStatus = 'fail';
    let statusLabel = 'Below';
    let fill = '#ef4444';

    if (pctRaw >= 100) {
      status = 'pass';
      statusLabel = 'On Target';
      fill = '#10b981';
      onTargetCount++;
    } else if (pctRaw >= 70) {
      status = 'warn';
      statusLabel = 'Close';
      fill = '#f59e0b';
      closeCount++;
    } else {
      belowCount++;
    }

    return {
      id: def.id,
      index: def.index,
      name: def.name,
      shortName: def.shortName,
      actualFormatted: def.actualFormatted,
      targetFormatted: def.targetFormatted,
      pctCapped,
      pctRaw,
      status,
      statusLabel,
      fill,
    };
  });

  const overallPct =
    items.length > 0
      ? Math.round(
          items.reduce((acc, item) => acc + item.pctCapped, 0) / items.length
        )
      : 0;

  return {
    mode,
    overallPct,
    onTargetCount,
    closeCount,
    belowCount,
    hasTodayLog,
    items,
  };
}

export interface ProjectionPoint {
  day: number;
  date: string;
  label: string;
  projectedRev: number;
  baselineRev: number;
  projectedCash: number;
  projectedLeads: number;
  baselineLeads: number;
}

export interface ProjectionSummary {
  hasData: boolean;
  daysAnalyzed: number;
  avgDailyRev: number;
  avgDailyCash: number;
  avgDailyLeads: number;
  projected30dRev: number;
  baseline30dRev: number;
  projected30dCash: number;
  projected30dLeads: number;
  baseline30dLeads: number;
  revTrendPct: number;
  leadsTrendPct: number;
  points: ProjectionPoint[];
}

function dampedDailySlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  if (mean <= 0) return 0;

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }

  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return 0;

  const rawSlope = (n * sumXY - sumX * sumY) / denom;
  const confidence = Math.min(1, n / 14);
  const damped = rawSlope * confidence;
  const maxStep = mean * 0.025; // cap daily trend at +/-2.5% of daily average
  return Math.max(-maxStep, Math.min(maxStep, damped));
}

export function build30DayProjection(state: AppState): ProjectionSummary {
  const byDate: Record<
    string,
    { rev: number; cash: number; icpIn: number }
  > = {};

  for (const log of state.eodLogs) {
    if (!log.date) continue;
    if (!byDate[log.date]) {
      byDate[log.date] = { rev: 0, cash: 0, icpIn: 0 };
    }
    byDate[log.date].rev += Number(log.rev) || 0;
    byDate[log.date].cash += Number(log.cash) || 0;
    byDate[log.date].icpIn += Number(log.icpIn) || 0;
  }

  const sortedDates = Object.keys(byDate).sort();
  const daysAnalyzed = sortedDates.length;

  if (daysAnalyzed === 0) {
    return {
      hasData: false,
      daysAnalyzed: 0,
      avgDailyRev: 0,
      avgDailyCash: 0,
      avgDailyLeads: 0,
      projected30dRev: 0,
      baseline30dRev: 0,
      projected30dCash: 0,
      projected30dLeads: 0,
      baseline30dLeads: 0,
      revTrendPct: 0,
      leadsTrendPct: 0,
      points: [],
    };
  }

  const revSeries = sortedDates.map((d) => byDate[d].rev);
  const cashSeries = sortedDates.map((d) => byDate[d].cash);
  const leadsSeries = sortedDates.map((d) => byDate[d].icpIn);

  const avgDailyRev = revSeries.reduce((a, b) => a + b, 0) / daysAnalyzed;
  const avgDailyCash = cashSeries.reduce((a, b) => a + b, 0) / daysAnalyzed;
  const avgDailyLeads = leadsSeries.reduce((a, b) => a + b, 0) / daysAnalyzed;

  const revSlope = dampedDailySlope(revSeries);
  const cashSlope = dampedDailySlope(cashSeries);
  const leadsSlope = dampedDailySlope(leadsSeries);

  const points: ProjectionPoint[] = [];
  let cumProjRev = 0;
  let cumBaseRev = 0;
  let cumProjCash = 0;
  let cumProjLeads = 0;
  let cumBaseLeads = 0;

  for (let day = 1; day <= 30; day++) {
    const d = new Date();
    d.setDate(d.getDate() + day);
    const dateStr = d.toISOString().slice(0, 10);
    const label = `${dateStr.slice(5, 7)}/${dateStr.slice(8, 10)}`;

    const dayProjRev = Math.max(0, avgDailyRev + revSlope * day);
    const dayProjCash = Math.max(0, avgDailyCash + cashSlope * day);
    const dayProjLeads = Math.max(0, avgDailyLeads + leadsSlope * day);

    cumProjRev += dayProjRev;
    cumBaseRev += avgDailyRev;
    cumProjCash += dayProjCash;
    cumProjLeads += dayProjLeads;
    cumBaseLeads += avgDailyLeads;

    points.push({
      day,
      date: dateStr,
      label,
      projectedRev: Math.round(cumProjRev),
      baselineRev: Math.round(cumBaseRev),
      projectedCash: Math.round(cumProjCash),
      projectedLeads: Math.round(cumProjLeads),
      baselineLeads: Math.round(cumBaseLeads),
    });
  }

  const last = points[points.length - 1];
  const revTrendPct =
    last.baselineRev > 0
      ? ((last.projectedRev - last.baselineRev) / last.baselineRev) * 100
      : 0;
  const leadsTrendPct =
    last.baselineLeads > 0
      ? ((last.projectedLeads - last.baselineLeads) / last.baselineLeads) * 100
      : 0;

  return {
    hasData: true,
    daysAnalyzed,
    avgDailyRev,
    avgDailyCash,
    avgDailyLeads,
    projected30dRev: last.projectedRev,
    baseline30dRev: last.baselineRev,
    projected30dCash: last.projectedCash,
    projected30dLeads: last.projectedLeads,
    baseline30dLeads: last.baselineLeads,
    revTrendPct,
    leadsTrendPct,
    points,
  };
}

export function fmtMoney(n: number | undefined | null): string {
  const v = Number(n) || 0;
  return '$' + v.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export function fmtPct(n: number | undefined | null): string {
  const v = Number(n) || 0;
  return v.toFixed(1) + '%';
}

export function computeMetrics(state: AppState, windowDays: number): ComputedMetrics {
  const logs = [...state.eodLogs].sort((a, b) => b.date.localeCompare(a.date));
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - Number(windowDays || 30));
  const cutoffStr = cutoff.toISOString().slice(0, 10);

  const filtered = windowDays >= 9000 ? logs : logs.filter((l) => l.date >= cutoffStr);
  const daysLogged = Math.max(1, filtered.length);

  const sum = (key: keyof typeof filtered[0]) =>
    filtered.reduce((acc, row) => acc + (Number(row[key]) || 0), 0);

  const icpIn = sum('icpIn');
  const outreach = sum('outreach');
  const convos = sum('convos');
  const freebies = sum('freebies');
  const whopJoins = sum('whopJoins');
  const booked = sum('booked');
  const showed = sum('showed');
  const offered = sum('offered');
  const closed = sum('closed');
  const laydowns = sum('laydowns');
  const cash = sum('cash');
  const rev = sum('rev');
  const followUps = sum('followUps');
  const callsProposed = sum('callsProposed');
  const qualifiedCalls = sum('qualifiedCalls');
  const adSpend = sum('adSpend');
  const hoursWorked = sum('hoursWorked');

  const avgIcpPerDay = filtered.length > 0 ? icpIn / daysLogged : 0;
  const avgOutreachPerDay = filtered.length > 0 ? outreach / daysLogged : 0;
  const convoToBookPct = convos > 0 ? (booked / convos) * 100 : 0;
  const convoToWhopPct = convos > 0 ? (whopJoins / convos) * 100 : 0;
  const proposedToBookPct = callsProposed > 0 ? (booked / callsProposed) * 100 : 0;
  const qualifiedRatePct = booked > 0 ? (qualifiedCalls / booked) * 100 : 0;
  const qcToConvoPct = convos > 0 ? (qualifiedCalls / convos) * 100 : 0;
  const showRatePct = booked > 0 ? (showed / booked) * 100 : 0;
  const offerRatePct = showed > 0 ? (offered / showed) * 100 : 0;
  const closeRatePct = offered > 0 ? (closed / offered) * 100 : 0;
  const laydownPct = showed > 0 ? (laydowns / showed) * 100 : 0;
  const upfrontCashPct = rev > 0 ? (cash / rev) * 100 : 0;

  const adCashRoi = adSpend > 0 ? cash / adSpend : 0;
  const adRevRoi = adSpend > 0 ? rev / adSpend : 0;
  const costPerQualifiedCall =
    adSpend > 0 && qualifiedCalls > 0 ? adSpend / qualifiedCalls : 0;
  const costPerClose = adSpend > 0 && closed > 0 ? adSpend / closed : 0;
  const cashPerHour = hoursWorked > 0 ? cash / hoursWorked : 0;

  let contentDaysCount = 0;
  let withContentConvos = 0;
  let withoutContentDays = 0;
  let withoutContentConvos = 0;
  for (const row of filtered) {
    const c = row.contentOutput;
    const posted = Boolean(c && (c.ig || c.yt || c.story));
    if (posted) {
      contentDaysCount++;
      withContentConvos += Number(row.convos) || 0;
    } else {
      withoutContentDays++;
      withoutContentConvos += Number(row.convos) || 0;
    }
  }
  const avgConvosWithContent =
    contentDaysCount > 0 ? withContentConvos / contentDaysCount : 0;
  const avgConvosWithoutContent =
    withoutContentDays > 0 ? withoutContentConvos / withoutContentDays : 0;

  const activeClients = state.clients.filter((c) => c.status === 'active');
  const whopMembers = activeClients.filter((c) => c.tier === 'Low-Ticket Whop');
  const htClients = activeClients.filter((c) => c.tier !== 'Low-Ticket Whop');
  const crossSoldClients = activeClients.filter((c) => c.crossSold);

  const avgHtLtv =
    htClients.length > 0
      ? htClients.reduce((a, c) => a + (Number(c.ltv) || 0), 0) / htClients.length
      : state.settings.htPrice;
  const upsellPct =
    activeClients.length > 0 ? (htClients.length / activeClients.length) * 100 : 0;
  const crossSellPct =
    activeClients.length > 0 ? (crossSoldClients.length / activeClients.length) * 100 : 0;

  const whopMrr = whopMembers.length * (Number(state.settings.whopPrice) || 97);
  const totalMonthlyCash = whopMrr + cash;

  return {
    daysLogged,
    icpIn,
    outreach,
    convos,
    freebies,
    whopJoins,
    booked,
    showed,
    offered,
    closed,
    laydowns,
    cash,
    rev,
    followUps,
    callsProposed,
    qualifiedCalls,
    adSpend,
    hoursWorked,
    avgIcpPerDay,
    avgOutreachPerDay,
    convoToBookPct,
    convoToWhopPct,
    proposedToBookPct,
    qualifiedRatePct,
    qcToConvoPct,
    showRatePct,
    offerRatePct,
    closeRatePct,
    laydownPct,
    upfrontCashPct,
    adCashRoi,
    adRevRoi,
    costPerQualifiedCall,
    costPerClose,
    cashPerHour,
    contentDaysCount,
    avgConvosWithContent,
    avgConvosWithoutContent,
    avgHtLtv,
    upsellPct,
    crossSellPct,
    whopMrr,
    totalMonthlyCash,
    whopCount: whopMembers.length,
    htCount: htClients.length,
  };
}

export function diagnoseBottleneck(
  state: AppState,
  m: ComputedMetrics
): BottleneckDiagnosis {
  const s = state.settings;

  if (state.eodLogs.length === 0) {
    return {
      healthy: false,
      stage: 'No EOD Data Logged Yet',
      title: 'Start By Logging Your 2-Minute Daily EOD Numbers',
      why: 'Sustaining $100K/mo is impossible without daily tracking to pinpoint your exact funnel bottleneck.',
      actions: [
        'Open the 2-Min Daily EOD Log tab and record today’s outreach, ICP inbounds, and conversations.',
        'Add your active DM prospects to the Miro DM Flow & Pipeline board.',
        'Log your last 3 short-form reels in the Content, Ad Hooks & ICP tab.',
      ],
      tab: 'daily',
    };
  }

  if (m.adSpend > 0 && m.adCashRoi < 1.0 && m.daysLogged >= 3) {
    return {
      healthy: false,
      stage: `Paid Acquisition Alert: Ad Cash ROI at ${m.adCashRoi.toFixed(2)}x (${fmtMoney(m.adSpend)} spend)`,
      title: 'Fix This First: Paid Ad Spend Is Not Returning Cash Upfront',
      why: `You spent ${fmtMoney(m.adSpend)} with ${fmtMoney(m.cash)} collected upfront (${m.costPerQualifiedCall > 0 ? `${fmtMoney(m.costPerQualifiedCall)}/qualified call` : '0 qualified calls'}). Fix hook qualification before increasing budget.`,
      actions: [
        'Pause low-intent hooks and boost only your highest organic ICP-generating 5-second hook.',
        'Require prospects to review a pre-call asset before booking to raise qualified call %.',
        'Route unqualified clicks into Low-Ticket Whop to self-liquidate ad spend.',
      ],
      tab: 'content',
    };
  }

  if (m.avgIcpPerDay < s.targetIcpPerDay) {
    const contentHint =
      m.contentDaysCount < Math.ceil(m.daysLogged * 0.6)
        ? ` You only posted content on ${m.contentDaysCount}/${m.daysLogged} logged days.`
        : '';
    return {
      healthy: false,
      stage: `Bottleneck #1: Top-of-Funnel Qualified ICP Inbound (${m.avgIcpPerDay.toFixed(1)}/day vs ${s.targetIcpPerDay} target)`,
      title: 'Fix This First: Attracting Too Few Qualified ICP Leads Daily',
      why: `When qualified ICP inbound is below 10–30/day, your content is either too broad, inconsistent, or lacks proof of execution.${contentHint}`,
      actions: [
        'Stop posting generic tips. Post a Live Sales Call / Objection Handle Clip (FOMO + competence + curiosity).',
        'Post a Miro Board / System Breakdown screen-share + IG Story CTA to keep daily output consistent.',
        'Take the first 5 seconds of your highest-ICP organic reel and boost it or film a direct CTA body.',
      ],
      tab: 'content',
    };
  }

  if (m.avgOutreachPerDay < s.targetOutreachPerDay) {
    return {
      healthy: false,
      stage: `Bottleneck #2: Daily Qualified Outbound DMs (${m.avgOutreachPerDay.toFixed(1)}/day vs ${s.targetOutreachPerDay} target)`,
      title: 'Fix This First: Outbound DM Volume Is Below 30 Qualified Reachouts/Day',
      why: 'Even with strong inbound, hitting 30 qualified outbound DMs/day keeps your pipeline predictable.',
      actions: [
        'Click "Followed you from this reel" on IG and message 30 qualified profiles today.',
        'Never open with business—use a casual location, lifestyle, or observation opener.',
        'Send 1–3 freebies after rapport before pitching Whop or a call.',
      ],
      tab: 'pipeline',
    };
  }

  if (m.callsProposed >= 3 && m.proposedToBookPct < 40) {
    return {
      healthy: false,
      stage: `Bottleneck #3A: Proposed-to-Booked Transition (${fmtPct(m.proposedToBookPct)} — ${m.booked}/${m.callsProposed} calls)`,
      title: 'Fix This First: Prospects Agree to Help But Aren’t Booking the Calendar',
      why: `You proposed ${m.callsProposed} calls but only ${m.booked} booked (${fmtPct(m.proposedToBookPct)}). Tightening DM follow-ups and booking handoff recovers calls immediately.`,
      actions: [
        'Send two concrete time slots right after proposing the call instead of dropping a cold link.',
        'Follow up within 24 hours on every proposed call with a short Loom or case-study proof clip.',
        'Check your Follow-up volume in Daily Log to ensure warm convos aren’t going cold.',
      ],
      tab: 'pipeline',
    };
  }

  if (m.booked >= 2 && m.qualifiedCalls > 0 && m.qualifiedRatePct < 65) {
    return {
      healthy: false,
      stage: `Bottleneck #3B: Booking Qualification Rate (${fmtPct(m.qualifiedRatePct)} — ${m.qualifiedCalls}/${m.booked} qualified)`,
      title: 'Fix This First: Unqualified Bookings Are Clogging Your Sales Calendar',
      why: `Only ${m.qualifiedCalls} of ${m.booked} booked calls were qualified (${fmtPct(m.qualifiedRatePct)}). Disqualify beginners in DM into Whop before giving away 1-on-1 slots.`,
      actions: [
        'Ask current revenue/stage + willingness to invest in DM Step 5 before sharing the booking link.',
        'Route early-stage leads straight to Low-Ticket Whop instead of high-ticket discovery calls.',
        'Require 2+ freebies or YT asset consumption prior to confirming the calendar invite.',
      ],
      tab: 'pipeline',
    };
  }

  if (m.convoToBookPct < s.targetConvoToBookPct) {
    return {
      healthy: false,
      stage: `Bottleneck #3: Convo-to-Booking Rate (${fmtPct(m.convoToBookPct)} vs ${s.targetConvoToBookPct}% target)`,
      title: 'Fix This First: DM Conversations Are Stalling Before Booking',
      why: 'Below 5% convo-to-booking means you are pitching too early before building personal rapport and micro-commitments.',
      actions: [
        'Enforce the 7-Step Miro Flow: Casual Opener -> Personal Rapport -> Niche Sauce -> Ask Their Plan -> 3 Freebies -> Pitch.',
        'Route leads not ready for a $6K call into your Low-Ticket Whop so they warm up automatically.',
        'Review the Ghosted column in your Pipeline tab to eliminate your top drop-off reason.',
      ],
      tab: 'pipeline',
    };
  }

  if (m.showRatePct < s.targetShowRatePct && m.booked > 0) {
    return {
      healthy: false,
      stage: `Bottleneck #4: Call Show-Up Rate (${fmtPct(m.showRatePct)} vs ${s.targetShowRatePct}% standard)`,
      title: 'Fix This First: Prospects Book Calls But Don’t Show Up',
      why: 'Standard show-up benchmark is 85%. Below 85% means prospects are not sold on your authority between booking and the call.',
      actions: [
        'Send a personalized 60-second confirmation text + your best Client Case Study video 12 hours before the call.',
        'Require prospects to consume at least 2 of your 3 freebies before sending your booking link.',
        'Confirm time-zone and calendar acceptance in the DMs before ending the chat.',
      ],
      tab: 'pipeline',
    };
  }

  if (m.closeRatePct < s.targetCloseRatePct && m.offered > 0) {
    return {
      healthy: false,
      stage: `Bottleneck #5: Middle-of-Funnel Trust & Close Rate (${fmtPct(m.closeRatePct)} vs ${s.targetCloseRatePct}% target)`,
      title: 'Fix This First: Middle-of-Funnel Content Is Not Warming Buyers Enough',
      why: 'Under 50% close rate or fewer than 1 laydown per 3–4 calls signals a Middle-of-Funnel authority and proof gap.',
      actions: [
        'Publish 2 Client Interviews / Case Studies and 1 Morals & Values video this week.',
        'Invite your highest-scoring Whop members (Score 14+/20) to 10-minute upgrade calls.',
        'Downsell non-closers into your Low-Ticket Whop so they stay in your ecosystem.',
      ],
      tab: 'content',
    };
  }

  if (m.upfrontCashPct < s.targetUpfrontCashPct && m.rev > 0) {
    return {
      healthy: false,
      stage: `Bottleneck #6: Upfront Cash-to-Revenue % (${fmtPct(m.upfrontCashPct)} vs ${s.targetUpfrontCashPct}% target)`,
      title: 'Fix This First: Attracting Beginners & Low Upfront Cash',
      why: 'Low upfront order value happens when content targets beginners instead of operators who already have traction.',
      actions: [
        'Elevate content complexity (Miro breakdowns & advanced systems instead of beginner tips).',
        'Incentivize Pay-in-Full or 65%+ upfront deposits with a fast-action implementation bonus.',
        'Keep complete beginners in your Low-Ticket Whop until they generate cashflow.',
      ],
      tab: 'content',
    };
  }

  if (m.avgHtLtv < s.targetLtv) {
    return {
      healthy: false,
      stage: `Bottleneck #7: Client LTV & Ascension (${fmtMoney(m.avgHtLtv)} vs ${fmtMoney(s.targetLtv)} target)`,
      title: 'Fix This First: Increase Average Client LTV & Upsell/Cross-Sell Rate',
      why: 'Pricing & LTV is the highest lever available: cross-sells, upsells, and renewals multiply profit without adding calls.',
      actions: [
        'Check the Clients tab and pitch your High-Ticket Upgrade to Whop members scoring 14+/20.',
        'Introduce a 30% Cross-Sell (Done-For-You Templates / Automation Setup) at Week 4.',
        'Double down on your top 20% highest-scoring clients to lock in renewals and 10x case studies.',
      ],
      tab: 'clients',
    };
  }

  return {
    healthy: true,
    stage: 'All 10 Crucial KPIs On Target',
    title: 'Systems Green: Scale Traffic & Double Down on Top ICP Winners',
    why: 'Every stage of your funnel meets the benchmark. Your next lever is volume and case study multiplication.',
    actions: [
      'Take your #1 ICP-generating Reel hook (first 5 seconds), film a new body, and scale with daily volume or paid ads.',
      'Double down on your top-scoring clients (15+/20) to produce your next 10x testimonial.',
      'Audit weekly tasks in the "$100K Me" tab to eliminate any remaining low-leverage admin work.',
    ],
    tab: 'plan',
  };
}

export function answerCoachQuestion(
  question: string,
  state: AppState,
  m: ComputedMetrics
): string {
  const q = question.toLowerCase();
  const diag = diagnoseBottleneck(state, m);

  if (/roi|adspend|ad spend|ads|paid/.test(q)) {
    if (m.adSpend <= 0) {
      return `Currently running 100% organic ($0 ad spend logged in window). Once you boost your top 5-second IG hook, log daily Ad Spend in the EOD Log to automatically track Cost/Qualified Call, Cost/Close, and Cash ROI.`;
    }
    return `Ad Spend: ${fmtMoney(m.adSpend)} -> Cash ROI ${m.adCashRoi.toFixed(2)}x (Rev ROI ${m.adRevRoi.toFixed(2)}x). Cost per Qualified Call: ${fmtMoney(m.costPerQualifiedCall)} · Cost per Close: ${fmtMoney(m.costPerClose)}.`;
  }
  if (/qualif|propos|follow/.test(q)) {
    return `Setter Funnel: ${m.callsProposed} calls proposed -> ${m.booked} booked (${fmtPct(m.proposedToBookPct)}), with ${m.qualifiedCalls} qualified (${fmtPct(m.qualifiedRatePct)} quality · ${fmtPct(m.qcToConvoPct)} QC-to-Convo) and ${m.followUps} follow-ups logged.`;
  }
  if (/hour|time|leverage/.test(q)) {
    return m.hoursWorked > 0
      ? `You logged ${m.hoursWorked.toFixed(1)} hrs in this window generating ${fmtMoney(m.cashPerHour)}/hr cash leverage (${fmtMoney(m.cash)} total). Eliminate or outsource repeatable admin in "$100K Me" to push past $500–$1,000/hr.`
      : 'Log optional Hours Worked in your Daily EOD check-in to measure your true $/hour founder leverage.';
  }
  if (/close|objection|price/.test(q)) {
    return `Your current close rate is ${fmtPct(m.closeRatePct)} (target: ${state.settings.targetCloseRatePct}%). Biggest lever: post 2 client interviews + 1 morals/values reel this week to raise Middle-of-Funnel trust, and route non-closers into Whop so they self-liquidate.`;
  }
  if (/content|reel|video/.test(q)) {
    const topPost = [...state.posts].sort((a, b) => (b.icp || 0) - (a.icp || 0))[0];
    const liftInfo =
      m.contentDaysCount > 0 && m.avgConvosWithoutContent > 0
        ? ` Content output days average ${m.avgConvosWithContent.toFixed(1)} convos vs ${m.avgConvosWithoutContent.toFixed(1)} on off-days.`
        : '';
    return `Highest ICP format: ${topPost ? topPost.format : 'not enough data yet'}.${liftInfo} Rule: 15+ followers per 1,000 views = recreate immediately.`;
  }
  if (/dm|outreach|flow/.test(q)) {
    return 'Keep the 7-step Miro flow strict: casual non-business opener -> personal rapport -> niche sauce -> ask their plan -> 3 freebies -> pitch. Never pitch before step 5.';
  }
  if (/upgrade|upsell|whop/.test(q)) {
    return `Your Whop member upgrade rate is the fastest cash lever. Score every member 0–20 and invite 14+/20 to a 10-min call. ${m.whopCount} members at ${fmtMoney(state.settings.whopPrice)} = ${fmtMoney(m.whopMrr)}/mo baseline.`;
  }
  return `${diag.why} Priority actions: (1) ${diag.actions[0]} (2) ${diag.actions[1]} (3) ${diag.actions[2]}`;
}

export interface PredictiveGapItem {
  label: string;
  actualFormatted: string;
  idealFormatted: string;
  deltaFormatted: string;
  attainmentPct: number;
  status: 'ahead' | 'close' | 'behind';
}

export interface PredictiveBenchmarkPlan {
  targetMonthlyCash: number;
  effectiveLtv: number;
  effectiveUpfrontPct: number;
  effectiveConvoToBookPct: number;
  effectiveShowRatePct: number;
  effectiveOfferRatePct: number;
  effectiveCloseRatePct: number;
  cashPerClose: number;
  idealMonthlyCloses: number;
  idealMonthlyOffers: number;
  idealMonthlyShows: number;
  idealMonthlyBookings: number;
  idealMonthlyConvos: number;
  idealDailyCash: number;
  idealDailyBooked: number;
  idealDailyConvos: number;
  idealDailyOutreach: number;
  idealDailyIcp: number;
  actualDailyCash: number;
  projectedMonthlyCash: number;
  monthlyGap: number;
  paceAttainmentPct: number;
  overallStatus: 'On Pace' | 'Closing Gap' | 'Behind Pace';
  gaps: PredictiveGapItem[];
}

export function computePredictiveBenchmarks(
  state: AppState,
  m: ComputedMetrics
): PredictiveBenchmarkPlan {
  const s = state.settings;
  const targetMonthlyCash = Math.max(
    1000,
    Number(s.predictiveGoalMonthly) || 100000
  );

  const effectiveLtv = Math.max(
    500,
    m.avgHtLtv > 0 ? m.avgHtLtv : Number(s.targetLtv) || 6000
  );
  const effectiveUpfrontPct = Math.max(
    10,
    Math.min(
      100,
      m.rev > 0 ? m.upfrontCashPct : Number(s.targetUpfrontCashPct) || 65
    )
  );
  const effectiveConvoToBookPct = Math.max(
    1,
    m.convos > 0 && m.booked > 0
      ? m.convoToBookPct
      : Number(s.targetConvoToBookPct) || 5
  );
  const effectiveShowRatePct = Math.max(
    10,
    Math.min(
      100,
      m.booked > 0 ? m.showRatePct : Number(s.targetShowRatePct) || 85
    )
  );
  const effectiveOfferRatePct = Math.max(
    10,
    Math.min(
      100,
      m.showed > 0 ? m.offerRatePct : Number(s.targetOfferRatePct) || 70
    )
  );
  const effectiveCloseRatePct = Math.max(
    5,
    Math.min(
      100,
      m.offered > 0 ? m.closeRatePct : Number(s.targetCloseRatePct) || 50
    )
  );

  const cashPerClose = Math.max(
    1,
    (effectiveLtv * effectiveUpfrontPct) / 100
  );
  const netTargetCash = Math.max(0, targetMonthlyCash - m.whopMrr);

  const idealMonthlyCloses =
    netTargetCash > 0 ? Math.ceil(netTargetCash / cashPerClose) : 0;
  const idealMonthlyOffers =
    idealMonthlyCloses > 0
      ? Math.ceil(idealMonthlyCloses / (effectiveCloseRatePct / 100))
      : 0;
  const idealMonthlyShows =
    idealMonthlyOffers > 0
      ? Math.ceil(idealMonthlyOffers / (effectiveOfferRatePct / 100))
      : 0;
  const idealMonthlyBookings =
    idealMonthlyShows > 0
      ? Math.ceil(idealMonthlyShows / (effectiveShowRatePct / 100))
      : 0;
  const idealMonthlyConvos =
    idealMonthlyBookings > 0
      ? Math.ceil(idealMonthlyBookings / (effectiveConvoToBookPct / 100))
      : 0;

  const totalTopVol = Math.max(1, m.icpIn + m.outreach);
  const convoYieldRatio =
    m.convos > 0 ? Math.max(0.2, Math.min(0.85, m.convos / totalTopVol)) : 0.45;
  const icpShareRatio =
    m.icpIn + m.outreach > 0
      ? Math.max(0.25, Math.min(0.65, m.icpIn / totalTopVol))
      : 0.38;

  const idealDailyCash = targetMonthlyCash / 30;
  const idealDailyBooked = idealMonthlyBookings / 30;
  const idealDailyConvos = idealMonthlyConvos / 30;
  const idealDailyTopNeeded = idealDailyConvos / convoYieldRatio;
  const idealDailyIcp = Math.ceil(idealDailyTopNeeded * icpShareRatio);
  const idealDailyOutreach = Math.ceil(idealDailyTopNeeded * (1 - icpShareRatio));

  const hasLogs = state.eodLogs.length > 0;
  const actualDailyCash = hasLogs ? m.cash / m.daysLogged : 0;
  const actualDailyBooked = hasLogs ? m.booked / m.daysLogged : 0;
  const actualDailyConvos = hasLogs ? m.convos / m.daysLogged : 0;
  const actualDailyOutreach = hasLogs ? m.avgOutreachPerDay : 0;

  const projectedMonthlyCash = m.whopMrr + actualDailyCash * 30;
  const monthlyGap = projectedMonthlyCash - targetMonthlyCash;
  const paceAttainmentPct =
    targetMonthlyCash > 0 ? (projectedMonthlyCash / targetMonthlyCash) * 100 : 0;

  const overallStatus: PredictiveBenchmarkPlan['overallStatus'] =
    paceAttainmentPct >= 95
      ? 'On Pace'
      : paceAttainmentPct >= 65
        ? 'Closing Gap'
        : 'Behind Pace';

  const makeGap = (
    label: string,
    actual: number,
    ideal: number,
    formatter: (v: number) => string,
    deltaFormatter: (d: number) => string
  ): PredictiveGapItem => {
    const pct = ideal > 0 ? (actual / ideal) * 100 : 100;
    const diff = actual - ideal;
    return {
      label,
      actualFormatted: formatter(actual),
      idealFormatted: formatter(ideal),
      deltaFormatted: deltaFormatter(diff),
      attainmentPct: pct,
      status: pct >= 95 ? 'ahead' : pct >= 65 ? 'close' : 'behind',
    };
  };

  const gaps: PredictiveGapItem[] = [
    makeGap(
      'Daily Cash Pace',
      actualDailyCash,
      idealDailyCash,
      (v) => `${fmtMoney(v)}/d`,
      (d) => `${d >= 0 ? '+' : '-'}${fmtMoney(Math.abs(d))}/d`
    ),
    makeGap(
      'Daily Booked Calls',
      actualDailyBooked,
      idealDailyBooked,
      (v) => `${v.toFixed(1)}/d`,
      (d) => `${d >= 0 ? '+' : ''}${d.toFixed(1)}/d`
    ),
    makeGap(
      'Daily DM Convos',
      actualDailyConvos,
      idealDailyConvos,
      (v) => `${v.toFixed(1)}/d`,
      (d) => `${d >= 0 ? '+' : ''}${d.toFixed(1)}/d`
    ),
    makeGap(
      'Daily Outbound DMs',
      actualDailyOutreach,
      idealDailyOutreach,
      (v) => `${v.toFixed(0)}/d`,
      (d) => `${d >= 0 ? '+' : ''}${d.toFixed(0)}/d`
    ),
  ];

  return {
    targetMonthlyCash,
    effectiveLtv,
    effectiveUpfrontPct,
    effectiveConvoToBookPct,
    effectiveShowRatePct,
    effectiveOfferRatePct,
    effectiveCloseRatePct,
    cashPerClose,
    idealMonthlyCloses,
    idealMonthlyOffers,
    idealMonthlyShows,
    idealMonthlyBookings,
    idealMonthlyConvos,
    idealDailyCash,
    idealDailyBooked,
    idealDailyConvos,
    idealDailyOutreach,
    idealDailyIcp,
    actualDailyCash,
    projectedMonthlyCash,
    monthlyGap,
    paceAttainmentPct,
    overallStatus,
    gaps,
  };
}

