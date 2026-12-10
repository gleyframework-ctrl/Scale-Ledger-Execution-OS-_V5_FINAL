export type TabId =
  | 'command'
  | 'daily'
  | 'pipeline'
  | 'content'
  | 'clients'
  | 'plan'
  | 'cadence'
  | 'settings';

export type ThemeMode = 'dark' | 'light';

export type LeadStage =
  | 'rapport'
  | 'freebies'
  | 'pitched'
  | 'won_whop'
  | 'won_ht'
  | 'ghosted';

export type ClientTier =
  | 'Low-Ticket Whop'
  | 'High-Ticket Core'
  | 'High-Ticket + Upsell';

export interface SettingsState {
  monthlyGoal: number;
  whopPrice: number;
  htPrice: number;
  targetIcpPerDay: number;
  targetOutreachPerDay: number;
  targetEngagementPerDay: number;
  targetConvoToBookPct: number;
  targetShowRatePct: number;
  targetOfferRatePct: number;
  targetCloseRatePct: number;
  targetUpfrontCashPct: number;
  targetLtv: number;
  targetUpsellPct: number;
  targetCrossSellPct: number;
  passMark: number;
  kpiAlertsEnabled: boolean;
  minDailyBooked: number;
  minDailyCash: number;
  minDailyIcp: number;
  minDailyOutreach: number;
  predictiveGoalMonthly: number;
}

export interface CompassState {
  mission: string;
  standards: string;
}

export type WeekDayKey =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export const WEEK_DAYS: { day: WeekDayKey; focus: string }[] = [
  { day: 'Monday', focus: 'Fulfillment' },
  { day: 'Tuesday', focus: 'Deep Sales' },
  { day: 'Wednesday', focus: 'Content' },
  { day: 'Thursday', focus: 'Sales Review' },
  { day: 'Friday', focus: 'Scorecard' },
  { day: 'Saturday', focus: 'Recovery / Prep' },
  { day: 'Sunday', focus: 'Weekly Reset' },
];

export interface AuditTask {
  id: string;
  task: string;
  action: 'Automate / Template' | 'Outsource ($15/reel)' | 'Eliminate';
  done: boolean;
  day?: WeekDayKey;
}

export interface DailyRetrospective {
  biggestBottleneck: string;
  changeTomorrow: string;
  savedAt: string;
}

export interface EodLog {
  id: string;
  date: string;
  icpIn: number;
  outreach: number;
  convos: number;
  freebies: number;
  whopJoins: number;
  booked: number;
  showed: number;
  offered: number;
  closed: number;
  laydowns: number;
  cash: number;
  rev: number;
  note: string;
  retrospective?: DailyRetrospective;
  followUps?: number;
  callsProposed?: number;
  qualifiedCalls?: number;
  adSpend?: number;
  hoursWorked?: number;
  contentOutput?: {
    ig?: boolean;
    yt?: boolean;
    story?: boolean;
  };
}

export interface LeadItem {
  id: string;
  name: string;
  source: string;
  stage: LeadStage;
  value: number;
  followup: string;
  opener: string;
  steps: string[];
  lostReason: string;
}

export interface ContentPost {
  id: string;
  title: string;
  format: string;
  views: number;
  followers: number;
  icp: number;
  whop: number;
}

export interface GroupTopic {
  id: string;
  title: string;
  attendees: number;
}

export interface CompetitorItem {
  id: string;
  creator: string;
  hook: string;
}

export type ScoreTierKey = '0-4' | '5-9' | '10-13' | '14-17' | '18-20';

export interface ScoreTierTransition {
  bracket: ScoreTierKey;
  daysSpent: number;
  outcome: 'progressed' | 'upgraded' | 'churned';
}

export interface ClientItem {
  id: string;
  name: string;
  tier: ClientTier;
  cash: number;
  ltv: number;
  scores: number[];
  onboarding: boolean[];
  crossSold: boolean;
  status: 'active' | 'churned';
  sentiment?: number;
  joinedAt?: string;
  tierEnteredAt?: string;
  scoreHistory?: ScoreTierTransition[];
  notes?: string[];
}

