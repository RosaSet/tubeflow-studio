import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Eye,
  Flame,
  Heart,
  History,
  Lock,
  MessageCircle,
  RefreshCw,
  Unlock,
  X,
} from 'lucide-react';
import type { AuthUser, FacebookConnection } from '../types';

export interface PostHistoryItem {
  id: string;
  pageName: string;
  mode: string;
  caption: string;
  postId?: string;
  postUrl?: string;
  scheduledAt?: string;
  status: 'published' | 'scheduled';
  isProtected?: boolean;
  createdAt: string;
}

interface PostInsightStats {
  views: number;
  likes: number;
  comments: number;
  shares: number;
}

function formatCompactCount(n: number): string {
  if (!n || n <= 0) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}

interface PostHistoryModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
  fbConnection?: FacebookConnection | null;
}

export const PostHistoryModal: React.FC<PostHistoryModalProps> = ({
  open,
  onClose,
  user,
  fbConnection,
}) => {
  const [items, setItems] = useState<PostHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [insightsMap, setInsightsMap] = useState<Record<string, PostInsightStats>>({});
  const [loadingInsights, setLoadingInsights] = useState(false);

  const handleToggleProtect = async (id: string) => {
    if (!user?.token) return;
    const r = await fetch('/api/posts/toggle-protect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ id }),
    });
    const d = (await r.json()) as { ok?: boolean; isProtected?: boolean };
    if (d.ok) {
      setItems((prev) => prev.map((x) => (x.id === id ? { ...x, isProtected: d.isProtected } : x)));
    }
  };

  const fetchInsights = async (postList: PostHistoryItem[]) => {
    const pagesWithTokens = (fbConnection?.pages || []).filter((p) => Boolean(p.accessToken));
    const publishedWithIds = postList.filter((p) => p.status === 'published' && p.postId);
    if (pagesWithTokens.length === 0 || publishedWithIds.length === 0) return;

    setLoadingInsights(true);
    try {
      const r = await fetch('/api/posts/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization:'Bearer '+user?.token },
        body: JSON.stringify({
          posts: publishedWithIds.slice(0, 20).map((p) => ({
            id: p.id,
            pageName: p.pageName,
            postId: p.postId,
          })),
          fbPages: pagesWithTokens.map((p) => ({
            id: p.id,
            name: p.name,
            accessToken: p.accessToken,
          })),
        }),
      });
      const d = (await r.json()) as { ok?: boolean; insights?: Record<string, PostInsightStats> };
      if (d.ok && d.insights) {
        setInsightsMap(d.insights);
      }
    } catch {
      // ignore insights fetch errors
    } finally {
      setLoadingInsights(false);
    }
  };

  const loadHistory = async () => {
    if (!user?.token) return;
    setLoading(true);
    try {
      const r = await fetch('/api/posts/history', {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      const d = (await r.json()) as { ok?: boolean; items?: PostHistoryItem[] };
      if (d.ok && Array.isArray(d.items)) {
        setItems(d.items);
        fetchInsights(d.items);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) loadHistory();
  }, [open, user?.token]);

  if (!open) return null;

  const totalViews = Object.values(insightsMap).reduce((sum, s) => sum + (s.views || 0), 0);
  const totalLikes = Object.values(insightsMap).reduce((sum, s) => sum + (s.likes || 0), 0);
  const totalComments = Object.values(insightsMap).reduce((sum, s) => sum + (s.comments || 0), 0);

  return (
    <div
      className="tf-overlay fixed inset-0 z-[70] flex items-end justify-center overflow-y-auto bg-slate-950/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tf-dialog tf-history animate-fade-up relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-slate-200/80 bg-white shadow-2xl sm:rounded-[26px] dark:border-slate-400/20 dark:bg-[#0d1424]">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-600" />

        <div className="tf-toolbar flex items-center justify-between gap-3 border-b border-slate-200/80 bg-gradient-to-r from-[#1877F2]/[0.05] via-white to-white px-5 py-4 dark:border-white/10 dark:from-[#1877F2]/10 dark:via-[#0d1424] dark:to-[#0d1424]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1877F2] to-[#0b5ed7] text-white shadow-md shadow-blue-600/25">
              <History className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                ប្រវត្តិផុស &amp; ស្ថិតិ (Post Insights)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                តាមដាន Views, Likes និង Comments របស់ផុសនីមួយៗលើ Facebook
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadHistory}
              disabled={loading || loadingInsights}
              title="ធ្វើបច្ចុប្បន្នភាពស្ថិតិ"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-[#1877F2]/50 hover:text-[#1877F2] dark:border-white/15 dark:bg-white/10 dark:text-slate-300"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading || loadingInsights ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/10 dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Post Insights Summary Strip */}
        {items.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3 dark:border-white/10 dark:bg-white/[0.02]">
            <div className="rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-center dark:border-white/10 dark:bg-[#111829]">
              <div className="text-[10px] font-bold text-slate-400">ផុសសរុប</div>
              <div className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                {items.length}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-center dark:border-white/10 dark:bg-[#111829]">
              <div className="text-[10px] font-bold text-slate-400">Views សរុប</div>
              <div className="font-display text-sm font-extrabold text-[#1877F2]">
                {loadingInsights && totalViews === 0 ? '...' : formatCompactCount(totalViews)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-center dark:border-white/10 dark:bg-[#111829]">
              <div className="text-[10px] font-bold text-slate-400">Likes សរុប</div>
              <div className="font-display text-sm font-extrabold text-rose-500">
                {loadingInsights && totalLikes === 0 ? '...' : formatCompactCount(totalLikes)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-center dark:border-white/10 dark:bg-[#111829]">
              <div className="text-[10px] font-bold text-slate-400">Comments</div>
              <div className="font-display text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                {loadingInsights && totalComments === 0 ? '...' : formatCompactCount(totalComments)}
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-700/60 dark:bg-[#111827]"
                >
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-24 rounded-full bg-slate-200 dark:bg-slate-700" />
                    <div className="h-4 w-16 rounded-full bg-slate-200 dark:bg-slate-700" />
                  </div>
                  <div className="mt-2.5 h-3 w-4/5 rounded-full bg-slate-200 dark:bg-slate-700/70" />
                  <div className="mt-2 flex gap-2">
                    <div className="h-5 w-16 rounded-lg bg-slate-200 dark:bg-slate-700/60" />
                    <div className="h-5 w-12 rounded-lg bg-slate-200 dark:bg-slate-700/60" />
                    <div className="h-5 w-12 rounded-lg bg-slate-200 dark:bg-slate-700/60" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 py-10 text-center text-xs text-slate-400 dark:border-white/15">
              មិនទាន់មានប្រវត្តិផុសនៅឡើយទេ — ពេលផុសជោគជ័យ វានឹងរក្សាទុកនៅទីនេះដោយស្វ័យប្រវត្តិ!
            </div>
          ) : (
            items.map((it) => {
              const stat = insightsMap[it.id];
              const isViral = stat && (stat.views >= 1000 || stat.likes >= 100);
              return (
                <div
                  key={it.id}
                  className="card-3d flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 transition hover:border-[#1877F2]/35 dark:border-slate-700/60 dark:bg-[#111827]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                      <span className="text-[#1877F2]">{it.pageName}</span>
                      <span className="rounded-full bg-[#1877F2]/10 px-2 py-0.5 text-[10px] text-[#1877F2] dark:text-blue-300">
                        {it.mode}
                      </span>
                      {it.status === 'scheduled' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-600 dark:text-amber-300">
                          <CalendarClock className="h-3 w-3" />
                          <span>កំណត់ម៉ោង {it.scheduledAt ? new Date(it.scheduledAt).toLocaleString() : ''}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-600 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>ផុសរួចរាល់</span>
                        </span>
                      )}
                      {isViral && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-500/15 px-2 py-0.5 text-[10px] font-extrabold text-orange-600 dark:text-orange-300">
                          <Flame className="h-3 w-3" />
                          <span>កំពុងផ្ទុះ</span>
                        </span>
                      )}
                    </div>
                    <div className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                      {it.caption || '(គ្មានអក្សរ Caption)'}
                    </div>

                    {/* Per-Post Insights (Views / Likes / Comments) */}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {stat ? (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#1877F2] dark:bg-blue-500/15 dark:text-blue-300">
                            <Eye className="h-3 w-3" />
                            <span>{formatCompactCount(stat.views)} Views</span>
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-500 dark:bg-rose-500/15 dark:text-rose-300">
                            <Heart className="h-3 w-3" />
                            <span>{formatCompactCount(stat.likes)}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                            <MessageCircle className="h-3 w-3" />
                            <span>{formatCompactCount(stat.comments)}</span>
                          </span>
                        </>
                      ) : loadingInsights && it.status === 'published' && it.postId ? (
                        <span className="text-[10.5px] text-slate-400">កំពុងទាញស្ថិតិ...</span>
                      ) : null}
                      <span className="text-[10.5px] text-slate-400">
                        {new Date(it.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleProtect(it.id)}
                      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition ${
                        it.isProtected
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-500 hover:text-slate-800 dark:bg-white/10 dark:hover:text-white'
                      }`}
                    >
                      {it.isProtected ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                      <span>{it.isProtected ? 'ការពារលីង' : 'សាធារណៈ'}</span>
                    </button>
                    {it.postUrl && (
                      <a
                        href={it.postUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl bg-[#1877F2]/12 px-3 py-1.5 text-xs font-bold text-[#1877F2] transition hover:bg-[#1877F2] hover:text-white dark:text-blue-300"
                      >
                        <span>មើលលើ FB</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
