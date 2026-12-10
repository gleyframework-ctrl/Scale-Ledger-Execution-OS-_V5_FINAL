import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Calculator,
  Calendar,
  ClipboardList,
  Film,
  Menu,
  MessageSquare,
  Settings,
  Target,
  X,
} from 'lucide-react';
import {
  AppState,
  AuditTask,
  ClientTier,
  ContentPost,
  EodLog,
  LeadItem,
  LeadStage,
  SettingsState,
  TabId,
  TimeBlockItem,
  WeekDayKey,
} from './types';
import {
  getBlankState,
  getDefaultState,
  loadAppState,
  saveAppState,
  todayIso,
} from './data/defaultState';
import {
  computeMetrics,
  daysBetweenIso,
  diagnoseBottleneck,
  fmtMoney,
  getScoreTierKey,
} from './utils/metrics';
import { CommandTab } from './components/CommandTab';
import { TodayEodMetricField } from './components/DailyGoalsSection';
import { DailyLogTab } from './components/DailyLogTab';
import { PipelineTab } from './components/PipelineTab';
import { ContentTab } from './components/ContentTab';
import { ClientsTab } from './components/ClientsTab';
import { PlanMathTab } from './components/PlanMathTab';
import { CadenceTab } from './components/CadenceTab';
import { SettingsTab } from './components/SettingsTab';
import {
  AddClientModal,
  AddLeadModal,
  CoachModal,
  ConfirmModal,
  ExitInterviewModal,
} from './components/Modals';

interface ConfirmDialogState {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
}

