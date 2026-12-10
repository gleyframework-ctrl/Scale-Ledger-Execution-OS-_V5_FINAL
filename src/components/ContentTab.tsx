import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { AppState, CONTENT_FORMATS, ContentPost } from '../types';

interface ContentTabProps {
  state: AppState;
  onAddPost: (post: Omit<ContentPost, 'id'>) => void;
  onDeletePost: (id: string) => void;
  onAddGroupTopic: (title: string, attendees: number) => void;
  onDeleteGroupTopic: (id: string) => void;
  onAddCompetitor: (creator: string, hook: string) => void;
  onDeleteCompetitor: (id: string) => void;
}

export const ContentTab: React.FC<ContentTabProps> = ({
  state,
  onAddPost,
  onDeletePost,
  onAddGroupTopic,
  onDeleteGroupTopic,
  onAddCompetitor,
  onDeleteCompetitor,
}) => {
  const [title, setTitle] = useState('');
  const [format, setFormat] = useState(CONTENT_FORMATS[0]);
  const [views, setViews] = useState(12500);
  const [followers, setFollowers] = useState(230);
  const [icp, setIcp] = useState(18);
  const [whop, setWhop] = useState(3);

  const [topicTitle, setTopicTitle] = useState('');
  const [topicAttendees, setTopicAttendees] = useState('');

  const [compCreator, setCompCreator] = useState('');
  const [compHook, setCompHook] = useState('');

  const handlePostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddPost({
      title: title.trim(),
      format,
      views: Number(views) || 1,
      followers: Number(followers) || 0,
      icp: Number(icp) || 0,
      whop: Number(whop) || 0,
    });
    setTitle('');
  };

  const handleTopicSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitle.trim() || !topicAttendees) return;
    onAddGroupTopic(topicTitle.trim(), Number(topicAttendees) || 1);
    setTopicTitle('');
    setTopicAttendees('');
  };

  const handleCompSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compCreator.trim() || !compHook.trim()) return;
    onAddCompetitor(compCreator.trim(), compHook.trim());
    setCompCreator('');
    setCompHook('');
  };

  // Format leaderboard
  const byFormat: Record<
    string,
    { count: number; totalIcp: number; totalRating: number }
  > = {};
  state.posts.forEach((p) => {
    const f = p.format || 'Other';
    if (!byFormat[f]) byFormat[f] = { count: 0, totalIcp: 0, totalRating: 0 };
    byFormat[f].count++;
    byFormat[f].totalIcp += Number(p.icp) || 0;
    const v = Number(p.views) || 0;
    byFormat[f].totalRating += v > 0 ? ((Number(p.followers) || 0) / v) * 1000 : 0;
  });

  const formatRows = Object.entries(byFormat)
    .map(([fmt, b]) => ({
      format: fmt,
      count: b.count,
      icpPerPost: b.totalIcp / b.count,
      avgRating: b.totalRating / b.count,
    }))
    .sort((a, b) => b.icpPerPost - a.icpPerPost);

  const adCandidates = [...state.posts]
    .filter((p) => (Number(p.icp) || 0) > 0)
    .sort((a, b) => (Number(b.icp) || 0) - (Number(a.icp) || 0))
    .slice(0, 3);

  const sortedPosts = [...state.posts].reverse();

  const avgAttend =
    state.groupTopics.length > 0
      ? state.groupTopics.reduce((a, t) => a + (Number(t.attendees) || 0), 0) /
        state.groupTopics.length
      : 0;

  const inputCls =
    'w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090b10] px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500';
  const labelCls =
    'block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
          Content &amp; Ad Hooks
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          See which video styles bring the most leads. Any video with 15+ followers per 1,000 views is a winner to repeat.
        </p>
      </div>

      {/* Top 2 Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Best Video Formats
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Sorted by Leads / Post
            </span>
          </div>
          {formatRows.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Log posts below to see which video style brings the most leads.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 text-left">Format</th>
                    <th className="py-2 text-right">Posts</th>
                    <th className="py-2 text-right">Leads / Post</th>
                    <th className="py-2 text-right">Follows / 1K Views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {formatRows.map((r) => (
                    <tr key={r.format}>
                      <td className="py-2.5 pr-3 text-slate-800 dark:text-slate-200">
                        {r.format}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono">{r.count}</td>
                      <td className="py-2.5 px-2 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {r.icpPerPost.toFixed(1)}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono">
                        {r.avgRating.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Top 5-Second Ad Hooks
            </h3>
            <span className="text-xs font-medium text-purple-600 dark:text-purple-400">
              Reuse Winning Openers
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Your best videos for bringing DMs. Reuse the first 5 seconds as a paid ad:
          </p>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {adCandidates.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                Log a post with DMs below to see your top ad hooks.
              </p>
            ) : (
              adCandidates.map((p) => (
                <div key={p.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {p.title}
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      {p.icp} Leads
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {p.format} · {p.views.toLocaleString()} views · {p.followers} followers
                  </div>
                  <div className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">
                    Tip: Keep this 5-second opening clip, add a direct DM CTA, and test as a 3-day ad.
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Log Short-Form Reel + Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5 space-y-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Log a Post
        </h3>

        <form
          onSubmit={handlePostSubmit}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-3">
            <label className={labelCls}>Post Title / 5s Hook</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Live $12K objection handle clip"
              className={inputCls}
              required
            />
          </div>
          <div className="md:col-span-3">
            <label className={labelCls}>Format Category</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className={inputCls}
            >
              {CONTENT_FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Views / Followers</label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                min={1}
                value={views}
                onChange={(e) => setViews(Number(e.target.value))}
                placeholder="Views"
                className={`${inputCls} font-mono`}
                required
              />
              <input
                type="number"
                min={0}
                value={followers}
                onChange={(e) => setFollowers(Number(e.target.value))}
                placeholder="Flwrs"
                className={`${inputCls} font-mono`}
                required
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>ICP DMs / Whop</label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                min={0}
                value={icp}
                onChange={(e) => setIcp(Number(e.target.value))}
                placeholder="ICP"
                className={`${inputCls} font-mono`}
                required
              />
              <input
                type="number"
                min={0}
                value={whop}
                onChange={(e) => setWhop(Number(e.target.value))}
                placeholder="Whop"
                className={`${inputCls} font-mono`}
                required
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Log Post
            </button>
          </div>
        </form>

        <div className="overflow-x-auto border-t border-slate-200 dark:border-slate-800 pt-4">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2 pr-3">Post / First 5s Hook</th>
                <th className="py-2 px-3">Format</th>
                <th className="py-2 px-3 text-right">Views</th>
                <th className="py-2 px-3 text-right">Followers</th>
                <th className="py-2 px-3 text-right">Flw / 1K Views</th>
                <th className="py-2 px-3 text-right">ICP Leads</th>
                <th className="py-2 px-3 text-right">Whop Joins</th>
                <th className="py-2 px-3">Verdict</th>
                <th className="py-2 pl-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {sortedPosts.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No posts logged yet. Add your latest reel above.
                  </td>
                </tr>
              ) : (
                sortedPosts.map((p) => {
                  const rating = p.views > 0 ? (p.followers / p.views) * 1000 : 0;
                  const verdict =
                    rating >= 15
                      ? { label: 'Recreate', cls: 'text-emerald-600 dark:text-emerald-400' }
                      : rating >= 10
                        ? { label: 'Test Variations', cls: 'text-amber-600 dark:text-amber-400' }
                        : { label: 'Cut', cls: 'text-red-600 dark:text-red-400' };

                  return (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                        {p.title}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400">
                        {p.format}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {p.views.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{p.followers}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold">
                        {rating.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {p.icp}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{p.whop}</td>
                      <td className={`py-2.5 px-3 text-xs font-semibold ${verdict.cls}`}>
                        {verdict.label}
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeletePost(p.id)}
                          className="p-1.5 rounded text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                          aria-label={`Delete post ${p.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom 2 Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Popular Call Topics
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 mb-3">
            Topics with 1.2x+ more attendees make great public Reels or YouTube videos.
          </p>
          <form onSubmit={handleTopicSubmit} className="flex gap-2 mb-4">
            <input
              type="text"
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="Call topic..."
              className={`${inputCls} flex-1`}
              required
            />
            <input
              type="number"
              min={1}
              value={topicAttendees}
              onChange={(e) => setTopicAttendees(e.target.value)}
              placeholder="Attendees"
              className={`${inputCls} w-28 font-mono`}
              required
            />
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              Log
            </button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {state.groupTopics.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                No call topics logged yet.
              </p>
            ) : (
              [...state.groupTopics].reverse().map((t) => {
                const isOutlier = avgAttend > 0 && t.attendees >= avgAttend * 1.2;
                return (
                  <div
                    key={t.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {t.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {t.attendees} attendees
                        {isOutlier ? ` · ${(t.attendees / avgAttend).toFixed(1)}x avg` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isOutlier && (
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          Make Video
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteGroupTopic(t.id)}
                        className="p-1 rounded text-slate-400 hover:text-red-500 cursor-pointer"
                        aria-label={`Delete topic ${t.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151f] p-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Competitor Video Ideas
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 mb-3">
            Save viral hooks from other creators so you can film your own version.
          </p>
          <form onSubmit={handleCompSubmit} className="flex flex-wrap sm:flex-nowrap gap-2 mb-4">
            <input
              type="text"
              value={compCreator}
              onChange={(e) => setCompCreator(e.target.value)}
              placeholder="@Creator"
              className={`${inputCls} sm:w-36`}
              required
            />
            <input
              type="text"
              value={compHook}
              onChange={(e) => setCompHook(e.target.value)}
              placeholder="Outlier hook & adaptation angle..."
              className={`${inputCls} flex-1`}
              required
            />
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              Save
            </button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {state.competitors.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                No competitor outliers logged yet.
              </p>
            ) : (
              [...state.competitors].reverse().map((c) => (
                <div
                  key={c.id}
                  className="py-2.5 flex items-start justify-between gap-3 text-sm"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {c.creator}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      {c.hook}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCompetitor(c.id)}
                    className="p-1 rounded text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                    aria-label={`Delete competitor ${c.creator}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
