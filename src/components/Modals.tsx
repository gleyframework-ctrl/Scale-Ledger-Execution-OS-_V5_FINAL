import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  AppState,
  ClientTier,
  ComputedMetrics,
  LeadItem,
} from '../types';
import { todayIso } from '../data/defaultState';
import { answerCoachQuestion, diagnoseBottleneck } from '../utils/metrics';

interface AddLeadModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (lead: Omit<LeadItem, 'id' | 'stage' | 'steps' | 'lostReason'>) => void;
}

export const AddLeadModal: React.FC<AddLeadModalProps> = ({
  open,
  onClose,
  onAdd,
}) => {
  const [name, setName] = useState('');
  const [source, setSource] = useState('');
  const [value, setValue] = useState(6000);
  const [followup, setFollowup] = useState(todayIso());
  const [opener, setOpener] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({
      name: name.trim(),
      source: source.trim() || 'Organic DM',
      value: Number(value) || 0,
      followup,
      opener: opener.trim() || 'Casual non-business opener',
    });
    setName('');
    setSource('');
    setOpener('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151a26] p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Add Lead to Miro DM Board
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Name / @Handle
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., @damian_scales"
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm text-slate-900 dark:text-slate-100"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Source Reel / Channel
              </label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="e.g., Sales Call Clip #4"
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm text-slate-900 dark:text-slate-100"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Target Deal Value ($)
              </label>
              <input
                type="number"
                min={0}
                value={value}
                onChange={(e) => setValue(Number(e.target.value))}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Next Follow-Up Date
              </label>
              <input
                type="date"
                value={followup}
                onChange={(e) => setFollowup(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Casual Non-Business Opener / Context
            </label>
            <input
              type="text"
              value={opener}
              onChange={(e) => setOpener(e.target.value)}
              placeholder="e.g., Asked about Penang / tennis story reply"
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm text-slate-900 dark:text-slate-100"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full h-10 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer"
          >
            Add to Miro DM Pipeline
          </button>
        </form>
      </div>
    </div>
  );
};

interface AddClientModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (client: {
    name: string;
    tier: ClientTier;
    cash: number;
    ltv: number;
    sentiment: number;
    notes: string[];
  }) => void;
}

const SENTIMENT_LABELS: Record<number, string> = {
  1: 'Critical',
  2: 'At-Risk',
  3: 'Neutral',
  4: 'Good',
  5: 'Thriving',
};

export const AddClientModal: React.FC<AddClientModalProps> = ({
  open,
  onClose,
  onAdd,
}) => {
  const [name, setName] = useState('');
  const [tier, setTier] = useState<ClientTier>('Low-Ticket Whop');
  const [cash, setCash] = useState(97);
  const [ltv, setLtv] = useState(97);
  const [sentiment, setSentiment] = useState(4);
  const [notesInput, setNotesInput] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const notes = notesInput
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    onAdd({
      name: name.trim(),
      tier,
      cash: Number(cash) || 0,
      ltv: Number(ltv) || 0,
      sentiment: Math.min(5, Math.max(1, Number(sentiment) || 4)),
      notes,
    });
    setName('');
    setSentiment(4);
    setNotesInput('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151a26] p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Add Whop Member or High-Ticket Client
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Client Name / @Handle
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm text-slate-900 dark:text-slate-100"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Tier
              </label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as ClientTier)}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="Low-Ticket Whop">Tier 1: Low-Ticket Whop Member</option>
                <option value="High-Ticket Core">Tier 2: High-Ticket Core Client</option>
                <option value="High-Ticket + Upsell">Tier 2+: High-Ticket + Upsell</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Cash Collected So Far ($)
              </label>
              <input
                type="number"
                min={0}
                value={cash}
                onChange={(e) => setCash(Number(e.target.value))}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Contracted / Expected LTV ($)
              </label>
              <input
                type="number"
                min={0}
                value={ltv}
                onChange={(e) => setLtv(Number(e.target.value))}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Sentiment Score (1–5)
              </label>
              <span
                className={`text-xs font-mono font-semibold ${
                  sentiment <= 2
                    ? 'text-red-600 dark:text-red-400'
                    : sentiment === 3
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {sentiment}/5 · {SENTIMENT_LABELS[sentiment]}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((score) => {
                const selected = sentiment === score;
                return (
                  <button
                    key={score}
                    type="button"
                    onClick={() => setSentiment(score)}
                    aria-pressed={selected}
                    className={`h-9 rounded-lg border text-xs font-mono font-semibold transition-colors cursor-pointer ${
                      selected
                        ? score <= 2
                          ? 'border-red-500 bg-red-500/15 text-red-700 dark:text-red-300'
                          : score === 3
                            ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] text-slate-600 dark:text-slate-400 hover:border-slate-400'
                    }`}
                  >
                    {score}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Notes (one note per line)
            </label>
            <textarea
              rows={3}
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              placeholder="e.g., Came from Sales Call Clip #4&#10;Needs 180-day roadmap review"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] p-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            className="w-full h-10 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer"
          >
            Save Client
          </button>
        </form>
      </div>
    </div>
  );
};

interface ExitInterviewModalProps {
  clientId: string | null;
  clientName: string;
  onClose: () => void;
  onConfirm: (clientId: string, reason: string, fix: string) => void;
}

export const ExitInterviewModal: React.FC<ExitInterviewModalProps> = ({
  clientId,
  clientName,
  onClose,
  onConfirm,
}) => {
  const [reason, setReason] = useState('');
  const [fix, setFix] = useState('');

  if (!clientId) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || !fix.trim()) return;
    onConfirm(clientId, reason.trim(), fix.trim());
    setReason('');
    setFix('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151a26] p-5 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Mandatory Exit Interview — {clientName}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
          Run an exit interview on every churned client so you capture the root cause and fix the onboarding or fulfillment bottleneck.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Why did this member/client churn or not renew?
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Overwhelmed in week 2; missed group calls"
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm text-slate-900 dark:text-slate-100"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              What system fix will prevent this from happening again?
            </label>
            <input
              type="text"
              value={fix}
              onChange={(e) => setFix(e.target.value)}
              placeholder="e.g., Added 48h Loom check-in if Lesson 1 isn't complete"
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm text-slate-900 dark:text-slate-100"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full h-10 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold cursor-pointer"
          >
            Log Exit Interview &amp; Mark Churned
          </button>
        </form>
      </div>
    </div>
  );
};

interface CoachModalProps {
  open: boolean;
  onClose: () => void;
  state: AppState;
  metrics: ComputedMetrics;
}

export const CoachModal: React.FC<CoachModalProps> = ({
  open,
  onClose,
  state,
  metrics,
}) => {
  const [question, setQuestion] = useState('');
  const [customAnswer, setCustomAnswer] = useState<string | null>(null);

  if (!open) return null;

  const diag = diagnoseBottleneck(state, metrics);

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setCustomAnswer(answerCoachQuestion(question, state, metrics));
    setQuestion('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151a26] p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Solo $100K Bottleneck &amp; Funnel Advisor
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0d1018] p-4 text-sm max-h-72 overflow-y-auto space-y-2">
          {customAnswer ? (
            <>
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Advisor Answer
              </div>
              <p className="text-slate-800 dark:text-slate-200">{customAnswer}</p>
            </>
          ) : (
            <>
              <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                {diag.stage}
              </div>
              <div className="font-bold text-slate-900 dark:text-slate-100">
                {diag.title}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {diag.why}
              </p>
              <ol className="list-decimal pl-5 text-xs text-slate-700 dark:text-slate-300 space-y-1 pt-1">
                {diag.actions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ol>
            </>
          )}
        </div>

        <form onSubmit={handleAsk} className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about close rate, DM flow, content, or Whop upgrades..."
            className="flex-1 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
          >
            Ask
          </button>
        </form>
      </div>
    </div>
  );
};

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  message,
  confirmLabel,
  danger,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151a26] p-5 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`h-9 px-4 rounded-lg text-xs font-semibold text-white cursor-pointer ${
              danger
                ? 'bg-red-600 hover:bg-red-500'
                : 'bg-emerald-600 hover:bg-emerald-500'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