const TAB_LABELS: Record<TabId, string> = {
  command: 'Home',
  daily: 'Daily Log',
  pipeline: 'DM Pipeline',
  content: 'Content',
  clients: 'Clients',
  plan: 'Goal Calculator',
  cadence: 'Weekly Plan',
  settings: 'Settings',
};

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabId>('command');
  const [windowDays, setWindowDays] = useState<number>(30);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Modals
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [addClientOpen, setAddClientOpen] = useState(false);
  const [coachOpen, setCoachOpen] = useState(false);
  const [exitClientId, setExitClientId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState>({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    onConfirm: () => {},
  });

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    const html = document.documentElement;
    if (state.theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }, [state.theme]);

  const metrics = useMemo(
    () => computeMetrics(state, windowDays),
    [state, windowDays]
  );

  const diagnosis = useMemo(
    () => diagnoseBottleneck(state, metrics),
    [state, metrics]
  );

  const hotWhopCount = useMemo(
    () =>
      state.clients.filter(
        (c) =>
          c.status === 'active' &&
          c.tier === 'Low-Ticket Whop' &&
          (c.scores || []).reduce((a, b) => a + b, 0) >= 14
      ).length,
    [state.clients]
  );

  const switchTab = (tab: TabId) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  // Handlers: EOD
  const handleAddEod = (entry: Omit<EodLog, 'id'>) => {
    setState((prev) => ({
      ...prev,
      eodLogs: [...prev.eodLogs, { ...entry, id: `eod_${Date.now()}` }],
    }));
    showToast('Daily EOD log saved and KPIs updated.');
  };

  const handleDeleteEod = (id: string) => {
    setState((prev) => ({
      ...prev,
      eodLogs: prev.eodLogs.filter((l) => l.id !== id),
    }));
    showToast('EOD entry removed.');
  };

  const handleImportEodLogs = (
    entries: Omit<EodLog, 'id'>[],
    sourceLabel?: string | null
  ) => {
    setState((prev) => {
      const existingByDate = new Map(prev.eodLogs.map((l) => [l.date, l]));
      const stamp = Date.now();
      entries.forEach((entry, idx) => {
        const existing = existingByDate.get(entry.date);
        existingByDate.set(entry.date, {
          ...entry,
          id: existing ? existing.id : `csv_${stamp}_${idx}`,
        });
      });
      const merged = Array.from(existingByDate.values()).sort((a, b) =>
        a.date.localeCompare(b.date)
      );
      return { ...prev, eodLogs: merged };
    });
    showToast(
      `Imported ${entries.length} active day${entries.length === 1 ? '' : 's'}${sourceLabel ? ` from ${sourceLabel}` : ''}.`
    );
  };

  const handleAdjustTodayMetric = (
    field: TodayEodMetricField,
    nextValue: number
  ) => {
    const todayStr = todayIso();
    const safeNext = Math.max(0, nextValue);

    setState((prev) => {
      const todayIndices = prev.eodLogs
        .map((l, idx) => (l.date === todayStr ? idx : -1))
        .filter((idx) => idx !== -1);

      if (todayIndices.length === 0) {
        return {
          ...prev,
          eodLogs: [
            ...prev.eodLogs,
            {
              id: `eod_${Date.now()}`,
              date: todayStr,
              icpIn: 0,
              outreach: 0,
              convos: 0,
              freebies: 0,
              whopJoins: 0,
              booked: 0,
              showed: 0,
              offered: 0,
              closed: 0,
              laydowns: 0,
              cash: 0,
              rev: 0,
              note: 'Logged via Daily Goals checklist.',
              [field]: safeNext,
            },
          ],
        };
      }

      const currentTotal = todayIndices.reduce(
        (acc, idx) => acc + (Number(prev.eodLogs[idx][field]) || 0),
        0
      );
      const delta = safeNext - currentTotal;
      const targetIdx = todayIndices[todayIndices.length - 1];

      const nextLogs = prev.eodLogs.map((log, idx) => {
        if (idx !== targetIdx) return log;
        return {
          ...log,
          [field]: Math.max(0, (Number(log[field]) || 0) + delta),
        };
      });

      return { ...prev, eodLogs: nextLogs };
    });
  };

  // Handlers: Pipeline
  const handleAddLead = (
    lead: Omit<LeadItem, 'id' | 'stage' | 'steps' | 'lostReason'>
  ) => {
    setState((prev) => ({
      ...prev,
      leads: [
        ...prev.leads,
        {
          ...lead,
          id: `ld_${Date.now()}`,
          stage: 'rapport',
          steps: [],
          lostReason: '',
        },
      ],
    }));
    showToast(`Added ${lead.name} to Miro DM Board.`);
  };

  const handleToggleLeadStep = (leadId: string, stepId: string) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => {
        if (l.id !== leadId) return l;
        const steps = l.steps || [];
        const nextSteps = steps.includes(stepId)
          ? steps.filter((s) => s !== stepId)
          : [...steps, stepId];
        return { ...l, steps: nextSteps };
      }),
    }));
  };

  const handleMoveLeadStage = (leadId: string, stage: LeadStage) => {
    setState((prev) => {
      const target = prev.leads.find((l) => l.id === leadId);
      const nextLeads = prev.leads.map((l) =>
        l.id === leadId ? { ...l, stage } : l
      );

      let nextClients = prev.clients;
      if (target && (stage === 'won_ht' || stage === 'won_whop')) {
        const exists = prev.clients.some(
          (c) => c.name === target.name && c.status === 'active'
        );
        if (!exists) {
          nextClients = [
            ...prev.clients,
            {
              id: `cl_${Date.now()}`,
              name: target.name,
              tier: stage === 'won_whop' ? 'Low-Ticket Whop' : 'High-Ticket Core',
              cash: Number(target.value) || 0,
              ltv: Number(target.value) || 0,
              scores: [0, 0, 0, 0, 0],
              onboarding: [false, false, false, false, false],
              crossSold: false,
              status: 'active',
              sentiment: 4,
              joinedAt: todayIso(),
              tierEnteredAt: todayIso(),
              scoreHistory: [],
              notes: target.opener ? [target.opener] : [],
            },
          ];
        }
      }

      return { ...prev, leads: nextLeads, clients: nextClients };
    });
  };

  const handleUpdateLostReason = (leadId: string, reason: string) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) =>
        l.id === leadId ? { ...l, lostReason: reason } : l
      ),
    }));
  };

  const handleDeleteLead = (leadId: string) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.filter((l) => l.id !== leadId),
    }));
    showToast('Lead removed.');
  };

  const handleCopyScript = (body: string, title: string) => {
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(body)
        .then(() => showToast(`Copied "${title}" to clipboard.`))
        .catch(() => showToast('Copy failed — select text manually.'));
    }
  };

  // Handlers: Content
  const handleAddPost = (post: Omit<ContentPost, 'id'>) => {
    setState((prev) => ({
      ...prev,
      posts: [...prev.posts, { ...post, id: `p_${Date.now()}` }],
    }));
    showToast('Short-form post logged.');
  };

  const handleDeletePost = (id: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== id),
    }));
  };

  const handleAddGroupTopic = (title: string, attendees: number) => {
    setState((prev) => ({
      ...prev,
      groupTopics: [
        ...prev.groupTopics,
        { id: `gt_${Date.now()}`, title, attendees },
      ],
    }));
  };

  const handleDeleteGroupTopic = (id: string) => {
    setState((prev) => ({
      ...prev,
      groupTopics: prev.groupTopics.filter((t) => t.id !== id),
    }));
  };

  const handleAddCompetitor = (creator: string, hook: string) => {
    setState((prev) => ({
      ...prev,
      competitors: [
        ...prev.competitors,
        { id: `c_${Date.now()}`, creator, hook },
      ],
    }));
  };

  const handleDeleteCompetitor = (id: string) => {
    setState((prev) => ({
      ...prev,
      competitors: prev.competitors.filter((c) => c.id !== id),
    }));
  };

  // Handlers: Clients
  const handleAddClient = (client: {
    name: string;
    tier: ClientTier;
    cash: number;
    ltv: number;
    sentiment: number;
    notes: string[];
  }) => {
    const today = todayIso();
    setState((prev) => ({
      ...prev,
      clients: [
        ...prev.clients,
        {
          id: `cl_${Date.now()}`,
          ...client,
          scores: [0, 0, 0, 0, 0],
          onboarding: [false, false, false, false, false],
          crossSold: false,
          status: 'active',
          joinedAt: today,
          tierEnteredAt: today,
          scoreHistory: [],
        },
      ],
    }));
    showToast(`Added ${client.name} to Clients.`);
  };

  const handleUpdateClientSentiment = (
    clientId: string,
    sentiment: number
  ) => {
    const clamped = Math.min(5, Math.max(1, Math.round(sentiment)));
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId ? { ...c, sentiment: clamped } : c
      ),
    }));
  };

  const handleToggleClientScore = (clientId: string, idx: number) => {
    const today = todayIso();
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => {
        if (c.id !== clientId) return c;
        const oldScores = [...(c.scores || [0, 0, 0, 0, 0])];
        const oldSum = oldScores.reduce((a, b) => a + b, 0);
        const oldBracket = getScoreTierKey(oldSum);

        const nextScores = [...oldScores];
        nextScores[idx] = ((Number(nextScores[idx]) || 0) + 1) % 5;
        const newSum = nextScores.reduce((a, b) => a + b, 0);
        const newBracket = getScoreTierKey(newSum);

        if (oldBracket !== newBracket) {
          const daysSpent = daysBetweenIso(c.tierEnteredAt || c.joinedAt, today);
          const nextHistory = [
            ...(c.scoreHistory || []),
            {
              bracket: oldBracket,
              daysSpent,
              outcome: 'progressed' as const,
            },
          ];
          return {
            ...c,
            scores: nextScores,
            tierEnteredAt: today,
            scoreHistory: nextHistory,
          };
        }

        return { ...c, scores: nextScores };
      }),
    }));
  };

  const handleToggleClientOnboarding = (clientId: string, idx: number) => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => {
        if (c.id !== clientId) return c;
        const onboarding = [
          ...(c.onboarding || [false, false, false, false, false]),
        ];
        onboarding[idx] = !onboarding[idx];
        return { ...c, onboarding };
      }),
    }));
  };

  const handleToggleCrossSell = (clientId: string) => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId ? { ...c, crossSold: !c.crossSold } : c
      ),
    }));
  };

  const handleUpgradeClient = (clientId: string) => {
    const client = state.clients.find((c) => c.id === clientId);
    if (!client) return;
    setConfirmState({
      open: true,
      title: 'Upgrade Member to High-Ticket',
      message: `Convert ${client.name} from Low-Ticket Whop to High-Ticket Core (${fmtMoney(state.settings.htPrice)} LTV)?`,
      confirmLabel: 'Upgrade to High-Ticket',
      danger: false,
      onConfirm: () => {
        const today = todayIso();
        setState((prev) => ({
          ...prev,
          clients: prev.clients.map((c) => {
            if (c.id !== clientId) return c;
            const total = (c.scores || []).reduce((a, b) => a + b, 0);
            const bracket = getScoreTierKey(total);
            const daysSpent = daysBetweenIso(c.tierEnteredAt || c.joinedAt, today);
            return {
              ...c,
              tier: 'High-Ticket Core',
              ltv: Math.max(
                Number(c.ltv) || 0,
                Number(prev.settings.htPrice) || 6000
              ),
              tierEnteredAt: today,
              scoreHistory: [
                ...(c.scoreHistory || []),
                { bracket, daysSpent, outcome: 'upgraded' },
              ],
            };
          }),
        }));
        setConfirmState((s) => ({ ...s, open: false }));
        showToast(`${client.name} upgraded to High-Ticket Core.`);
      },
    });
  };

  const handleConfirmChurn = (
    clientId: string,
    reason: string,
    fix: string
  ) => {
    const client = state.clients.find((c) => c.id === clientId);
    if (!client) return;
    const today = todayIso();
    setState((prev) => ({
      ...prev,
      exitInterviews: [
        ...prev.exitInterviews,
        {
          id: `ex_${Date.now()}`,
          name: client.name,
          tier: client.tier,
          date: today,
          reason,
          fix,
        },
      ],
      clients: prev.clients.map((c) => {
        if (c.id !== clientId) return c;
        const total = (c.scores || []).reduce((a, b) => a + b, 0);
        const bracket = getScoreTierKey(total);
        const daysSpent = daysBetweenIso(c.tierEnteredAt || c.joinedAt, today);
        return {
          ...c,
          status: 'churned',
          scoreHistory: [
            ...(c.scoreHistory || []),
            { bracket, daysSpent, outcome: 'churned' },
          ],
        };
      }),
    }));
    showToast('Exit interview logged and client marked churned.');
  };

  const handleDeleteClient = (clientId: string) => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== clientId),
    }));
    showToast('Client record removed.');
  };

  // Handlers: Cadence
  const handleUpdateCompass = (mission: string, standards: string) => {
    setState((prev) => ({
      ...prev,
      compass: { mission, standards },
    }));
  };

  const handleAddAuditTask = (
    task: string,
    action: AuditTask['action'],
    day?: WeekDayKey
  ) => {
    setState((prev) => ({
      ...prev,
      auditTasks: [
        ...prev.auditTasks,
        { id: `t_${Date.now()}`, task, action, done: false, day },
      ],
    }));
  };

  const handleMoveAuditTaskDay = (id: string, day?: WeekDayKey) => {
    setState((prev) => ({
      ...prev,
      auditTasks: prev.auditTasks.map((t) =>
        t.id === id ? { ...t, day } : t
      ),
    }));
  };

  const handleToggleAuditTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      auditTasks: prev.auditTasks.map((t) =>
        t.id === id ? { ...t, done: !t.done } : t
      ),
    }));
  };

  const handleDeleteAuditTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      auditTasks: prev.auditTasks.filter((t) => t.id !== id),
    }));
  };

  const handleApplyAutoSchedule = (
    assignments: { taskId: string; day: WeekDayKey }[],
    blocks: Omit<TimeBlockItem, 'id' | 'done'>[]
  ) => {
    const dayMap = new Map(assignments.map((a) => [a.taskId, a.day]));
    const stamp = Date.now();
    setState((prev) => ({
      ...prev,
      auditTasks: prev.auditTasks.map((t) =>
        dayMap.has(t.id) ? { ...t, day: dayMap.get(t.id) } : t
      ),
      timeBlocks: [
        ...(prev.timeBlocks || []),
        ...blocks.map((b, idx) => ({
          ...b,
          id: `tb_auto_${stamp}_${idx}`,
          done: false,
        })),
      ],
    }));
    showToast(
      `Applied optimized schedule (${assignments.length} audit moves, ${blocks.length} focus blocks).`
    );
  };

  // Handlers: Daily Habits
  const handleToggleDailyHabit = (habitId: string) => {
    const today = todayIso();
    setState((prev) => {
      const currentDayMap = prev.habitLogs?.[today] || {};
      return {
        ...prev,
        habitLogs: {
          ...(prev.habitLogs || {}),
          [today]: {
            ...currentDayMap,
            [habitId]: !currentDayMap[habitId],
          },
        },
      };
    });
  };

  const handleAddDailyHabit = (title: string, cue?: string) => {
    const id = `hab_${Date.now()}`;
    setState((prev) => ({
      ...prev,
      dailyHabits: [...(prev.dailyHabits || []), { id, title, cue }],
    }));
    showToast(`Added habit "${title}".`);
  };

  const handleDeleteDailyHabit = (habitId: string) => {
    setState((prev) => ({
      ...prev,
      dailyHabits: (prev.dailyHabits || []).filter((h) => h.id !== habitId),
    }));
    showToast('Habit removed.');
  };

  // Handlers: Daily Time-blocking
  const handleAddTimeBlock = (block: Omit<TimeBlockItem, 'id' | 'done'>) => {
    const id = `tb_${Date.now()}`;
    setState((prev) => ({
      ...prev,
      timeBlocks: [...(prev.timeBlocks || []), { ...block, id, done: false }],
    }));
    showToast(`Added time slot "${block.title}".`);
  };

  const handleToggleTimeBlock = (id: string) => {
    setState((prev) => ({
      ...prev,
      timeBlocks: (prev.timeBlocks || []).map((b) =>
        b.id === id ? { ...b, done: !b.done } : b
      ),
    }));
  };

  const handleDeleteTimeBlock = (id: string) => {
    setState((prev) => ({
      ...prev,
      timeBlocks: (prev.timeBlocks || []).filter((b) => b.id !== id),
    }));
    showToast('Time slot removed.');
  };

  // Handlers: Settings & Backup
  const handleUpdateSettings = (patch: Partial<SettingsState>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleToggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scale-ledger-backup-${todayIso()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('JSON backup exported.');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed.settings || !parsed.eodLogs) {
          throw new Error('Invalid Scale Ledger backup file.');
        }
        setState({ ...getDefaultState(), ...parsed });
        showToast('Backup restored successfully.');
      } catch (err) {
        showToast(
          `Import failed: ${err instanceof Error ? err.message : 'Unknown error'}`
        );
      }
    };
    reader.readAsText(file);
  };

  const requestClearDemo = () => {
    setConfirmState({
      open: true,
      title: 'Clear All Sample Data & Start Blank',
      message:
        'This removes all sample logs, leads, posts, and clients so you can enter your own numbers. Your benchmark settings remain intact.',
      confirmLabel: 'Start Blank',
      danger: true,
      onConfirm: () => {
        setState((prev) => ({
          ...getBlankState(),
          theme: prev.theme,
          settings: prev.settings,
        }));
        setConfirmState((s) => ({ ...s, open: false }));
        showToast('Workspace cleared. Ready for your own numbers.');
      },
    });
  };

  const requestRestoreSample = () => {
    setConfirmState({
      open: true,
      title: 'Reload Sample Blueprint Data',
      message:
        'Restore the default $100K Blueprint sample dataset across all tabs?',
      confirmLabel: 'Reload Sample Data',
      danger: false,
      onConfirm: () => {
        setState((prev) => ({
          ...getDefaultState(),
          theme: prev.theme,
        }));
        setConfirmState((s) => ({ ...s, open: false }));
        showToast('Sample blueprint dataset restored.');
      },
    });
  };

  const navGroups: {
    label: string;
    items: {
      id: TabId;
      label: string;
      Icon: React.FC<{ className?: string }>;
      meta?: string;
    }[];
  }[] = [
    {
      label: 'Run Daily',
      items: [
        {
          id: 'command',
          label: 'Home',
          Icon: Target,
          meta: diagnosis.healthy ? 'On Track' : '1 Fix',
        },
        {
          id: 'daily',
          label: 'Daily Log',
          Icon: ClipboardList,
          meta: `${state.eodLogs.length}d`,
        },
        {
          id: 'pipeline',
          label: 'DM Pipeline',
          Icon: MessageSquare,
          meta: `${state.leads.length}`,
        },
        {
          id: 'content',
          label: 'Content',
          Icon: Film,
          meta: `${state.posts.length}`,
        },
        {
          id: 'clients',
          label: 'Clients',
          Icon: Award,
          meta: hotWhopCount > 0 ? `${hotWhopCount} Hot` : undefined,
        },
      ],
    },
    {
      label: 'Plan & Setup',
      items: [
        {
          id: 'plan',
          label: 'Goal Calculator',
          Icon: Calculator,
        },
        {
          id: 'cadence',
          label: 'Weekly Plan',
          Icon: Calendar,
        },
        {
          id: 'settings',
          label: 'Settings',
          Icon: Settings,
        },
      ],
    },
  ];

  const exitClientName =
    state.clients.find((c) => c.id === exitClientId)?.name || '';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#090b10] dark:text-slate-100">
      {/* Sample Data Banner */}
      {!state.bannerDismissed && (
        <div className="border-b border-slate-200 dark:border-slate-800 bg-emerald-500/10 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="text-slate-800 dark:text-slate-200">
            <strong className="font-semibold">Sample numbers loaded:</strong>{' '}
            Try clicking around, or clear everything when you&apos;re ready to enter your own numbers.
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={requestClearDemo}
              className="px-3 py-1.5 rounded-md bg-red-600/15 hover:bg-red-600/25 text-red-700 dark:text-red-400 font-semibold text-xs whitespace-nowrap cursor-pointer"
            >
              Start Blank
            </button>
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({ ...prev, bannerDismissed: true }))
              }
              className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium hover:bg-slate-200/50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Hide
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 flex min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-[260px] shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] px-3 py-5">
          <div className="px-2.5 pb-4 mb-3 border-b border-slate-200 dark:border-slate-800">
            <h1 className="font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
              Scale Ledger × Execution OS
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Solo $100K/mo Whop &amp; High-Ticket OS
            </p>
          </div>

          <nav className="flex-1 space-y-5 overflow-y-auto" aria-label="Workspace navigation">
            {navGroups.map((group) => (
              <div key={group.label}>
                <div className="px-2.5 mb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map(({ id, label, Icon, meta }) => {
                    const active = activeTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => switchTab(id)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100 font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{label}</span>
                        </span>
                        {meta !== undefined && (
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                            {meta}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/60"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#11151f] border-r border-slate-200 dark:border-slate-800 px-3 py-5 flex flex-col z-10 overflow-y-auto">
              <div className="flex items-center justify-between px-2.5 pb-4 mb-3 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="font-display text-base font-extrabold text-slate-900 dark:text-slate-50">
                    Scale Ledger × Execution OS
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Solo $100K/mo OS
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Close navigation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="space-y-5">
                {navGroups.map((group) => (
                  <div key={group.label}>
                    <div className="px-2.5 mb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                      {group.label}
                    </div>
                    <div className="space-y-0.5">
                      {group.items.map(({ id, label, Icon, meta }) => {
                        const active = activeTab === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => switchTab(id)}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-lg text-sm transition-colors cursor-pointer ${
                              active
                                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 font-semibold'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <Icon className="w-4 h-4 shrink-0" />
                              <span>{label}</span>
                            </span>
                            {meta !== undefined && (
                              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                                {meta}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#11151f]/80 backdrop-blur px-4 sm:px-7 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap">
                  Scale Ledger
                </span>
                <span className="text-slate-400 hidden sm:inline">/</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {TAB_LABELS[activeTab]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activeTab !== 'command' ? (
                <button
                  type="button"
                  onClick={() => switchTab('command')}
                  className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Back Home
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => switchTab('daily')}
                  className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Log Today
                </button>
              )}
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto px-4 sm:px-7 py-6 pb-16">
            <div className="max-w-[1380px] mx-auto">
              {activeTab === 'command' && (
                <CommandTab
                  state={state}
                  windowDays={windowDays}
                  onChangeWindow={setWindowDays}
                  metrics={metrics}
                  diagnosis={diagnosis}
                  onSwitchTab={switchTab}
                  onOpenCoach={() => setCoachOpen(true)}
                  onUpgradeClient={handleUpgradeClient}
                  onAdjustTodayMetric={handleAdjustTodayMetric}
                />
              )}

              {activeTab === 'daily' && (
                <DailyLogTab
                  state={state}
                  metrics={metrics}
                  onAddLog={handleAddEod}
                  onImportLogs={handleImportEodLogs}
                  onDeleteLog={handleDeleteEod}
                  onNotify={showToast}
                />
              )}

              {activeTab === 'pipeline' && (
                <PipelineTab
                  state={state}
                  onOpenAddLead={() => setAddLeadOpen(true)}
                  onToggleStep={handleToggleLeadStep}
                  onMoveStage={handleMoveLeadStage}
                  onUpdateLostReason={handleUpdateLostReason}
                  onDeleteLead={handleDeleteLead}
                  onCopyScript={handleCopyScript}
                />
              )}

              {activeTab === 'content' && (
                <ContentTab
                  state={state}
                  onAddPost={handleAddPost}
                  onDeletePost={handleDeletePost}
                  onAddGroupTopic={handleAddGroupTopic}
                  onDeleteGroupTopic={handleDeleteGroupTopic}
                  onAddCompetitor={handleAddCompetitor}
                  onDeleteCompetitor={handleDeleteCompetitor}
                />
              )}

              {activeTab === 'clients' && (
                <ClientsTab
                  state={state}
                  onOpenAddClient={() => setAddClientOpen(true)}
                  onToggleScore={handleToggleClientScore}
                  onToggleOnboarding={handleToggleClientOnboarding}
                  onToggleCrossSell={handleToggleCrossSell}
                  onUpdateSentiment={handleUpdateClientSentiment}
                  onUpgradeClient={handleUpgradeClient}
                  onOpenExitInterview={(id) => setExitClientId(id)}
                  onDeleteClient={handleDeleteClient}
                />
              )}

              {activeTab === 'plan' && <PlanMathTab state={state} />}

              {activeTab === 'cadence' && (
                <CadenceTab
                  state={state}
                  metrics={metrics}
                  diagnosis={diagnosis}
                  onUpdateCompass={handleUpdateCompass}
                  onAddAuditTask={handleAddAuditTask}
                  onMoveAuditTaskDay={handleMoveAuditTaskDay}
                  onToggleAuditTask={handleToggleAuditTask}
                  onDeleteAuditTask={handleDeleteAuditTask}
                  onAddTimeBlock={handleAddTimeBlock}
                  onToggleTimeBlock={handleToggleTimeBlock}
                  onDeleteTimeBlock={handleDeleteTimeBlock}
                  onToggleDailyHabit={handleToggleDailyHabit}
                  onAddDailyHabit={handleAddDailyHabit}
                  onDeleteDailyHabit={handleDeleteDailyHabit}
                  onApplyAutoSchedule={handleApplyAutoSchedule}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsTab
                  state={state}
                  onUpdateSettings={handleUpdateSettings}
                  onToggleTheme={handleToggleTheme}
                  onExportJson={handleExportJson}
                  onImportJson={handleImportJson}
                  onRestoreSample={requestRestoreSample}
                  onWipeAll={requestClearDemo}
                />
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Modals */}
      <AddLeadModal
        open={addLeadOpen}
        onClose={() => setAddLeadOpen(false)}
        onAdd={handleAddLead}
      />

      <AddClientModal
        open={addClientOpen}
        onClose={() => setAddClientOpen(false)}
        onAdd={handleAddClient}
      />

      <ExitInterviewModal
        clientId={exitClientId}
        clientName={exitClientName}
        onClose={() => setExitClientId(null)}
        onConfirm={handleConfirmChurn}
      />

      <CoachModal
        open={coachOpen}
        onClose={() => setCoachOpen(false)}
        state={state}
        metrics={metrics}
      />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        danger={confirmState.danger}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
        onConfirm={confirmState.onConfirm}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-4 py-2.5 text-xs font-semibold shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
