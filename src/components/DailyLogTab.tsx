import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Trash2, Upload } from 'lucide-react';
import { AppState, ComputedMetrics, EodLog } from '../types';
import { todayIso } from '../data/defaultState';
import { fmtMoney, fmtPct } from '../utils/metrics';
import { parseSalesKpiCsv } from '../utils/salesCsvImport';

interface DailyLogTabProps {
  state: AppState;
  metrics: ComputedMetrics;
  onAddLog: (entry: Omit<EodLog, 'id'>) => void;
  onImportLogs: (entries: Omit<EodLog, 'id'>[], sourceLabel?: string | null) => void;
  onDeleteLog: (id: string) => void;
  onNotify?: (msg: string) => void;
}

export const DailyLogTab: React.FC<DailyLogTabProps> = ({
  state,
  metrics: m,
  onAddLog,
  onImportLogs,
  onDeleteLog,
  onNotify,
}) => {
  const [date, setDate] = useState(todayIso());
  const [icpIn, setIcpIn] = useState(14);
  const [outreach, setOutreach] = useState(30);
  const [convos, setConvos] = useState(18);
  const [freebies, setFreebies] = useState(11);
  const [whopJoins, setWhopJoins] = useState(2);
  const [booked, setBooked] = useState(1);
  const [showed, setShowed] = useState(1);
  const [offered, setOffered] = useState(1);
  const [closed, setClosed] = useState(1);
  const [laydowns, setLaydowns] = useState(1);
  const [cash, setCash] = useState(4000);
  const [rev, setRev] = useState(6000);
  const [note, setNote] = useState('');

  // Smart optional fields (collapsed by default to keep 2-minute check-in fast)
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [postedIg, setPostedIg] = useState(true);
  const [postedYt, setPostedYt] = useState(false);
  const [postedStory, setPostedStory] = useState(true);
  const [followUps, setFollowUps] = useState(6);
  const [callsProposed, setCallsProposed] = useState(3);
  const [qualifiedCalls, setQualifiedCalls] = useState(1);
  const [adSpend, setAdSpend] = useState(0);
  const [hoursWorked, setHoursWorked] = useState(5);

  const handleCsvUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const result = parseSalesKpiCsv(String(reader.result));
        if (result.entries.length === 0) {
          onNotify?.('No active rows found in that CSV file.');
          return;
        }
        onImportLogs(result.entries, result.detectedMonthLabel);
      } catch (err) {
        onNotify?.(
          `CSV import failed: ${err instanceof Error ? err.message : 'Invalid format'}`
        );
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddLog({
      date,
      icpIn: Number(icpIn) || 0,
      outreach: Number(outreach) || 0,
      convos: Number(convos) || 0,
      freebies: Number(freebies) || 0,
      whopJoins: Number(whopJoins) || 0,
      booked: Number(booked) || 0,
      showed: Number(showed) || 0,
      offered: Number(offered) || 0,
      closed: Number(closed) || 0,
      laydowns: Number(laydowns) || 0,
      cash: Number(cash) || 0,
      rev: Number(rev) || 0,
      followUps: Number(followUps) || 0,
      callsProposed: Number(callsProposed) || 0,
      qualifiedCalls: Number(qualifiedCalls) || 0,
      adSpend: Number(adSpend) || 0,
      hoursWorked: Number(hoursWorked) || 0,
      contentOutput: { ig: postedIg, yt: postedYt, story: postedStory },
      note: note.trim(),
    });
    setNote('');
  };

  const topTotal = Math.max(1, m.icpIn + m.outreach);
  const stages = [
    {
      label: '1. New Leads + DMs Sent',
      count: m.icpIn + m.outreach,
      pct: state.eodLogs.length ? 100 : 0,
      note: `${m.icpIn} inbound · ${m.outreach} DMs sent`,
    },
    {
      label: '2. DM Chats Started',
      count: m.convos,
      pct: (m.convos / topTotal) * 100,
      note: 'Replied & chatting',
    },
    {
      label: '3. Free Guides Sent',
      count: m.freebies,
      pct: m.convos > 0 ? (m.freebies / m.convos) * 100 : 0,
      note: '% of chats',
    },
    {
      label: '4A. Joined Low-Ticket Whop',
      count: m.whopJoins,
      pct: m.convos > 0 ? (m.whopJoins / m.convos) * 100 : 0,
      note: 'Monthly members',
    },
    {
      label: '4B. Sales Calls Booked',
      count: m.booked,
      pct: m.convoToBookPct,
      note: 'Goal: 5%+ of chats',
    },
    {
      label: '5. Showed Up to Call',
      count: m.showed,
      pct: m.showRatePct,
      note: 'Goal: 85%+ showed',
    },
    {
      label: '6. High-Ticket Sales',
      count: m.closed,
      pct: m.closeRatePct,
      note: 'Goal: 50%+ closed',
    },
  ];

  const sortedLogs = [...state.eodLogs].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const inputCls =
    'w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-emerald-500';
  const labelCls =
    'block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            Daily Log
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Enter today&apos;s numbers in 2 minutes to update your scoreboard and see where leads drop off.
          </p>
        </div>

        <label className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11151f] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5 text-emerald-500" />
          Import CSV
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleCsvUpload(f);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Form */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Log Today&apos;s Numbers
            </h3>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              2-minute check-in
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>1. Qualified Leads In</label>
                <input
                  type="number"
                  min={0}
                  value={icpIn}
                  onChange={(e) => setIcpIn(Number(e.target.value))}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>2. Outbound DMs Sent</label>
                <input
                  type="number"
                  min={0}
                  value={outreach}
                  onChange={(e) => setOutreach(Number(e.target.value))}
                  className={inputCls}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>3. New DM Chats</label>
                <input
                  type="number"
                  min={0}
                  value={convos}
                  onChange={(e) => setConvos(Number(e.target.value))}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Free Guides Sent</label>
                <input
                  type="number"
                  min={0}
                  value={freebies}
                  onChange={(e) => setFreebies(Number(e.target.value))}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Whop Joins</label>
                <input
                  type="number"
                  min={0}
                  value={whopJoins}
                  onChange={(e) => setWhopJoins(Number(e.target.value))}
                  className={inputCls}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>4. Calls Booked</label>
                <input
                  type="number"
                  min={0}
                  value={booked}
                  onChange={(e) => setBooked(Number(e.target.value))}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>5. Showed Up</label>
                <input
                  type="number"
                  min={0}
                  value={showed}
                  onChange={(e) => setShowed(Number(e.target.value))}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>6. Offers Made</label>
                <input
                  type="number"
                  min={0}
                  value={offered}
                  onChange={(e) => setOffered(Number(e.target.value))}
                  className={inputCls}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className={labelCls}>7. Sales Closed</label>
                <input
                  type="number"
                  min={0}
                  value={closed}
                  onChange={(e) => setClosed(Number(e.target.value))}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Easy Closes</label>
                <input
                  type="number"
                  min={0}
                  value={laydowns}
                  onChange={(e) => setLaydowns(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>8. Cash Collected ($)</label>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={cash}
                  onChange={(e) => setCash(Number(e.target.value))}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>9. Total Deal Value ($)</label>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={rev}
                  onChange={(e) => setRev(Number(e.target.value))}
                  className={inputCls}
                  required
                />
              </div>
            </div>

            {/* Content Output Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] px-3 py-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Posted Today
              </span>
              <div className="flex items-center gap-2">
                {[
                  { label: 'IG Reel', active: postedIg, toggle: () => setPostedIg((v) => !v) },
                  { label: 'YouTube', active: postedYt, toggle: () => setPostedYt((v) => !v) },
                  { label: 'IG Story', active: postedStory, toggle: () => setPostedStory((v) => !v) },
                ].map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    aria-pressed={c.active}
                    onClick={c.toggle}
                    className={`h-7 px-2.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                      c.active
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11151f] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Collapsible Optional Setter Granularity, Ad Spend & Hours */}
            <div>
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                {showAdvanced ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
                Optional: Follow-Ups, Ad Spend &amp; Hours Worked
              </button>

              {showAdvanced && (
                <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-5 gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d1018] p-3">
                  <div>
                    <label className={labelCls}>Follow-ups</label>
                    <input
                      type="number"
                      min={0}
                      value={followUps}
                      onChange={(e) => setFollowUps(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Proposed</label>
                    <input
                      type="number"
                      min={0}
                      value={callsProposed}
                      onChange={(e) => setCallsProposed(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Qualified</label>
                    <input
                      type="number"
                      min={0}
                      value={qualifiedCalls}
                      onChange={(e) => setQualifiedCalls(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Ad Spend ($)</label>
                    <input
                      type="number"
                      min={0}
                      step={25}
                      value={adSpend}
                      onChange={(e) => setAdSpend(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Hours</label>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={hoursWorked}
                      onChange={(e) => setHoursWorked(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className={labelCls}>
                Quick Note (What worked today &amp; what got in the way)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Sales call clip reel brought 9 DMs; 1 Whop member upgraded."
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Save Today&apos;s Log
            </button>
          </form>
        </section>

        {/* Funnel Waterfall */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Where Leads Drop Off
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Last 30 Days
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {stages.map((st) => (
              <div
                key={st.label}
                className="py-3 grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3 text-sm"
              >
                <div className="sm:col-span-5 font-medium text-slate-800 dark:text-slate-200">
                  {st.label}
                </div>
                <div className="sm:col-span-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{
                        width: `${st.count > 0 ? Math.min(100, Math.max(4, st.pct)) : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="sm:col-span-2 text-right font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {st.count} ({fmtPct(st.pct)})
                </div>
                <div className="sm:col-span-2 text-right text-xs text-slate-500 dark:text-slate-400">
                  {st.note}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Historical Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Past Daily Logs
          </h3>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {sortedLogs.length} entries
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-[#0d1018] text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3 text-right">ICP In</th>
                <th className="py-2.5 px-3 text-right">Outbound</th>
                <th className="py-2.5 px-3 text-right">Convos</th>
                <th className="py-2.5 px-3 text-right">Freebies</th>
                <th className="py-2.5 px-3 text-right">Whop</th>
                <th className="py-2.5 px-3 text-right">Booked</th>
                <th className="py-2.5 px-3 text-right">Showed</th>
                <th className="py-2.5 px-3 text-right">Offered</th>
                <th className="py-2.5 px-3 text-right">Closed (Laydown)</th>
                <th className="py-2.5 px-3 text-right">Upfront Cash</th>
                <th className="py-2.5 px-3 text-right">Contracted Rev</th>
                <th className="py-2.5 px-3">Note</th>
                <th className="py-2.5 px-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {sortedLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={14}
                    className="py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No EOD logs recorded yet. Submit today&apos;s counts above to start tracking your funnel.
                  </td>
                </tr>
              ) : (
                sortedLogs.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/20"
                  >
                    <td className="py-2.5 px-3 font-mono text-xs whitespace-nowrap">
                      <div>{row.date}</div>
                      {row.contentOutput &&
                        (row.contentOutput.ig ||
                          row.contentOutput.yt ||
                          row.contentOutput.story) && (
                          <div className="text-[10px] font-sans text-emerald-600 dark:text-emerald-400">
                            {[
                              row.contentOutput.ig ? 'IG' : null,
                              row.contentOutput.yt ? 'YT' : null,
                              row.contentOutput.story ? 'Story' : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right">{row.icpIn}</td>
                    <td className="py-2.5 px-3 font-mono text-right">{row.outreach}</td>
                    <td className="py-2.5 px-3 font-mono text-right">{row.convos}</td>
                    <td className="py-2.5 px-3 font-mono text-right">{row.freebies}</td>
                    <td className="py-2.5 px-3 font-mono text-right text-blue-600 dark:text-blue-400 font-semibold">
                      {row.whopJoins}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right whitespace-nowrap">
                      {row.booked}
                      {typeof row.qualifiedCalls === 'number' &&
                      row.qualifiedCalls > 0 ? (
                        <span className="ml-1 text-[11px] text-slate-500 dark:text-slate-400">
                          ({row.qualifiedCalls}Q)
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right">{row.showed}</td>
                    <td className="py-2.5 px-3 font-mono text-right">{row.offered}</td>
                    <td className="py-2.5 px-3 font-mono text-right text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">
                      {row.closed} ({row.laydowns || 0})
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      {fmtMoney(row.cash)}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right whitespace-nowrap">
                      {fmtMoney(row.rev)}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-400 max-w-xs">
                      <div className="truncate">{row.note || '—'}</div>
                      {row.retrospective && (
                        <div className="mt-1 space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <div className="truncate" title={row.retrospective.biggestBottleneck}>
                            <span className="font-semibold text-amber-700 dark:text-amber-400">
                              Bottleneck:
                            </span>{' '}
                            {row.retrospective.biggestBottleneck}
                          </div>
                          <div className="truncate" title={row.retrospective.changeTomorrow}>
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                              Next:
                            </span>{' '}
                            {row.retrospective.changeTomorrow}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => onDeleteLog(row.id)}
                        className="p-1.5 rounded text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                        aria-label={`Delete log for ${row.date}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