export interface ExitInterview {
  id: string;
  name: string;
  tier: ClientTier;
  date: string;
  reason: string;
  fix: string;
}

export interface CourseStep {
  text: string;
  done: boolean;
}

export interface CourseLesson {
  id: string;
  phase: string;
  title: string;
  summary: string;
  rubric: string;
  steps: CourseStep[];
}

export interface PowVaultEntry {
  id: string;
  lessonId: string;
  lessonTitle: string;
  date: string;
  score: number;
  submission: string;
  feedback: string;
}

export interface DailyHabit {
  id: string;
  title: string;
  cue?: string;
}

export interface TimeBlockItem {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  title: string;
  focus: string;
  done: boolean;
}

export interface AppState {
  theme: ThemeMode;
  bannerDismissed: boolean;
  activeLessonId: string;
  settings: SettingsState;
  compass: CompassState;
  auditTasks: AuditTask[];
  dailyHabits: DailyHabit[];
  habitLogs: Record<string, Record<string, boolean>>;
  timeBlocks: TimeBlockItem[];
  eodLogs: EodLog[];
  leads: LeadItem[];
  posts: ContentPost[];
  groupTopics: GroupTopic[];
  competitors: CompetitorItem[];
  clients: ClientItem[];
  exitInterviews: ExitInterview[];
  course: CourseLesson[];
  powVault: PowVaultEntry[];
}

export interface ComputedMetrics {
  daysLogged: number;
  icpIn: number;
  outreach: number;
  convos: number;
  freebies: number;
  whopJoins: number;
  booked: number;
  showed: number;
  offered: number;
  closed: number;
  laydowns: number;
  cash: number;
  rev: number;
  followUps: number;
  callsProposed: number;
  qualifiedCalls: number;
  adSpend: number;
  hoursWorked: number;
  avgIcpPerDay: number;
  avgOutreachPerDay: number;
  convoToBookPct: number;
  convoToWhopPct: number;
  proposedToBookPct: number;
  qualifiedRatePct: number;
  qcToConvoPct: number;
  showRatePct: number;
  offerRatePct: number;
  closeRatePct: number;
  laydownPct: number;
  upfrontCashPct: number;
  adCashRoi: number;
  adRevRoi: number;
  costPerQualifiedCall: number;
  costPerClose: number;
  cashPerHour: number;
  contentDaysCount: number;
  avgConvosWithContent: number;
  avgConvosWithoutContent: number;
  avgHtLtv: number;
  upsellPct: number;
  crossSellPct: number;
  whopMrr: number;
  totalMonthlyCash: number;
  whopCount: number;
  htCount: number;
}

export interface BottleneckDiagnosis {
  healthy: boolean;
  stage: string;
  title: string;
  why: string;
  actions: string[];
  tab: TabId;
}

export const DM_FLOW_STEPS = [
  { id: 'casual_opener', label: '1. Casual Non-Biz Opener' },
  { id: 'personal_rapport', label: '2. Personal Rapport' },
  { id: 'inbound_trigger', label: '3. Story / Inbound Trigger' },
  { id: 'dropped_sauce', label: '4. Niche Sauce Dropped' },
  { id: 'asked_plan', label: '5. Asked Their Plan' },
  { id: 'three_freebies', label: '6. Sent 3 Freebies' },
  { id: 'pitched', label: '7. Pitched Call / Whop' },
] as const;

export const ONBOARDING_STEPS = [
  '24h Warm Welcome Call',
  'Systems & Tracker Setup',
  '180-Day Custom Roadmap',
  '4 Weekly Check-ins Booked',
  'Posted First Win in Public Chat',
] as const;

export const SCORE_PILLARS = [
  'Attendance',
  'Progress',
  'Community',
  '1:1 Execution',
  'Network',
] as const;

