import { AppState } from '../types';

export const STORAGE_KEY = 'scale_ledger_exec_os_v5';

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export function getDefaultState(): AppState {
  const today = todayIso();
  return {
    theme: 'dark',
    bannerDismissed: false,
    activeLessonId: 'L1',
    settings: {
      monthlyGoal: 50000,
      whopPrice: 97,
      htPrice: 6000,
      targetIcpPerDay: 15,
      targetOutreachPerDay: 30,
      targetEngagementPerDay: 20,
      targetConvoToBookPct: 5,
      targetShowRatePct: 85,
      targetOfferRatePct: 70,
      targetCloseRatePct: 50,
      targetUpfrontCashPct: 65,
      targetLtv: 6000,
      targetUpsellPct: 15,
      targetCrossSellPct: 30,
      passMark: 75,
      kpiAlertsEnabled: true,
      minDailyBooked: 2,
      minDailyCash: 5000,
      minDailyIcp: 15,
      minDailyOutreach: 30,
      predictiveGoalMonthly: 100000,
    },
    compass: {
      mission:
        'Help 1,000 solo creators & consultants build automated, system-driven $30K–$100K/mo businesses without bloated teams.',
      standards:
        '1. Fill out the 2-minute EOD log daily. 2. Never open outbound DMs with business pitch. 3. Only scale content formats proven by ICP lead data.',
    },
    auditTasks: [
      {
        id: 't1',
        task: 'Manually cutting silences & captions on raw Reels',
        action: 'Outsource ($15/reel)',
        done: true,
        day: 'Wednesday',
      },
      {
        id: 't2',
        task: 'Answering repetitive onboarding questions in DMs',
        action: 'Automate / Template',
        done: false,
        day: 'Monday',
      },
      {
        id: 't3',
        task: 'Copying CRM notes between DM threads and call prep docs',
        action: 'Automate / Template',
        done: false,
        day: 'Tuesday',
      },
      {
        id: 't4',
        task: 'Manually compiling weekly EOD totals into slide deck',
        action: 'Eliminate',
        done: false,
        day: 'Friday',
      },
    ],
    dailyHabits: [
      {
        id: 'hab_reflection',
        title: 'Morning Reflection',
        cue: 'Set #1 leverage priority before opening DMs',
      },
      {
        id: 'hab_deepwork',
        title: 'Deep Work Block',
        cue: '90 min uninterrupted systems or content build',
      },
      {
        id: 'hab_dnd',
        title: 'Zero-Notification Creation Window',
        cue: 'Phone on DND while filming or writing hooks',
      },
      {
        id: 'hab_shutdown',
        title: 'Evening Shutdown Review',
        cue: 'Clear open loops & prep tomorrow’s outreach list',
      },
    ],
    habitLogs: {
      [today]: {
        hab_reflection: true,
        hab_deepwork: false,
        hab_dnd: false,
        hab_shutdown: false,
      },
    },
    timeBlocks: [
      {
        id: 'tb1',
        date: today,
        startTime: '08:30',
        endTime: '09:30',
        title: 'Deep Work & Content Scripting',
        focus: 'Deep Work',
        done: true,
      },
      {
        id: 'tb2',
        date: today,
        startTime: '09:30',
        endTime: '11:00',
        title: 'Outreach block',
        focus: 'Outreach',
        done: false,
      },
      {
        id: 'tb3',
        date: today,
        startTime: '13:00',
        endTime: '14:30',
        title: 'Client fulfillment',
        focus: 'Fulfillment',
        done: false,
      },
      {
        id: 'tb4',
        date: today,
        startTime: '15:00',
        endTime: '17:00',
        title: 'Discovery & Upgrade Calls',
        focus: 'Sales Calls',
        done: false,
      },
    ],
    eodLogs: [
      {
        id: 'e1',
        date: daysAgoIso(3),
        icpIn: 18,
        outreach: 32,
        convos: 20,
        freebies: 12,
        whopJoins: 3,
        booked: 2,
        showed: 2,
        offered: 2,
        closed: 1,
        laydowns: 1,
        cash: 4500,
        rev: 6000,
        followUps: 8,
        callsProposed: 4,
        qualifiedCalls: 2,
        adSpend: 0,
        hoursWorked: 5.5,
        contentOutput: { ig: true, yt: false, story: true },
        note: 'Sales call objection clip brought 11 qualified ICP DMs.',
      },
      {
        id: 'e2',
        date: daysAgoIso(2),
        icpIn: 14,
        outreach: 30,
        convos: 16,
        freebies: 9,
        whopJoins: 2,
        booked: 1,
        showed: 1,
        offered: 1,
        closed: 0,
        laydowns: 0,
        cash: 194,
        rev: 194,
        followUps: 6,
        callsProposed: 3,
        qualifiedCalls: 1,
        adSpend: 0,
        hoursWorked: 4.5,
        contentOutput: { ig: false, yt: false, story: true },
        note: 'Prospect needed more MoF trust before paying $6K upfront.',
      },
      {
        id: 'e3',
        date: daysAgoIso(1),
        icpIn: 22,
        outreach: 35,
        convos: 24,
        freebies: 15,
        whopJoins: 4,
        booked: 2,
        showed: 2,
        offered: 2,
        closed: 1,
        laydowns: 1,
        cash: 6000,
        rev: 8000,
        followUps: 10,
        callsProposed: 4,
        qualifiedCalls: 2,
        adSpend: 0,
        hoursWorked: 6,
        contentOutput: { ig: true, yt: true, story: true },
        note: 'Whop member who finished Phase 2 upgraded on a 10-min call.',
        retrospective: {
          biggestBottleneck:
            'Spent 45 minutes manually prepping upgrade call notes before afternoon calls.',
          changeTomorrow:
            'Use a 3-bullet CRM snapshot template right after the 11 AM outreach block.',
          savedAt: new Date(Date.now() - 86400000).toISOString(),
        },
      },
      {
        id: 'e4',
        date: today,
        icpIn: 16,
        outreach: 30,
        convos: 19,
        freebies: 11,
        whopJoins: 2,
        booked: 1,
        showed: 1,
        offered: 1,
        closed: 1,
        laydowns: 0,
        cash: 4200,
        rev: 6000,
        followUps: 7,
        callsProposed: 3,
        qualifiedCalls: 1,
        adSpend: 0,
        hoursWorked: 5,
        contentOutput: { ig: true, yt: false, story: true },
        note: 'Miro board breakdown video brought serious buyers.',
      },
    ],
    leads: [
      {
        id: 'ld1',
        name: '@damian_scales',
        source: 'Sales Call Clip #4',
        stage: 'won_ht',
        value: 6000,
        followup: today,
        opener: 'Casual location rapport + tennis chat (Zero business)',
        steps: [
          'casual_opener',
          'personal_rapport',
          'inbound_trigger',
          'dropped_sauce',
          'asked_plan',
          'three_freebies',
          'pitched',
        ],
        lostReason: '',
      },
      {
        id: 'ld2',
        name: '@alex_ugc',
        source: 'Miro Breakdown Reel',
        stage: 'pitched',
        value: 6000,
        followup: today,
        opener: 'Asked about his travel setup in Lisbon',
        steps: [
          'casual_opener',
          'personal_rapport',
          'inbound_trigger',
          'dropped_sauce',
          'asked_plan',
          'three_freebies',
          'pitched',
        ],
        lostReason: '',
      },
      {
        id: 'ld3',
        name: '@marcus_fitcoach',
        source: 'Outbound ICP DM',
        stage: 'freebies',
        value: 6000,
        followup: today,
        opener: 'Joke about coffee order on his story',
        steps: ['casual_opener', 'personal_rapport', 'dropped_sauce'],
        lostReason: '',
      },
      {
        id: 'ld4',
        name: '@ryan_ecom',
        source: 'Story Poll Reply',
        stage: 'won_whop',
        value: 97,
        followup: today,
        opener: 'Casual gym PR reply -> joined Whop to warm up',
        steps: ['casual_opener', 'personal_rapport', 'inbound_trigger', 'pitched'],
        lostReason: '',
      },
      {
        id: 'ld5',
        name: '@kevin_agency',
        source: 'Outbound ICP DM',
        stage: 'ghosted',
        value: 6000,
        followup: today,
        opener: 'Opened with business question too early',
        steps: ['pitched'],
        lostReason: 'Pitched call before building non-business rapport or sending 3 freebies',
      },
    ],
    posts: [
      {
        id: 'p1',
        title: 'Live $12K Sales Call Objection Handle Clip',
        format: 'Sales Call / Objection Clip',
        views: 14200,
        followers: 265,
        icp: 28,
        whop: 5,
      },
      {
        id: 'p2',
        title: 'Full Miro Board DM Funnel Breakdown',
        format: 'Miro Board / System Breakdown',
        views: 8400,
        followers: 162,
        icp: 19,
        whop: 4,
      },
      {
        id: 'p3',
        title: 'POV: You close a $6K client & play tennis at noon',
        format: 'POV: Big Win + Lifestyle',
        views: 19500,
        followers: 210,
        icp: 11,
        whop: 2,
      },
      {
        id: 'p4',
        title: 'How @damian went from $4K to $22K/mo (Interview)',
        format: 'Client Interview / Case Study',
        views: 6800,
        followers: 118,
        icp: 15,
        whop: 3,
      },
      {
        id: 'p5',
        title: 'Why I refuse to build a bloated 20-person agency',
        format: 'Morals, Values & Story',
        views: 11000,
        followers: 145,
        icp: 7,
        whop: 1,
      },
    ],
    groupTopics: [
      {
        id: 'gt1',
        title: 'How to Scale to $100K/mo With 10 KPIs & Miro DMs',
        attendees: 44,
      },
      {
        id: 'gt2',
        title: 'Setting Up Your Whop Upsell Ascension',
        attendees: 36,
      },
      {
        id: 'gt3',
        title: 'General Weekly Q&A & Mindset',
        attendees: 24,
      },
    ],
    competitors: [
      {
        id: 'c1',
        creator: '@scalewithdan',
        hook: '"Stop hiring setters until your LTV is $8K+" — Adapt for solo Whop founders',
      },
      {
        id: 'c2',
        creator: '@consultmastery',
        hook: 'Raw Loom screen-share showing Looker Studio sheet in first 3 seconds',
      },
    ],
    clients: [
      {
        id: 'cl1',
        name: 'Damian K. (@damian_scales)',
        tier: 'High-Ticket + Upsell',
        cash: 10500,
        ltv: 14000,
        scores: [4, 4, 4, 4, 3],
        onboarding: [true, true, true, true, true],
        crossSold: true,
        status: 'active',
        sentiment: 5,
        joinedAt: daysAgoIso(45),
        tierEnteredAt: daysAgoIso(8),
        scoreHistory: [
          { bracket: '0-4', daysSpent: 4, outcome: 'progressed' },
          { bracket: '5-9', daysSpent: 9, outcome: 'progressed' },
          { bracket: '10-13', daysSpent: 14, outcome: 'progressed' },
          { bracket: '14-17', daysSpent: 10, outcome: 'upgraded' },
        ],
        notes: [
          'Scaled from $4K to $22K/mo using Sales Call Clip framework.',
          'Featured in MoF case study interview #4.',
        ],
      },
      {
        id: 'cl2',
        name: 'Junior M. (@junior_builds)',
        tier: 'High-Ticket Core',
        cash: 4500,
        ltv: 6000,
        scores: [4, 3, 4, 3, 3],
        onboarding: [true, true, true, true, false],
        crossSold: false,
        status: 'active',
        sentiment: 4,
        joinedAt: daysAgoIso(32),
        tierEnteredAt: daysAgoIso(5),
        scoreHistory: [
          { bracket: '0-4', daysSpent: 5, outcome: 'progressed' },
          { bracket: '5-9', daysSpent: 11, outcome: 'progressed' },
          { bracket: '10-13', daysSpent: 11, outcome: 'upgraded' },
        ],
        notes: [
          'Needs reminder to post first win in Public Wins chat.',
          'Strong outbound DM consistency (30+/day).',
        ],
      },
      {
        id: 'cl3',
        name: 'Ryan E. (@ryan_ecom)',
        tier: 'Low-Ticket Whop',
        cash: 291,
        ltv: 582,
        scores: [4, 4, 3, 3, 3],
        onboarding: [true, true, true, false, true],
        crossSold: false,
        status: 'active',
        sentiment: 4,
        joinedAt: daysAgoIso(24),
        tierEnteredAt: daysAgoIso(6),
        scoreHistory: [
          { bracket: '0-4', daysSpent: 5, outcome: 'progressed' },
          { bracket: '5-9', daysSpent: 7, outcome: 'progressed' },
          { bracket: '10-13', daysSpent: 6, outcome: 'progressed' },
        ],
        notes: [
          'Score 17/20 — ready for 10-min High-Ticket upgrade invite.',
        ],
      },
      {
        id: 'cl4',
        name: 'Liam S. (@liam_creator)',
        tier: 'Low-Ticket Whop',
        cash: 194,
        ltv: 388,
        scores: [3, 4, 3, 3, 2],
        onboarding: [true, true, false, false, true],
        crossSold: false,
        status: 'active',
        sentiment: 2,
        joinedAt: daysAgoIso(20),
        tierEnteredAt: daysAgoIso(4),
        scoreHistory: [
          { bracket: '0-4', daysSpent: 4, outcome: 'progressed' },
          { bracket: '5-9', daysSpent: 12, outcome: 'progressed' },
        ],
        notes: [
          'Completed 24h welcome call; schedule 180-day roadmap session.',
        ],
      },
      {
        id: 'cl5',
        name: 'Trey B. (@trey_consults)',
        tier: 'Low-Ticket Whop',
        cash: 97,
        ltv: 97,
        scores: [1, 1, 1, 0, 1],
        onboarding: [true, false, false, false, false],
        crossSold: false,
        status: 'churned',
        sentiment: 1,
        joinedAt: daysAgoIso(29),
        tierEnteredAt: daysAgoIso(12),
        scoreHistory: [{ bracket: '0-4', daysSpent: 17, outcome: 'churned' }],
      },
      {
        id: 'cl6',
        name: 'Devon R. (@devon_ads)',
        tier: 'Low-Ticket Whop',
        cash: 194,
        ltv: 194,
        scores: [2, 2, 2, 1, 1],
        onboarding: [true, true, false, false, false],
        crossSold: false,
        status: 'churned',
        sentiment: 2,
        joinedAt: daysAgoIso(36),
        tierEnteredAt: daysAgoIso(15),
        scoreHistory: [
          { bracket: '0-4', daysSpent: 5, outcome: 'progressed' },
          { bracket: '5-9', daysSpent: 16, outcome: 'churned' },
        ],
      },
    ],
    exitInterviews: [
      {
        id: 'ex1',
        name: 'Trey B.',
        tier: 'Low-Ticket Whop',
        date: daysAgoIso(12),
        reason: 'Got stuck on niche offer pricing in Week 1 and stopped logging in.',
        fix: 'Added a mandatory 24h Welcome Loom + 1-click pricing calculator in Phase 1.',
      },
    ],
    course: [
      {
        id: 'L1',
        phase: 'Phase 1: Foundation & $16K LTV',
        title: '1. Engineer Your Two-Tier Offer & LTV Ladder',
        summary:
          "Before scaling traffic, lock in your Low-Ticket Whop entry offer and your $6K–$12K High-Ticket upgrade so you don't build on a wobbly foundation.",
        rubric:
          'Must state exact Low-Ticket Whop price, High-Ticket price, Upfront Cash % minimum, and 1 Upsell/Cross-sell lever.',
        steps: [
          { text: 'Define Tier 1 Whop entry promise & 24-hour quick win', done: true },
          { text: 'Define Tier 2 High-Ticket transformation ($6K+ LTV) & 65% upfront rule', done: true },
          { text: "Set up the Public Wins channel inside Whop to eliminate buyer's remorse", done: true },
        ],
      },
      {
        id: 'L2',
        phase: 'Phase 2: Content & ICP Attribution',
        title: '2. The 3-In-1 Sales Clip & 5-Second Ad Engine',
        summary:
          'Stop posting generic tips. Publish Live Sales Call Clips (FOMO + Competence + Curiosity) and Miro System Breakdowns, and track Followers per 1,000 Views.',
        rubric:
          'Must include at least 3 specific video hooks across Sales Call Clips and Miro Breakdowns with clear ICP qualification.',
        steps: [
          { text: 'Post 1 Sales Call / Objection Clip and log ICP leads in the Content tab', done: true },
          { text: 'Post 1 Miro Board / System Breakdown video for high-intent buyers', done: false },
          { text: 'Identify your #1 ICP-converting reel and extract its exact first 5 seconds', done: false },
        ],
      },
      {
        id: 'L3',
        phase: 'Phase 3: The Miro DM Flow',
        title: '3. Non-Business Rapport Opener & 3-Freebie Sequence',
        summary:
          'Never pitch in the first DM. Open with casual personal/location rapport, drop niche sauce, send 3 micro-commitment resources, then invite to Whop or a 10-min call.',
        rubric:
          'Must write out a real 7-step DM flow starting with a non-business opener and 3 named freebie assets.',
        steps: [
          { text: 'Create 3 high-value Freebies (Miro map, Loom teardown, KPI checklist)', done: false },
          { text: 'Send 30 qualified outbound DMs using a casual non-business opener', done: false },
          { text: 'Audit Ghosted vs. Won leads in the Miro Pipeline tab', done: false },
        ],
      },
      {
        id: 'L4',
        phase: 'Phase 4: Case Studies & 10-Min Upgrades',
        title: '4. The 0–20 Client Scoring & Case Study Factory',
        summary:
          'Score every Whop member and High-Ticket client every Monday. Double down on the top 20% to create 5x–10x case studies and 10-minute laydown upgrades.',
        rubric:
          'Must list your top 2 highest-scoring clients/members and the exact 1-on-1 intervention or upgrade invite sent.',
        steps: [
          { text: 'Score all active members from 0–20 in the Clients tab', done: false },
          { text: 'Send a 10-minute upgrade invite to every Whop member scoring 14+/20', done: false },
          { text: 'Record a client win interview and post it to boost Middle-of-Funnel close rate', done: false },
        ],
      },
    ],
    powVault: [
      {
        id: 'v1',
        lessonId: 'L1',
        lessonTitle: '1. Engineer Your Two-Tier Offer & LTV Ladder',
        date: daysAgoIso(3),
        score: 92,
        submission:
          'Tier 1: $97/mo Whop (Execution OS + Weekly Call). Tier 2: $6,000 180-Day 1-on-1 Systems Buildout ($4,000 upfront = 67%). Cross-sell: $1,500 Done-For-You n8n Competitor Scraper.',
        feedback:
          'SCORE: 92/100 — Clear two-tier ascension math, strong 67% upfront cash collection, and concrete cross-sell.',
      },
    ],
  };
}

export function getBlankState(): AppState {
  const def = getDefaultState();
  return {
    ...def,
    bannerDismissed: true,
    eodLogs: [],
    leads: [],
    posts: [],
    groupTopics: [],
    competitors: [],
    clients: [],
    exitInterviews: [],
    powVault: [],
    auditTasks: [],
    dailyHabits: def.dailyHabits,
    habitLogs: {},
    timeBlocks: [],
  };
}

export function loadAppState(): AppState {
  const def = getDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    return {
      ...def,
      ...parsed,
      settings: { ...def.settings, ...(parsed.settings || {}) },
      compass: { ...def.compass, ...(parsed.compass || {}) },
      dailyHabits: Array.isArray(parsed.dailyHabits)
        ? parsed.dailyHabits
        : def.dailyHabits,
      habitLogs:
        parsed.habitLogs && typeof parsed.habitLogs === 'object'
          ? parsed.habitLogs
          : {},
      timeBlocks: Array.isArray(parsed.timeBlocks)
        ? parsed.timeBlocks
        : def.timeBlocks,
    };
  } catch {
    return def;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}
