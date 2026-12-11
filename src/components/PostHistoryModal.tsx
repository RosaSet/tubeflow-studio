import React, { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, ExternalLink, History, Loader2, Lock, RefreshCw, Unlock, X } from 'lucide-react';
import type { AuthUser } from '../types';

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

interface PostHistoryModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
}

export const PostHistoryModal: React.FC<PostHistoryModalProps> = ({ open, onClose, user }) => {
  const [items, setItems] = useState<PostHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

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

  const loadHistory = async () => {
    if (!user?.token) return;
    setLoading(true);
    try {
      const r = await fetch('/api/posts/history', {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      const d = (await r.json()) as { ok?: boolean; items?: PostHistoryItem[] };
      if (d.ok && Array.isArray(d.items)) setItems(d.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) loadHistory();
  }, [open, user?.token]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center overflow-y-auto bg-slate-950/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-up relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-slate-900/15 bg-white shadow-2xl sm:rounded-[26px] dark:border-slate-400/20 dark:bg-[#0d1424]">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-600" />

        <div className="flex items-center justify-between border-b border-slate-900/10 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-md">
              <History className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                ប្រវត្តិផុស (Post History)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ផុសទាំងអស់ដែលបានផុស ឬកំណត់ម៉ោងផុសទៅកាន់ Facebook Pages
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadHistory}
              disabled={loading}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10 bg-slate-100 text-slate-600 dark:border-white/15 dark:bg-white/10 dark:text-slate-300"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10 bg-slate-100 text-slate-500 dark:border-white/15 dark:bg-white/10 dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
              <span>កំពុងទាញប្រវត្តិផុស...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-400/30 py-10 text-center text-xs text-slate-400">
              មិនទាន់មានប្រវត្តិផុសនៅឡើយទេ — ពេលផុសជោគជ័យ វានឹងរក្សាទុកនៅទីនេះដោយស្វ័យប្រវត្តិ!
            </div>
          ) : (
            items.map((it) => (
              <div
                key={it.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-900/10 bg-slate-50/90 p-3.5 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                    <span className="text-blue-500">{it.pageName}</span>
                    <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] text-indigo-500 dark:text-indigo-300">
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
                  </div>
                  <div className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                    {it.caption || '(គ្មានអក្សរ Caption)'}
                  </div>
                  <div className="mt-1 text-[10.5px] text-slate-400">
                    {new Date(it.createdAt).toLocaleString()}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleProtect(it.id)}
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition ${
                      it.isProtected
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        : 'bg-slate-500/15 text-slate-500 hover:text-slate-800 dark:hover:text-white'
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
                      className="inline-flex items-center gap-1 rounded-xl bg-blue-500/15 px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-500/25 dark:text-blue-300"
                    >
                      <span>មើលលើ FB</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
