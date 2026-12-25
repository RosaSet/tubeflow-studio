import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Facebook,
  Loader2,
  MessageCircleReply,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { buildFacebookOAuthUrl, getSavedMetaAppId } from '../lib/facebookApi';
import type { AuthUser, FacebookConnection, FbPage } from '../types';

interface PagePostItem {
  id: string;
  message?: string;
  created_time?: string;
  full_picture?: string;
  permalink_url?: string;
}

interface ServerAutoReplyRule {
  id: string;
  pageId: string;
  pageName: string;
  postId: string;
  postPreview: string;
  replyMessage: string;
  delaySeconds: number;
  replyAll: boolean;
  keywords: string;
  active: boolean;
  autoLike?: boolean;
  autoInbox?: boolean;
  inboxMessage?: string;
  repliedCount: number;
  lastCheckedAt?: string;
  lastError?: string;
  createdAt: string;
}

interface AutoReplyModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
  fbConnection: FacebookConnection | null;
  onOpenConnectFb: () => void;
  onNotify: (msg: string) => void;
}

export const AutoReplyModal: React.FC<AutoReplyModalProps> = ({
  open,
  onClose,
  user,
  fbConnection,
  onOpenConnectFb,
  onNotify,
}) => {
  const pages: FbPage[] = fbConnection?.pages || [];
  const [selectedPageId, setSelectedPageId] = useState<string>('');
  const [posts, setPosts] = useState<PagePostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [postsError, setPostsError] = useState('');

  const [selectedPostId, setSelectedPostId] = useState('');
  const [customPostId, setCustomPostId] = useState('');
  const [replyMessage, setReplyMessage] = useState(
    'សួស្តី {name} 👋 អរគុណសម្រាប់ការ Comment! សូមឆែក Inbox ដើម្បីទទួលព័ត៌មានលម្អិត 📩'
  );
  const [delaySeconds, setDelaySeconds] = useState<number>(10);
  const [replyAll, setReplyAll] = useState(true);
  const [keywords, setKeywords] = useState('');
  const [autoLike, setAutoLike] = useState(true);
  const [autoInbox, setAutoInbox] = useState(false);
  const [inboxMessage, setInboxMessage] = useState(
    'សួស្តី {name} 👋 នេះជាព័ត៌មានលម្អិត និងតម្លៃពិសេសសម្រាប់បង! សូមឆ្លើយតបមកវិញបើត្រូវការជំនួយ 🙏'
  );
  const [saving, setSaving] = useState(false);

  const [rules, setRules] = useState<ServerAutoReplyRule[]>([]);
  const [loadingRules, setLoadingRules] = useState(false);
  const [busyRuleId, setBusyRuleId] = useState('');
  const [missingPerms, setMissingPerms] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'create' | 'rules'>('create');

  useEffect(() => {
    if (!open || !fbConnection?.userAccessToken) {
      setMissingPerms([]);
      return;
    }
    const needed = ['pages_read_user_content', 'pages_manage_engagement'];
    if (Array.isArray(fbConnection.grantedPermissions) && fbConnection.grantedPermissions.length > 0) {
      setMissingPerms(needed.filter((p) => !fbConnection.grantedPermissions!.includes(p)));
      return;
    }
    fetch(`https://graph.facebook.com/v21.0/me/permissions?access_token=${encodeURIComponent(fbConnection.userAccessToken)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { data?: { permission?: string; status?: string }[] } | null) => {
        if (!d?.data) return;
        const granted = new Set(d.data.filter((x) => x.status === 'granted').map((x) => x.permission || ''));
        setMissingPerms(needed.filter((p) => !granted.has(p)));
      })
      .catch(() => {});
  }, [open, fbConnection?.userAccessToken, fbConnection?.grantedPermissions]);

  const selectedPage = pages.find((p) => p.id === selectedPageId) || pages[0] || null;

  useEffect(() => {
    if (open && pages.length > 0 && (!selectedPageId || !pages.some((p) => p.id === selectedPageId))) {
      setSelectedPageId(pages[0].id);
    }
  }, [open, pages, selectedPageId]);

  const loadRules = useCallback(async () => {
    if (!user?.token) return;
    setLoadingRules(true);
    try {
      const r = await fetch('/api/auto-reply/rules', {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      const d = (await r.json()) as { ok?: boolean; rules?: ServerAutoReplyRule[] };
      if (d.ok && Array.isArray(d.rules)) setRules(d.rules);
    } finally {
      setLoadingRules(false);
    }
  }, [user?.token]);

  const loadPagePosts = useCallback(async (page: FbPage | null) => {
    if (!page?.id || !page?.accessToken) {
      setPosts([]);
      return;
    }
    setLoadingPosts(true);
    setPostsError('');
    try {
      const r = await fetch('/api/fb/page-posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization:'Bearer '+user?.token },
        body: JSON.stringify({ pageId: page.id, pageAccessToken: page.accessToken }),
      });
      const d = (await r.json()) as { ok?: boolean; posts?: PagePostItem[]; error?: string };
      if (!r.ok || !d.ok) {
        setPostsError(d.error || 'មិនអាចទាញផុសពីផេកបានទេ។');
        setPosts([]);
        return;
      }
      const list = d.posts || [];
      setPosts(list);
      if (list.length > 0) setSelectedPostId(list[0].id);
    } catch {
      setPostsError('មានបញ្ហាការតភ្ជាប់ទៅ Facebook API។');
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    loadRules();
    if (user?.token && pages.length > 0) {
      const pageTokens: Record<string, string> = {};
      for (const p of pages) {
        if (p.id && p.accessToken) pageTokens[p.id] = p.accessToken;
      }
      fetch('/api/auto-reply/sync-tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
        body: JSON.stringify({ pageTokens }),
      }).catch(() => {});
    }
  }, [open, loadRules, user?.token, pages]);

  useEffect(() => {
    if (!open || !selectedPage) return;
    loadPagePosts(selectedPage);
  }, [open, selectedPage?.id, loadPagePosts]);

  if (!open) return null;

  const activePostId = customPostId.trim() || selectedPostId;
  const activePostObj = posts.find((p) => p.id === activePostId);
  const activePostPreview =
    activePostId === 'ALL_POSTS'
      ? 'គ្រប់ Content ទាំងអស់លើផេក (All Posts)'
      : activePostObj?.message?.trim() || (customPostId.trim() ? `Post ID: ${customPostId.trim()}` : 'ផុស Facebook');

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.token) {
      onNotify('សូមចូលគណនីជាមុនសិន។');
      return;
    }
    if (!selectedPage?.accessToken) {
      onNotify('សូមភ្ជាប់ផេក Facebook ជាមុនសិន។');
      return;
    }
    if (!activePostId) {
      onNotify('សូមជ្រើសរើសផុស ឬបញ្ចូល Post ID!');
      return;
    }
    if (!replyMessage.trim()) {
      onNotify('សូមសរសេរសារឆ្លើយតប!');
      return;
    }
    setSaving(true);
    try {
      const r = await fetch('/api/auto-reply/rules', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          pageId: selectedPage.id,
          pageName: selectedPage.name,
          pageAccessToken: selectedPage.accessToken,
          postId: activePostId,
          postPreview: activePostPreview,
          replyMessage: replyMessage.trim(),
          delaySeconds: Math.max(0, Number(delaySeconds) || 0),
          replyAll,
          keywords: replyAll ? '' : keywords.trim(),
          autoLike,
          autoInbox,
          inboxMessage: autoInbox ? inboxMessage.trim() : '',
        }),
      });
      const d = (await r.json()) as {
        ok?: boolean;
        rule?: ServerAutoReplyRule;
        repliedNow?: number;
        error?: string;
      };
      if (!r.ok || !d.ok || !d.rule) {
        onNotify(d.error || 'មិនអាចរក្សាទុកច្បាប់ Auto-Reply បានទេ។');
        return;
      }
      setRules((prev) => [d.rule!, ...prev]);
      setCustomPostId('');
      setActiveTab('rules');
      onNotify(
        d.repliedNow && d.repliedNow > 0
          ? `✅ បើក Auto-Reply ជោគជ័យ! បានឆ្លើយតប ${d.repliedNow} Comment ភ្លាមៗ!`
          : '✅ បើក Auto-Reply ជោគជ័យ! ប្រព័ន្ធនឹងឆ្លើយតបអូតូពេលមាន Comment ថ្មី។'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleRule = async (id: string) => {
    if (!user?.token) return;
    setBusyRuleId(id);
    try {
      const r = await fetch('/api/auto-reply/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
        body: JSON.stringify({ id }),
      });
      const d = (await r.json()) as { ok?: boolean; active?: boolean };
      if (d.ok) {
        setRules((prev) => prev.map((x) => (x.id === id ? { ...x, active: Boolean(d.active) } : x)));
      }
    } finally {
      setBusyRuleId('');
    }
  };

  const handleRunNow = async (id: string) => {
    if (!user?.token) return;
    setBusyRuleId(id);
    try {
      const targetRule = rules.find((x) => x.id === id);
      const freshPage = targetRule ? pages.find((p) => p.id === targetRule.pageId) : undefined;
      const r = await fetch('/api/auto-reply/run-now', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
        body: JSON.stringify({ id, pageAccessToken: freshPage?.accessToken || '' }),
      });
      const d = (await r.json()) as { ok?: boolean; repliedNow?: number; repliedCount?: number; error?: string };
      if (d.ok) {
        setRules((prev) =>
          prev.map((x) =>
            x.id === id ? { ...x, repliedCount: d.repliedCount ?? x.repliedCount, lastError: d.error } : x
          )
        );
        onNotify(
          d.error
            ? `⚠️ ${d.error}`
            : d.repliedNow && d.repliedNow > 0
              ? `🎉 បានឆ្លើយតប ${d.repliedNow} Comment ថ្មី!`
              : 'បានឆែករួចរាល់ — មិនទាន់មាន Comment ថ្មីដែលត្រូវឆ្លើយទេ។'
        );
      }
    } finally {
      setBusyRuleId('');
    }
  };

  const handleDeleteRule = async (id: string) => {
    if (!user?.token) return;
    setBusyRuleId(id);
    try {
      await fetch('/api/auto-reply/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
        body: JSON.stringify({ id }),
      });
      setRules((prev) => prev.filter((x) => x.id !== id));
      onNotify('បានលុបច្បាប់ Auto-Reply ហើយ។');
    } finally {
      setBusyRuleId('');
    }
  };

  return (
    <div
      className="tf-overlay fixed inset-0 z-[70] flex items-end justify-center overflow-y-auto bg-slate-950/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tf-dialog tf-reply animate-fade-up relative flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-slate-900/15 bg-white shadow-2xl sm:rounded-[26px] dark:border-slate-400/20 dark:bg-[#0d1424]">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-600" />

        {/* Header */}
        <div className="tf-toolbar flex items-center justify-between gap-3 border-b border-slate-900/10 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-700 to-teal-700 text-white shadow-md">
              <MessageCircleReply className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                Auto Reply Comment (ឆ្លើយតបស្វ័យប្រវត្តិ)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ជ្រើសផេក + ផុស/Content + កំណត់សារ &amp; ម៉ោងឆ្លើយតបគ្រប់ Comment
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10 bg-slate-100 text-slate-500 hover:text-slate-900 dark:border-white/15 dark:bg-white/10 dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Clean 2-Tab Navigation */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-900/10 bg-slate-50/70 px-5 py-2.5 dark:border-white/10 dark:bg-white/[0.02]">
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
              activeTab === 'create'
                ? 'bg-gradient-to-r from-emerald-700 to-teal-700 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/5'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>បង្កើត Auto Reply ថ្មី</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rules')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
              activeTab === 'rules'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/5'
            }`}
          >
            <MessageCircleReply className="h-3.5 w-3.5" />
            <span>ច្បាប់កំពុងដំណើរការ ({rules.length})</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {activeTab === 'create' && (pages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-blue-500/35 bg-blue-500/[0.06] p-6 text-center">
              <Facebook className="mx-auto h-9 w-9 text-[#1877F2]" />
              <h3 className="mt-2 text-sm font-extrabold">មិនទាន់មានផេក Facebook ភ្ជាប់នៅឡើយទេ</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                សូមភ្ជាប់គណនី Facebook ជាមុនសិន ដើម្បីជ្រើសផេក និងផុសដាក់ Auto-Reply Comment។
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenConnectFb();
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-4 py-2.5 text-xs font-extrabold text-white shadow"
              >
                <Facebook className="h-4 w-4" />
                <span>ភ្ជាប់គណនី Facebook</span>
              </button>
            </div>
          ) : (
            <>
              {missingPerms.length > 0 && (
                <div className="rounded-2xl border border-amber-500/35 bg-amber-500/[0.08] p-3.5 text-xs">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="font-extrabold text-amber-700 dark:text-amber-300">
                        Token Facebook បច្ចុប្បន្នមិនទាន់មានសិទ្ធិ: {missingPerms.join(', ')}
                      </p>
                      <p className="leading-relaxed text-slate-600 dark:text-slate-300">
                        ១. ពេលចុចភ្ជាប់ Facebook សូមចុច <strong className="text-slate-900 dark:text-white">Edit access (កែសម្រួលសិទ្ធិ)</strong> ហើយបើក ON ទាំងអស់ ឬចូល{' '}
                        <a
                          href="https://www.facebook.com/settings?tab=business_tools"
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-blue-500 underline"
                        >
                          Facebook Business Integrations
                        </a>{' '}
                        លុប <strong className="text-slate-900 dark:text-white">TubeFlow</strong> ចេញសិន រួចភ្ជាប់ម្ដងទៀត។
                        <br />
                        ២. បើគណនី Facebook នេះមិនមែនជា Admin នៃ Meta App ទេ សូមបន្ថែមគណនីនេះជា <strong className="text-slate-900 dark:text-white">Admin / Tester</strong> ក្នុង <strong className="text-slate-900 dark:text-white">Meta App → App Roles → Roles</strong> (ព្រោះសិទ្ធិនេះនៅ Ready for testing)។
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const appId = getSavedMetaAppId();
                          if (/^\d{6,25}$/.test(appId)) {
                            window.location.href = buildFacebookOAuthUrl(appId, 'rerequest');
                          } else {
                            onOpenConnectFb();
                          }
                        }}
                        className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#166fe5]"
                      >
                        <Facebook className="h-3.5 w-3.5" />
                        <span>សុំសិទ្ធិ Facebook ឡើងវិញ (Re-authorize)</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
              <form onSubmit={handleSaveRule} className="space-y-4">
              {/* 1. Select Facebook Page */}
              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  ១. ជ្រើសរើសផេក Facebook
                </label>
                <select
                  value={selectedPage?.id || ''}
                  onChange={(e) => setSelectedPageId(e.target.value)}
                  className="w-full rounded-xl border border-slate-900/15 bg-slate-100 px-3.5 py-2.5 text-xs font-bold text-slate-900 dark:border-white/15 dark:bg-[#090d19] dark:text-white"
                >
                  {pages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                      {p.ownerProfileName ? ` (${p.ownerProfileName})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Pick Post / Content from Page */}
              <div className="space-y-2.5 rounded-2xl border border-slate-900/10 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.02]">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    ២. ជ្រើសរើសផុស (Content) ដែលចង់ដាក់ Auto Reply
                  </label>
                  <button
                    type="button"
                    onClick={() => loadPagePosts(selectedPage)}
                    disabled={loadingPosts}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-500 hover:underline"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingPosts ? 'animate-spin' : ''}`} />
                    <span>ទាញផុសថ្មី</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPostId('ALL_POSTS');
                      setCustomPostId('');
                    }}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                      selectedPostId === 'ALL_POSTS' && !customPostId.trim()
                        ? 'border-emerald-500 bg-emerald-500/15 shadow-sm'
                        : 'border-slate-900/10 bg-white hover:border-emerald-500/50 dark:border-white/10 dark:bg-[#090d19]'
                    }`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-700 to-teal-700 text-[10px] font-extrabold text-white">
                      ALL
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">គ្រប់ Content ទាំងអស់</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">តបអូតូលើផុសថ្មីៗទាំងអស់</div>
                    </div>
                    {selectedPostId === 'ALL_POSTS' && !customPostId.trim() && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (selectedPostId === 'ALL_POSTS') {
                        setSelectedPostId(posts[0]?.id || '');
                      }
                    }}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                      selectedPostId !== 'ALL_POSTS' || customPostId.trim()
                        ? 'border-blue-500 bg-blue-500/10 shadow-sm'
                        : 'border-slate-900/10 bg-white hover:border-blue-500/50 dark:border-white/10 dark:bg-[#090d19]'
                    }`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-500">
                      <Facebook className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">ជ្រើសផុសជាក់លាក់ (១ ផុស)</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">រើសពីបញ្ជី ឬដាក់ Post ID</div>
                    </div>
                    {(selectedPostId !== 'ALL_POSTS' || customPostId.trim()) && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-500" />
                    )}
                  </button>
                </div>

                {postsError && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                    {postsError}
                  </div>
                )}

                {(selectedPostId !== 'ALL_POSTS' || customPostId.trim()) && (
                  <>
                    {loadingPosts ? (
                      <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-900/10 py-5 text-xs text-slate-500 dark:border-white/10">
                        <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                        <span>កំពុងទាញផុសពីផេក {selectedPage?.name}...</span>
                      </div>
                    ) : posts.length > 0 ? (
                      <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                        {posts.map((post) => {
                          const active = !customPostId.trim() && selectedPostId === post.id;
                          return (
                            <button
                              key={post.id}
                              type="button"
                              onClick={() => {
                                setCustomPostId('');
                                setSelectedPostId(post.id);
                              }}
                              className={`flex w-full items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                                active
                                  ? 'border-blue-500 bg-blue-500/10'
                                  : 'border-slate-900/10 bg-white hover:border-blue-500/40 dark:border-white/10 dark:bg-[#090d19]'
                              }`}
                            >
                              {post.full_picture ? (
                                <img
                                  src={post.full_picture}
                                  alt=""
                                  className="h-10 w-10 shrink-0 rounded-lg object-cover"
                                />
                              ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-500">
                                  <Facebook className="h-4 w-4" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="line-clamp-1 text-xs font-bold text-slate-900 dark:text-white">
                                  {post.message?.trim() || '(ផុសរូបភាព / វីដេអូ គ្មានអក្សរ)'}
                                </div>
                                <div className="mt-0.5 text-[10px] text-slate-400">
                                  {post.created_time ? new Date(post.created_time).toLocaleString() : post.id}
                                </div>
                              </div>
                              {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-500" />}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-slate-900/10 p-3 text-center text-xs text-slate-500 dark:border-white/10">
                        មិនទាន់ឃើញផុសក្នុងផេកនេះទេ — បងអាចបញ្ចូល Post ID ខាងក្រោមបាន។
                      </div>
                    )}

                    <input
                      type="text"
                      value={customPostId}
                      onChange={(e) => setCustomPostId(e.target.value)}
                      placeholder="ឬបិទភ្ជាប់ Post ID ដោយផ្ទាល់ (ឧ. 123456789_987654321)"
                      className="w-full rounded-xl border border-slate-900/10 bg-white px-3 py-2 text-xs outline-none dark:border-white/10 dark:bg-[#090d19]"
                    />
                  </>
                )}
              </div>

              {/* 3. Custom Reply Message */}
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    ៣. សារឆ្លើយតប Comment (Customize ដោយខ្លួនឯង)
                  </label>
                  <div className="flex flex-wrap items-center gap-1">
                    {[
                      { label: '+ ឈ្មោះ {name}', insert: '{name} ' },
                      { label: '❤️', insert: '❤️' },
                      { label: '🙏', insert: '🙏' },
                      { label: '📩 ឆែក Inbox', insert: ' សូមឆែក Inbox បង 🙏' },
                    ].map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => setReplyMessage((prev) => `${prev}${chip.insert}`)}
                        className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-bold text-emerald-600 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="សរសេរសារដែលចង់ Reply ទៅគ្រប់ Comment (ចុច '+ ឈ្មោះ {name}' ដើម្បីហៅឈ្មោះអ្នក Comment)..."
                  className="w-full rounded-xl border border-slate-900/15 bg-slate-100 p-3 text-xs leading-relaxed outline-none focus:border-emerald-500 dark:border-white/15 dark:bg-[#090d19]"
                />
              </div>

              {/* 4. Custom Delay + Reply All / Keywords */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-900/10 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold">
                    <Clock className="h-3.5 w-3.5 text-blue-500" />
                    <span>រយៈពេលឆ្លើយតប (វិនាទី)</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'ភ្លាមៗ (0s)', val: 0 },
                      { label: '10 វិនាទី', val: 10 },
                      { label: '30 វិនាទី', val: 30 },
                      { label: '1 នាទី', val: 60 },
                    ].map((p) => (
                      <button
                        key={p.val}
                        type="button"
                        onClick={() => setDelaySeconds(p.val)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          delaySeconds === p.val
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-[11px]">
                    <span className="text-slate-500">ឬកំណត់ខ្លួនឯង៖</span>
                    <input
                      type="number"
                      min={0}
                      max={86400}
                      value={delaySeconds}
                      onChange={(e) => setDelaySeconds(Math.max(0, Number(e.target.value) || 0))}
                      className="w-20 rounded-lg border border-slate-900/15 bg-white px-2 py-1 text-center font-bold dark:border-white/15 dark:bg-[#090d19]"
                    />
                    <span className="text-slate-500">វិនាទី</span>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-900/10 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="mb-2 text-xs font-extrabold">វិធីឆ្លើយតប Comment</div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReplyAll(true)}
                      className={`flex-1 rounded-lg py-1.5 text-[11px] font-bold ${
                        replyAll
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                      }`}
                    >
                      គ្រប់ Comment ទាំងអស់
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyAll(false)}
                      className={`flex-1 rounded-lg py-1.5 text-[11px] font-bold ${
                        !replyAll
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                      }`}
                    >
                      តាមពាក្យគន្លឹះ
                    </button>
                  </div>
                  {!replyAll && (
                    <input
                      type="text"
                      value={keywords}
                      onChange={(e) => setKeywords(e.target.value)}
                      placeholder="ឧ. តម្លៃ, price, inbox, ចង់បាន"
                      className="mt-2 w-full rounded-lg border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-[#090d19]"
                    />
                  )}
                </div>
              </div>

              {/* 5. Auto Like + Auto Inbox (Private Reply) */}
              <div className="space-y-2.5 rounded-2xl border border-slate-900/10 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    ❤️ ចុច Love ❤️ Comment អូតូ (Auto Love)
                  </span>
                  <input
                    type="checkbox"
                    checked={autoLike}
                    onChange={(e) => setAutoLike(e.target.checked)}
                    className="h-4 w-4 accent-rose-500"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-slate-900/10 pt-2.5 dark:border-white/10">
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    📩 ផ្ញើសារចូល Messenger Inbox អូតូ (Private Reply)
                  </span>
                  <input
                    type="checkbox"
                    checked={autoInbox}
                    onChange={(e) => setAutoInbox(e.target.checked)}
                    className="h-4 w-4 accent-blue-500"
                  />
                </label>

                {autoInbox && (
                  <textarea
                    rows={2}
                    value={inboxMessage}
                    onChange={(e) => setInboxMessage(e.target.value)}
                    placeholder="សារដែលចង់ផ្ញើចូល Inbox របស់អ្នក Comment (ប្រើ {name} បាន)..."
                    className="w-full rounded-xl border border-slate-900/15 bg-white p-2.5 text-xs outline-none dark:border-white/15 dark:bg-[#090d19]"
                  />
                )}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-700 py-3 text-xs font-extrabold text-white shadow-lg shadow-emerald-600/25 hover:brightness-110 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                <span>
                  {activePostId === 'ALL_POSTS'
                    ? 'រក្សាទុក & បើក Auto Reply គ្រប់ Content'
                    : 'រក្សាទុក & បើក Auto Reply លើផុសនេះ'}
                </span>
              </button>
            </form>
            </>
          ))}

          {/* Active Auto-Reply Rules List */}
          {activeTab === 'rules' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                ច្បាប់ Auto Reply កំពុងដំណើរការ ({rules.length})
              </h3>
              <div className="flex items-center gap-2">
                {loadingRules && <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-500" />}
                <button
                  type="button"
                  onClick={() => setActiveTab('create')}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-600 hover:bg-emerald-500/25 dark:text-emerald-300"
                >
                  <Plus className="h-3 w-3" />
                  <span>បង្កើតថ្មី</span>
                </button>
              </div>
            </div>

            {rules.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-400/30 py-4 text-center text-xs text-slate-400">
                មិនទាន់មានច្បាប់ Auto Reply នៅឡើយទេ
              </div>
            ) : (
              <div className="space-y-2">
                {rules.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-slate-900/10 bg-slate-50/90 p-3 dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
                          <span className="text-blue-500">{r.pageName}</span>
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-600 dark:text-emerald-300">
                            បានឆ្លើយ {r.repliedCount} comment
                          </span>
                          <span className="rounded-full bg-slate-500/15 px-2 py-0.5 text-[10px] text-slate-500">
                            ពន្យារ {r.delaySeconds}s • {r.replyAll ? 'គ្រប់ Comment' : r.keywords}
                          </span>
                          {r.autoLike && (
                            <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] text-rose-500">
                              ❤️ Auto Love
                            </span>
                          )}
                          {r.autoInbox && (
                            <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] text-blue-500">
                              📩 Auto Inbox
                            </span>
                          )}
                        </div>
                        <div className="mt-1 line-clamp-1 text-[11px] font-semibold text-slate-500">
                          ផុស៖ {r.postPreview}
                        </div>
                        <div className="mt-1 rounded-lg bg-white/80 px-2.5 py-1.5 text-[11px] text-slate-700 dark:bg-[#090d19] dark:text-slate-200">
                          💬 {r.replyMessage}
                        </div>
                        {r.lastError && (
                          <div className="mt-1 text-[10.5px] font-semibold text-rose-500">⚠️ {r.lastError}</div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyRuleId === r.id}
                          onClick={() => handleRunNow(r.id)}
                          title="ឆែក និងឆ្លើយឥឡូវ"
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-500/15 px-2.5 py-1.5 text-[11px] font-bold text-blue-600 hover:bg-blue-500/25 dark:text-blue-300"
                        >
                          <Play className="h-3 w-3" />
                          <span>ឆែកឥឡូវ</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyRuleId === r.id}
                          onClick={() => handleToggleRule(r.id)}
                          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                            r.active
                              ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                              : 'bg-slate-500/20 text-slate-500'
                          }`}
                        >
                          {r.active ? 'បើក' : 'បិទ'}
                        </button>
                        <button
                          type="button"
                          disabled={busyRuleId === r.id}
                          onClick={() => handleDeleteRule(r.id)}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}
        </div>
      </div>
    </div>
  );
};