export const SCORE_TIERS: {
  key: ScoreTierKey;
  label: string;
  shortLabel: string;
  min: number;
  max: number;
}[] = [
  { key: '0-4', label: '0–4 Onboarding', shortLabel: '0–4', min: 0, max: 4 },
  { key: '5-9', label: '5–9 Early Traction', shortLabel: '5–9', min: 5, max: 9 },
  { key: '10-13', label: '10–13 Implementing', shortLabel: '10–13', min: 10, max: 13 },
  { key: '14-17', label: '14–17 Hot Upgrade', shortLabel: '14–17', min: 14, max: 17 },
  { key: '18-20', label: '18–20 Case Study', shortLabel: '18–20', min: 18, max: 20 },
];

export const PIPELINE_COLUMNS: { key: LeadStage; title: string }[] = [
  { key: 'rapport', title: '1. Casual Rapport (No Biz)' },
  { key: 'freebies', title: '2. Sauce & 3 Freebies' },
  { key: 'pitched', title: '3. Pitched / Call Booked' },
  { key: 'won_whop', title: '4. Joined Low-Ticket Whop' },
  { key: 'won_ht', title: '5. Won High-Ticket ($6K+)' },
  { key: 'ghosted', title: '6. Ghosted / Did Not Book' },
];

export const DM_SCRIPTS = [
  {
    title: '1. Casual Non-Business Opener (Pattern Interrupt)',
    body: 'Yo bro, saw your story in [City / Gym / Cafe] — are you based out there full-time or just visiting? Looks unreal.',
  },
  {
    title: '2. Transition From Rapport → 3 Freebies Flow',
    body: "Love that man. Saw you're scaling your offer right now — I actually mapped out the exact 10-KPI Looker tracker + Miro DM flowchart we use to book laydown calls. Mind if I send the link over? No catch.",
  },
  {
    title: '3. Whop Member Score 15+/20 → 10-Min Upgrade Invite',
    body: "Bro, saw you crushed Phase 1 & 2 inside the Whop and hit a 17/20 on our leaderboard. You're clearly implementing fast. We have 3 spots open on the 10-min 1-on-1 upgrade call this week — want me to send the link?",
  },
];

export const WEEKLY_CADENCE = [
  {
    day: 'Monday',
    title: 'Fulfillment Day',
    tasks: [
      'Score every active Whop member & client (0–20)',
      'Invite every 14+/20 Whop member to a 10-min upgrade call',
      'Check Whop community for stuck students & DM support',
      'Review exit interviews from last week',
    ],
  },
  {
    day: 'Tuesday',
    title: 'Deep Sales Day',
    tasks: [
      'Review Miro DM board & send 30+ outbound DMs',
      'Prep 1:1 client calls and objection handles',
      'Follow up with every pitched-but-not-closed lead',
      'Log new wins in Public Wins channel',
    ],
  },
  {
    day: 'Wednesday',
    title: 'Content Day',
    tasks: [
      'Post 1 Sales Call / Objection Clip',
      'Post 1 Miro System Breakdown',
      'Log post performance in Content tab',
      'Check format leaderboard — replicate top ICP format',
    ],
  },
  {
    day: 'Thursday',
    title: 'Sales Review Day',
    tasks: [
      'Review 10 KPIs vs targets in Command Center',
      'Audit loss reasons on any ghosted leads',
      'Send confirmation assets to next week’s booked calls',
      'Check Whop MRR + High-Ticket contracted revenue',
    ],
  },
  {
    day: 'Friday',
    title: 'Scorecard Day',
    tasks: [
      'Weekly EOD totals vs targets',
      'Identify the single #1 bottleneck this week',
      'Pick 1 thing to outsource / automate from the audit list',
      'Review call recordings — what to stop/start',
    ],
  },
];

export const CONTENT_FORMATS = [
  'Sales Call / Objection Clip',
  'Miro Board / System Breakdown',
  'POV: Big Win + Lifestyle',
  'Client Interview / Case Study',
  'Morals, Values & Story',
];
