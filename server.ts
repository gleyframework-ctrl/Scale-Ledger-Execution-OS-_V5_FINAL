import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw Object.assign(
      new Error(
        'GEMINI_API_KEY is not configured. Check your API key in Settings > Secrets.'
      ),
      { status: 500 }
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 0;
      const retryable = status === 429 || status >= 500 || status === 0;
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 450 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

const VALID_TABS = new Set([
  'daily',
  'pipeline',
  'content',
  'clients',
  'plan',
  'settings',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/revenue-insights', async (req, res) => {
    try {
      const {
        windowDays,
        metrics,
        targets,
        recentDailyTrend,
        pipelineSummary,
      } = req.body ?? {};

      if (!metrics || typeof metrics !== 'object') {
        res.status(400).json({ error: 'Missing KPI metrics payload.' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = [
        'Analyze this solo two-tier coaching/creator business KPI snapshot and recommend exactly 3 specific, data-backed revenue tweaks.',
        `Time Window: ${windowDays >= 9000 ? 'All Time' : `Last ${windowDays} Days`}`,
        `Targets: ${JSON.stringify(targets ?? {})}`,
        `Aggregated KPI Metrics: ${JSON.stringify(metrics)}`,
        `Recent Daily Logs (chronological): ${JSON.stringify(recentDailyTrend ?? [])}`,
        `Pipeline & Client Readiness: ${JSON.stringify(pipelineSummary ?? {})}`,
      ].join('\n');

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are a sharp revenue operations analyst for a solo two-tier creator/coaching business (Tier 1 Low-Ticket Whop membership -> Tier 2 High-Ticket core offer). Analyze the exact numbers and daily trends provided. Return JSON strictly matching the schema with: (1) a concise 1-2 sentence executive summary, (2) a short confidenceNote citing sample size and key figures, and (3) exactly 3 prioritized, concrete tweaks (e.g., "Increase outbound DMs by 15%" or "Fix DM-to-booking drop-off"). Ground every number and expected impact in the supplied metrics. Keep text crisp and scannable. For recommendedTab, pick only one of: daily, pipeline, content, clients, plan, settings.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: {
                  type: Type.STRING,
                  description:
                    '1-2 sentence synthesis of the current revenue trend and highest-leverage bottleneck.',
                },
                confidenceNote: {
                  type: Type.STRING,
                  description:
                    'Short factual note stating how many days and dollars were analyzed.',
                },
                tweaks: {
                  type: Type.ARRAY,
                  description: 'Exactly 3 prioritized, actionable revenue tweaks.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: {
                        type: Type.STRING,
                        description:
                          'Short imperative tweak headline (under 10 words, e.g. "Increase daily outbound DMs by 15%").',
                      },
                      targetMetric: {
                        type: Type.STRING,
                        description:
                          'Metric or funnel stage impacted (e.g. "Convo to Booking %").',
                      },
                      expectedImpact: {
                        type: Type.STRING,
                        description:
                          'Quantified expected upside (e.g. "+$4,000–$6,000 cash/mo").',
                      },
                      actionSteps: {
                        type: Type.STRING,
                        description:
                          'Concrete 1-2 sentence execution instruction referencing the user data.',
                      },
                      priority: {
                        type: Type.STRING,
                        description: 'Either "High" or "Medium".',
                      },
                      recommendedTab: {
                        type: Type.STRING,
                        description:
                          'One of: daily, pipeline, content, clients, plan, settings.',
                      },
                    },
                    required: [
                      'title',
                      'targetMetric',
                      'expectedImpact',
                      'actionSteps',
                      'priority',
                      'recommendedTab',
                    ],
                  },
                },
              },
              required: ['summary', 'confidenceNote', 'tweaks'],
            },
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res
          .status(502)
          .json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const tweaks = Array.isArray(parsed.tweaks)
        ? parsed.tweaks.slice(0, 3).map((t: Record<string, unknown>) => ({
            title: String(t.title || 'Optimize Primary Funnel Lever'),
            targetMetric: String(t.targetMetric || 'Conversion'),
            expectedImpact: String(t.expectedImpact || 'Higher cashflow'),
            actionSteps: String(t.actionSteps || ''),
            priority: t.priority === 'Medium' ? 'Medium' : 'High',
            recommendedTab: VALID_TABS.has(String(t.recommendedTab))
              ? String(t.recommendedTab)
              : 'daily',
          }))
        : [];

      res.json({
        summary: String(parsed.summary || ''),
        confidenceNote: String(parsed.confidenceNote || ''),
        tweaks,
      });
    } catch (err: unknown) {
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 500;
      const rawMsg =
        err instanceof Error ? err.message : 'Failed to generate revenue insights.';

      let friendly = rawMsg;
      if (status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMsg)) {
        friendly =
          'Gemini API key permission or validation error. Please check your API key in Settings > Secrets.';
      } else if (status === 429 || /RESOURCE_EXHAUSTED/i.test(rawMsg)) {
        friendly =
          'Gemini API rate limit reached. Please wait a moment and try again.';
      }

      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: friendly,
      });
    }
  });

  const VALID_WEEK_DAYS = new Set([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ]);
  const VALID_FOCUS = new Set([
    'Outreach',
    'Fulfillment',
    'Sales Calls',
    'Content',
    'Deep Work',
  ]);

  app.post('/api/auto-schedule', async (req, res) => {
    try {
      const {
        todayDate,
        todayWeekday,
        auditTasks,
        weeklyCadenceDays,
        existingTimeBlocks,
        goalProgress,
      } = req.body ?? {};

      if (!goalProgress || typeof goalProgress !== 'object') {
        res.status(400).json({ error: 'Missing goal progress payload.' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = [
        'Analyze the upcoming week’s audit tasks, existing time blocks, and current revenue/KPI goal progress, then produce an optimized weekly calendar layout.',
        `Current Date: ${todayDate || 'Today'} (${todayWeekday || 'Weekday'})`,
        `Goal & KPI Progress Snapshot: ${JSON.stringify(goalProgress)}`,
        `Weekly Day Themes: ${JSON.stringify(weeklyCadenceDays ?? [])}`,
        `Audit Tasks to Schedule/Balance: ${JSON.stringify(auditTasks ?? [])}`,
        `Existing Today Time-Blocks: ${JSON.stringify(existingTimeBlocks ?? [])}`,
      ].join('\n');

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are an executive operations scheduler for a solo $30K-$100K/mo coaching/creator business. Analyze the user’s pending audit tasks, weekly day themes (Monday Fulfillment, Tuesday Deep Sales, Wednesday Content, Thursday Sales Review, Friday Scorecard, Saturday Recovery / Prep, Sunday Weekly Reset), and current goal/KPI gaps. Return JSON matching the schema: (1) strategySummary: 1-2 sentences tying the schedule directly to their current goal pace and #1 bottleneck; (2) auditAssignments: map every pending audit task (using its exact id as taskId) to the optimal day of the week (Monday..Sunday) so workload is balanced across days (avoid overloading any day with 3+ active tasks) and matched to day focus; (3) deepWorkBlocks: suggest 4 focused time blocks across the upcoming week (include at least 1 for todayWeekday if helpful, using 24h HH:MM startTime/endTime and focus from Outreach, Fulfillment, Sales Calls, Content, Deep Work) directly targeting the user’s biggest KPI gap.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                strategySummary: {
                  type: Type.STRING,
                  description:
                    '1-2 sentence explanation connecting the weekly layout to current goal progress and bottlenecks.',
                },
                auditAssignments: {
                  type: Type.ARRAY,
                  description:
                    'Recommended weekday assignments for the pending audit tasks.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      taskId: {
                        type: Type.STRING,
                        description: 'Exact id of the audit task from input.',
                      },
                      taskTitle: {
                        type: Type.STRING,
                        description: 'Short title of the audit task.',
                      },
                      recommendedDay: {
                        type: Type.STRING,
                        description:
                          'One of: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.',
                      },
                      reason: {
                        type: Type.STRING,
                        description:
                          'Concise reason why this day optimizes workload and cadence.',
                      },
                    },
                    required: [
                      'taskId',
                      'taskTitle',
                      'recommendedDay',
                      'reason',
                    ],
                  },
                },
                deepWorkBlocks: {
                  type: Type.ARRAY,
                  description:
                    '3 to 5 high-leverage deep work and execution blocks for the upcoming week.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      day: {
                        type: Type.STRING,
                        description:
                          'One of: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.',
                      },
                      startTime: {
                        type: Type.STRING,
                        description: '24-hour start time HH:MM (e.g. "09:00").',
                      },
                      endTime: {
                        type: Type.STRING,
                        description: '24-hour end time HH:MM (e.g. "10:30").',
                      },
                      title: {
                        type: Type.STRING,
                        description: 'Actionable block title.',
                      },
                      focus: {
                        type: Type.STRING,
                        description:
                          'One of: Outreach, Fulfillment, Sales Calls, Content, Deep Work.',
                      },
                      reason: {
                        type: Type.STRING,
                        description:
                          'How this block closes the current KPI or cash goal gap.',
                      },
                    },
                    required: [
                      'day',
                      'startTime',
                      'endTime',
                      'title',
                      'focus',
                      'reason',
                    ],
                  },
                },
              },
              required: [
                'strategySummary',
                'auditAssignments',
                'deepWorkBlocks',
              ],
            },
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res
          .status(502)
          .json({ error: 'Gemini returned an empty schedule. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const validTime = (val: unknown, fallback: string) => {
        const str = String(val || '');
        return /^\d{2}:\d{2}$/.test(str) ? str : fallback;
      };

      const inputTaskList = Array.isArray(auditTasks) ? auditTasks : [];
      const validTaskIds = new Set(
        inputTaskList.map((t: { id?: string }) => String(t.id || ''))
      );

      const auditAssignments = Array.isArray(parsed.auditAssignments)
        ? parsed.auditAssignments
            .filter((a: Record<string, unknown>) =>
              validTaskIds.has(String(a.taskId || ''))
            )
            .map((a: Record<string, unknown>) => ({
              taskId: String(a.taskId),
              taskTitle: String(a.taskTitle || ''),
              recommendedDay: VALID_WEEK_DAYS.has(String(a.recommendedDay))
                ? String(a.recommendedDay)
                : 'Monday',
              reason: String(a.reason || ''),
            }))
        : [];

      const deepWorkBlocks = Array.isArray(parsed.deepWorkBlocks)
        ? parsed.deepWorkBlocks.slice(0, 6).map((b: Record<string, unknown>) => ({
            day: VALID_WEEK_DAYS.has(String(b.day))
              ? String(b.day)
              : String(todayWeekday || 'Monday'),
            startTime: validTime(b.startTime, '09:00'),
            endTime: validTime(b.endTime, '10:30'),
            title: String(b.title || 'Focused Leverage Block'),
            focus: VALID_FOCUS.has(String(b.focus))
              ? String(b.focus)
              : 'Deep Work',
            reason: String(b.reason || ''),
          }))
        : [];

      res.json({
        strategySummary: String(parsed.strategySummary || ''),
        auditAssignments,
        deepWorkBlocks,
      });
    } catch (err: unknown) {
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 500;
      const rawMsg =
        err instanceof Error ? err.message : 'Failed to auto-schedule week.';

      let friendly = rawMsg;
      if (status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMsg)) {
        friendly =
          'Gemini API key permission or validation error. Please check your API key in Settings > Secrets.';
      } else if (status === 429 || /RESOURCE_EXHAUSTED/i.test(rawMsg)) {
        friendly =
          'Gemini API rate limit reached. Please wait a moment and try again.';
      }

      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: friendly,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Scale Ledger server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
