import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Clapperboard,
  Download,
  ExternalLink,
  Facebook,
  Film,
  History,
  Image as ImageIcon,
  Layers,
  ListTree,
  Lock,
  MessageCircleReply,
  PenSquare,
  PlayCircle,
  Radio,
  Smartphone,
  Sparkles,
  Trash2,
  Video,
  Zap,
} from 'lucide-react';
import type {
  AccentColor,
  AuthUser,
  AutoReplyRule,
  FacebookConnection,
  ModalState,
  PageToolItem,
  TabId,
} from './types';
import {
  INITIAL_AUTO_REPLY_RULES,
  PAGE_TOOLS,
  SOCIAL_PLATFORMS,
} from './data/studioData';
import { AuthScreen } from './components/AuthScreen';
import { FacebookConnectModal } from './components/FacebookConnectModal';
import { StudioShell } from './components/StudioSidebar';
import { CommandPalette, StudioModals } from './components/StudioModals';
import { VideoCarouselPEStudio } from './components/VideoCarouselPEStudio';
import { ContactView, PricingView } from './components/SecondaryViews';
import { AdminDashboard } from './components/AdminDashboard';
import { PaywallModal } from './components/PaywallModal';
import { AutoReplyModal } from './components/AutoReplyModal';
import { PostHistoryModal } from './components/PostHistoryModal';
import { UserGuideModal } from './components/UserGuideModal';
import { VideoDownloaderModal } from './components/VideoDownloaderModal';
import {
  canUserAccessTier,
  getRequiredTierForTool,
  getTierBadgeLabel,
  type PlanTierDef,
} from './data/plansData';
import { fetchRealFacebookConnection, parseFacebookOAuthHash, buildFacebookOAuthUrl, getSavedMetaAppId } from './lib/facebookApi';

const ACCENT_ICON_STYLES: Record<AccentColor, string> = {
  blue: 'bg-blue-600/12 text-blue-600 border-blue-600/25 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-400/25',
  cyan: 'bg-slate-900/[0.04] text-slate-700 border-slate-900/10 dark:bg-white/[0.06] dark:text-slate-200 dark:border-white/10',
  indigo: 'bg-slate-900/[0.04] text-slate-700 border-slate-900/10 dark:bg-white/[0.06] dark:text-slate-200 dark:border-white/10',
  rose: 'bg-slate-900/[0.04] text-slate-700 border-slate-900/10 dark:bg-white/[0.06] dark:text-slate-200 dark:border-white/10',
  violet: 'bg-slate-900/[0.04] text-slate-700 border-slate-900/10 dark:bg-white/[0.06] dark:text-slate-200 dark:border-white/10',
  sky: 'bg-slate-900/[0.04] text-slate-700 border-slate-900/10 dark:bg-white/[0.06] dark:text-slate-200 dark:border-white/10',
  fuchsia: 'bg-slate-900/[0.04] text-slate-700 border-slate-900/10 dark:bg-white/[0.06] dark:text-slate-200 dark:border-white/10',
  amber: 'bg-slate-900/[0.04] text-slate-700 border-slate-900/10 dark:bg-white/[0.06] dark:text-slate-200 dark:border-white/10',
  emerald: 'bg-slate-900/[0.04] text-slate-700 border-slate-900/10 dark:bg-white/[0.06] dark:text-slate-200 dark:border-white/10',
};

type ToolCategory = 'all' | 'video' | 'photo' | 'live';

function renderPageToolIcon(key: PageToolItem['iconKey']) {
  const cls = 'h-4.5 w-4.5';
  switch (key) {
    case 'text':
      return <PenSquare className={cls} />;
    case 'photos':
      return <ImageIcon className={cls} />;
    case 'videos':
      return <Video className={cls} />;
    case 'live':
      return <Radio className={cls} />;
    case 'carousel':
      return <Layers className={cls} />;
    case 'videoCta':
      return <PlayCircle className={cls} />;
    case 'photoCta':
      return <ExternalLink className={cls} />;
    case 'reels':
      return <Clapperboard className={cls} />;
    case 'instant':
      return <Zap className={cls} />;
    case 'stories':
      return <Sparkles className={cls} />;
  }
}

function renderSocialActionIcon(icon: 'video' | 'short' | 'photo' | 'reel' | 'post' | 'thread') {
  const cls = 'h-3.5 w-3.5 text-slate-400';
  switch (icon) {
    case 'video':
      return <Video className={cls} />;
    case 'short':
      return <Smartphone className={cls} />;
    case 'photo':
      return <ImageIcon className={cls} />;
    case 'reel':
      return <Film className={cls} />;
    case 'post':
      return <PenSquare className={cls} />;
    case 'thread':
      return <ListTree className={cls} />;
  }
}

function renderBrandLogo(id: 'youtube' | 'tiktok' | 'instagram' | 'x') {
  if (id === 'youtube') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/15 text-red-500">
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
        </svg>
      </div>
    );
  }
  if (id === 'tiktok') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-slate-900 dark:text-white">
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
        </svg>
      </div>
    );
  }
  if (id === 'instagram') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-pink-500/30 bg-gradient-to-br from-orange-500/20 via-pink-500/20 to-violet-500/20 text-pink-500 dark:text-pink-400">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
          <rect x="2" y="2" width="20" height="20" rx="5" />
          <circle cx="12" cy="12" r="4.5" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      </div>
    );
  }
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-400/30 bg-slate-500/15 text-slate-900 dark:text-white">
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    </div>
  );
}

const SESSION_KEY = 'pulsepost-session';
const FB_CONN_KEY = 'pulsepost-fb-connection';

function loadSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function mergeFacebookAccounts(
  existing: FacebookConnection | null,
  incoming: FacebookConnection
): FacebookConnection {
  const toAccountEntry = (c: FacebookConnection) => ({
    profileId: c.profileId,
    profileName: c.profileName,
    profilePicture: c.profilePicture,
    userAccessToken: c.userAccessToken,
    mode: c.mode,
    connectedAt: c.connectedAt,
    pages: c.pages.map((p) => ({
      ...p,
      ownerProfileId: p.ownerProfileId || c.profileId,
      ownerProfileName: p.ownerProfileName || c.profileName,
      ownerUserAccessToken: p.ownerUserAccessToken || c.userAccessToken,
      ownerAdAccountId: p.ownerAdAccountId || c.adAccounts?.[0]?.id || '',
    })),
    adAccounts: c.adAccounts,
  });

  const prevAccounts = existing
    ? existing.accounts && existing.accounts.length > 0
      ? existing.accounts
      : [toAccountEntry(existing)]
    : [];

  const incomingEntry = toAccountEntry(incoming);
  const nextAccounts = [
    ...prevAccounts.filter((a) => a.profileId !== incomingEntry.profileId),
    incomingEntry,
  ];

  // Merge all pages across connected FB accounts (deduplicate by page ID, latest token wins)
  const pageMap = new Map<string, FacebookConnection['pages'][number]>();
  for (const acc of nextAccounts) {
    for (const p of acc.pages) {
      pageMap.set(p.id, {
        ...p,
        ownerProfileId: p.ownerProfileId || acc.profileId,
        ownerProfileName: p.ownerProfileName || acc.profileName,
        ownerUserAccessToken: p.ownerUserAccessToken || acc.userAccessToken,
        ownerAdAccountId: p.ownerAdAccountId || acc.adAccounts?.[0]?.id || '',
      });
    }
  }
  const mergedPages = Array.from(pageMap.values());
  const prevSelected = existing?.selectedPageIds || [];
  const incomingIds = incomingEntry.pages.map((p) => p.id);
  const nextSelected = Array.from(new Set([...prevSelected, ...incomingIds])).filter((id) =>
    pageMap.has(id)
  );

  const combinedName =
    nextAccounts.length > 1
      ? `${nextAccounts[0].profileName} + ${nextAccounts.length - 1} គណនីទៀត`
      : incomingEntry.profileName;

  return {
    ...incoming,
    profileName: combinedName,
    pages: mergedPages,
    selectedPageIds: nextSelected.length > 0 ? nextSelected : mergedPages.map((p) => p.id),
    accounts: nextAccounts,
  };
}

function loadFbConnection(email?: string): FacebookConnection | null {
  if (!email) return null;
  try {
    const raw = localStorage.getItem(`${FB_CONN_KEY}-${email.toLowerCase()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FacebookConnection;
    if (!parsed.userAccessToken || (parsed.mode as string) === 'demo') {
      localStorage.removeItem(`${FB_CONN_KEY}-${email.toLowerCase()}`);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(loadSession);
  const [fbConnection, setFbConnection] = useState<FacebookConnection | null>(() => {
    const s = loadSession();
    return s ? loadFbConnection(s.email) : null;
  });
  const [fbModalOpen, setFbModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [peStudioOpen, setPeStudioOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [downloaderOpen, setDownloaderOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallFeature, setPaywallFeature] = useState('');
  const [paywallRequiredTier, setPaywallRequiredTier] = useState<'standard' | 'advance' | 'professional'>('standard');
  const [paywallInitialPlan, setPaywallInitialPlan] = useState<PlanTierDef | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [toolFilter, setToolFilter] = useState<ToolCategory>('all');
  const [isDark, setIsDark] = useState<boolean>(() => localStorage.getItem('pulsepost-theme') !== 'light');
  const [autoReplyRules, setAutoReplyRules] = useState<AutoReplyRule[]>(INITIAL_AUTO_REPLY_RULES);
  const [modal, setModal] = useState<ModalState>({ kind: 'none' });
  const [cmdOpen, setCmdOpen] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);

  const notify = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('pulsepost-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('pulsepost-theme', 'light');
    }
  }, [isDark]);

  const persistFbToServer = useCallback((activeUser: AuthUser | null, conn: FacebookConnection | null) => {
    if (!activeUser) return;
    if (conn) {
      localStorage.setItem(`${FB_CONN_KEY}-${activeUser.email.toLowerCase()}`, JSON.stringify(conn));
    } else {
      localStorage.removeItem(`${FB_CONN_KEY}-${activeUser.email.toLowerCase()}`);
    }
    if (activeUser.token) {
      fetch('/api/fb/connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeUser.token}`,
        },
        body: JSON.stringify({ fbConnection: conn }),
      }).catch(() => {});
    }
  }, []);

  // Refresh live paid / role status AND synced Facebook Accounts/Pages from backend on load
  useEffect(() => {
    if (!user?.token) return;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${user.token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; user?: AuthUser } | null) => {
        if (data?.ok && data.user) {
          setUser(data.user);
          localStorage.setItem(SESSION_KEY, JSON.stringify(data.user));
        }
      })
      .catch(() => {
        // ignore offline check
      });

    fetch('/api/fb/connection', {
      headers: { Authorization: `Bearer ${user.token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; fbConnection?: FacebookConnection | null } | null) => {
        if (data?.ok && data.fbConnection && Array.isArray(data.fbConnection.pages)) {
          setFbConnection(data.fbConnection);
          localStorage.setItem(
            `${FB_CONN_KEY}-${user.email.toLowerCase()}`,
            JSON.stringify(data.fbConnection)
          );
        }
      })
      .catch(() => {});
  }, [user?.token, user?.email]);

  // Handle real Facebook OAuth redirect callback
  useEffect(() => {
    const { accessToken, errorMessage } = parseFacebookOAuthHash();
    if (errorMessage) {
      notify(`Facebook Login canceled or failed: ${errorMessage}`);
      setFbModalOpen(true);
      return;
    }
    if (!accessToken) return;

    notify('Facebook authorized! Fetching your real Pages...');
    fetchRealFacebookConnection(accessToken, 'oauth')
      .then((conn) => {
        const activeUser = loadSession();
        const existingConn = activeUser ? loadFbConnection(activeUser.email) : null;
        const merged = mergeFacebookAccounts(existingConn, conn);
        setFbConnection(merged);
        if (activeUser) {
          persistFbToServer(activeUser, merged);
          if (activeUser.token) {
            fetch('/api/activity/log', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${activeUser.token}`,
              },
              body: JSON.stringify({
                action: 'ភ្ជាប់គណនី Facebook',
                detail: `${conn.profileName} (${conn.pages.length} ផេក)`,
                connectedPagesCount: merged.pages.length,
              }),
            }).catch(() => {});
          }
        }
        setFbModalOpen(true);
        notify(`Connected as ${conn.profileName}! Select your Pages to post.`);
      })
      .catch((err) => {
        notify(err instanceof Error ? err.message : 'Failed to load Facebook Pages.');
        setFbModalOpen(true);
      });
  }, [notify]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setAuthModalOpen(false);
        setFbModalOpen(false);
        setPeStudioOpen(false);
        setModal({ kind: 'none' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isPaidAccess = Boolean(user && (user.role === 'admin' || user.paid));
  const isLocked = !isPaidAccess;

  const requirePaidAccess = (
    featureName: string,
    action: () => void,
    requiredTier?: 'standard' | 'advance' | 'professional'
  ) => {
    const tier = requiredTier || getRequiredTierForTool(featureName);
    if (canUserAccessTier(user, tier)) {
      action();
      return;
    }
    setPaywallFeature(featureName);
    setPaywallRequiredTier(tier);
    setPaywallInitialPlan(null);
    setPaywallOpen(true);
  };

  const openComposer = (toolName: string, platform: string) => {
    const requiredTier =
      platform !== 'Facebook Pages' ? 'advance' : getRequiredTierForTool(toolName);
    requirePaidAccess(
      toolName,
      () => {
        const lower = toolName.toLowerCase();
        if (lower.includes('video carousel') || lower.includes('post pe') || lower.includes('carousel (post pe)')) {
          setPeStudioOpen(true);
          return;
        }
        setModal({ kind: 'composer', toolName, platform });
      },
      requiredTier
    );
  };

  const handleAuthSuccess = (nextUser: AuthUser, msg: string) => {
    setUser(nextUser);
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextUser));
    setFbConnection(loadFbConnection(nextUser.email));
    setAuthModalOpen(false);
    notify(msg);
  };

  const handleLogout = () => {
    setUser(null);
    setFbConnection(null);
    localStorage.removeItem(SESSION_KEY);
    setModal({ kind: 'none' });
    setFbModalOpen(false);
    setCmdOpen(false);
    notify('អ្នកបានចាកចេញពីគណនីដោយជោគជ័យ។');
  };

  const handleRequestConnectFb = () => {
    if (!user) {
      notify('សូមចូលគណនី ឬបង្កើតគណនីជាមុនសិន ដើម្បីភ្ជាប់ Facebook!');
      setAuthModalOpen(true);
      return;
    }
    // Already connected → open the Page selector
    if (fbConnection) {
      setFbModalOpen(true);
      return;
    }
    // Not connected yet → jump straight into Facebook OAuth (same on phone & computer, no extra login panel)
    const appId = getSavedMetaAppId();
    if (/^\d{6,25}$/.test(appId)) {
      notify('កំពុងបើកការភ្ជាប់ Facebook...');
      window.location.href = buildFacebookOAuthUrl(appId);
      return;
    }
    setFbModalOpen(true);
  };

  const selectedFbPageCount = fbConnection
    ? fbConnection.selectedPageIds?.length ?? fbConnection.pages.length
    : 0;

  const activeRuleCount = autoReplyRules.filter((r) => r.active).length;

  const filteredPageTools = useMemo(() => {
    if (toolFilter === 'all') return PAGE_TOOLS;
    if (toolFilter === 'video') {
      return PAGE_TOOLS.filter((t) =>
        ['videos', 'carousel', 'videoCta', 'reels'].includes(t.iconKey)
      );
    }
    if (toolFilter === 'photo') {
      return PAGE_TOOLS.filter((t) => ['text', 'photos', 'photoCta'].includes(t.iconKey));
    }
    return PAGE_TOOLS.filter((t) => ['live', 'instant', 'stories'].includes(t.iconKey));
  }, [toolFilter]);

  return (
    <div className="relative min-h-screen bg-[#f6f8fc] text-slate-900 transition-colors duration-300 dark:bg-[#070913] dark:text-slate-100">
      {/* Subtle Clean Ambient Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-44 left-1/3 h-[480px] w-[480px] rounded-full bg-blue-600/8 blur-[140px] dark:bg-blue-600/15" />
        <div className="bg-dot-grid absolute inset-0 opacity-55 [mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.35),transparent_80%)]" />
      </div>

      {/* NEW UNIQUE SIDEBAR + COMMAND BAR STUDIO SHELL */}
      <StudioShell
        user={user}
        isLocked={isLocked}
        fbConnection={fbConnection}
        selectedFbPageCount={selectedFbPageCount}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        isDark={isDark}
        onToggleTheme={() => {
          setIsDark((prev) => !prev);
          notify(`Switched to ${isDark ? 'Light' : 'Dark'} mode`);
        }}
        onOpenCmd={() => setCmdOpen(true)}
        onOpenPostPE={() => requirePaidAccess('វីដេអូ Carousel (Post PE)', () => setPeStudioOpen(true))}
        onQuickCreate={() => openComposer('អត្ថបទ & លីង', 'Facebook Pages')}
        onOpenHistory={() => {
          if (!user) {
            setAuthModalOpen(true);
            return;
          }
          setHistoryOpen(true);
        }}
        onOpenDownloader={() => setDownloaderOpen(true)}
        onOpenGuide={() => setGuideOpen(true)}
        onOpenModal={setModal}
        onOpenConnectFb={handleRequestConnectFb}
        onOpenLogin={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
      >
        <main className="mx-auto max-w-[1260px] px-3.5 py-4 sm:px-7 sm:py-7">
          {/* Subscription expiry reminder */}
          {(() => {
            if (!user || user.role === 'admin' || !user.paidUntil) return null;
            const msLeft = new Date(user.paidUntil).getTime() - Date.now();
            if (Number.isNaN(msLeft)) return null;
            const daysLeft = Math.ceil(msLeft / 86400000);
            if (msLeft > 0 && daysLeft > 3) return null;
            const expired = msLeft <= 0;
            return (
              <div
                className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold ${
                  expired
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                }`}
              >
                <span>
                  {expired
                    ? '🔒 កញ្ចប់របស់អ្នកបានផុតកំណត់ហើយ — មុខងារត្រូវបានចាក់សោ។ សូមបន្តកញ្ចប់ដើម្បីប្រើបន្ត។'
                    : `⏳ កញ្ចប់របស់អ្នកនឹងផុតកំណត់ក្នុង ${daysLeft} ថ្ងៃ (${new Date(user.paidUntil).toLocaleDateString()}) — បន្តកញ្ចប់ឥឡូវដើម្បីកុំឱ្យដាច់។`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPaywallFeature('');
                    setPaywallInitialPlan(null);
                    setPaywallOpen(true);
                  }}
                  className="rounded-xl bg-gradient-to-r from-[#2563eb] to-[#f43f5e] px-4 py-2 font-extrabold text-white shadow-md"
                >
                  បន្តកញ្ចប់ឥឡូវ
                </button>
              </div>
            );
          })()}
          {activeTab === 'dashboard' && (
            <div className="animate-fade-up space-y-5 sm:space-y-8">
              {/* ================= MOBILE-ONLY HOME (phone UI) ================= */}
              <section className="space-y-4 lg:hidden">
                {/* Official TubeFlow Hero Banner + Quick Connect Bar */}
                <div className="overflow-hidden rounded-[26px] border border-slate-900/10 bg-white/95 shadow-xl shadow-blue-950/15 backdrop-blur-xl dark:border-white/12 dark:bg-gradient-to-b dark:from-[#11192e] dark:to-[#0b1020] dark:shadow-black/50">
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-white">
                    <img
                      src="/tubeflow-banner.jpg"
                      alt="TubeFlow Official Banner"
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/35 to-transparent"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/70 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                      Meta Official API
                    </span>
                  </div>

                  <div className="border-t border-slate-900/[0.06] bg-white/95 p-4 dark:border-white/[0.08] dark:bg-transparent">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <p className="text-[13px] font-extrabold text-slate-900 dark:text-white">
                        {user ? `សួស្ដី ${user.name.split(' ')[0]} 👋` : 'សូមស្វាគមន៍មកកាន់ TubeFlow 👋'}
                      </p>
                      <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-bold text-blue-600 ring-1 ring-blue-500/20 dark:bg-blue-500/15 dark:text-blue-300">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                        រួចរាល់សម្រាប់ Post PE
                      </span>
                    </div>

                    {fbConnection ? (
                      <button
                        type="button"
                        onClick={handleRequestConnectFb}
                        className="flex w-full items-center justify-between rounded-2xl border border-blue-500/25 bg-gradient-to-r from-blue-500/[0.1] to-indigo-500/[0.06] px-3.5 py-3 text-left shadow-sm transition active:scale-[0.99] dark:border-blue-400/25 dark:from-blue-500/15 dark:to-indigo-500/10"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          {fbConnection.profilePicture ? (
                            <img
                              src={fbConnection.profilePicture}
                              alt={fbConnection.profileName}
                              className="h-9 w-9 shrink-0 rounded-xl object-cover ring-2 ring-blue-500/30"
                            />
                          ) : (
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1877F2] text-white shadow-md shadow-blue-600/30">
                              <Facebook className="h-4.5 w-4.5" />
                            </span>
                          )}
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-extrabold text-slate-900 dark:text-white">
                              {fbConnection.profileName}
                            </span>
                            <span className="block text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              បានភ្ជាប់ {selectedFbPageCount} ផេក រួចរាល់សម្រាប់ផុស
                            </span>
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={user ? handleRequestConnectFb : () => setAuthModalOpen(true)}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#1877F2] via-[#2563eb] to-[#4f46e5] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-600/30 transition active:scale-[0.98]"
                      >
                        <Facebook className="h-4 w-4" />
                        <span>{user ? 'ភ្ជាប់គណនី Facebook' : 'ចូលគណនី / បង្កើតគណនីថ្មី'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick action tiles (App-like 4-up dock) */}
                <div className="grid grid-cols-4 gap-2.5">
                  {[
                    {
                      label: 'Post PE',
                      icon: Layers,
                      primary: true,
                      tint: 'bg-gradient-to-br from-[#2563eb] to-[#4f46e5] text-white shadow-md shadow-blue-600/30',
                      action: () => requirePaidAccess('វីដេអូ Carousel (Post PE)', () => setPeStudioOpen(true)),
                    },
                    {
                      label: 'Reels',
                      icon: Clapperboard,
                      primary: false,
                      tint: 'bg-fuchsia-500/15 text-fuchsia-500 border border-fuchsia-500/20',
                      action: () => openComposer('ផុស Reels', 'Facebook Pages'),
                    },
                    {
                      label: 'រូបភាព',
                      icon: ImageIcon,
                      primary: false,
                      tint: 'bg-cyan-500/15 text-cyan-500 border border-cyan-500/20',
                      action: () => openComposer('ផុសរូបភាព (Photos)', 'Facebook Pages'),
                    },
                    {
                      label: 'អត្ថបទ',
                      icon: PenSquare,
                      primary: false,
                      tint: 'bg-indigo-500/15 text-indigo-500 border border-indigo-500/20',
                      action: () => openComposer('អត្ថបទ & លីង', 'Facebook Pages'),
                    },
                  ].map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={q.action}
                      className={`flex flex-col items-center gap-2 rounded-2xl border py-3 text-[11px] font-bold shadow-sm transition active:scale-95 ${
                        q.primary
                          ? 'border-blue-500/35 bg-blue-500/[0.08] dark:bg-blue-500/15'
                          : 'border-slate-900/[0.08] bg-white/95 hover:border-blue-500/35 dark:border-white/[0.08] dark:bg-[#0d1221]/95'
                      }`}
                    >
                      <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${q.tint}`}>
                        <q.icon className="h-5 w-5" />
                      </span>
                      <span className="truncate text-slate-700 dark:text-slate-100">{q.label}</span>
                    </button>
                  ))}
                </div>

                {/* Stats strip */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleRequestConnectFb}
                    className="flex items-center justify-between rounded-2xl border border-slate-900/[0.08] bg-white/95 p-3.5 text-left shadow-sm active:scale-95 dark:border-white/[0.08] dark:bg-[#0d1221]/95"
                  >
                    <div>
                      <div className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">ផេកដែលបានភ្ជាប់</div>
                      <div className="font-display text-xl font-extrabold tabular-nums text-blue-600 dark:text-blue-400">
                        {selectedFbPageCount} ផេក
                      </div>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/12 text-[#1877F2]">
                      <Facebook className="h-5 w-5" />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => requirePaidAccess('ឆ្លើយតបស្វ័យប្រវត្តិ', () => setModal({ kind: 'auto-reply' }))}
                    className="flex items-center justify-between rounded-2xl border border-slate-900/[0.08] bg-white/95 p-3.5 text-left shadow-sm active:scale-95 dark:border-white/[0.08] dark:bg-[#0d1221]/95"
                  >
                    <div>
                      <div className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">ឆ្លើយតបស្វ័យប្រវត្តិ</div>
                      <div className="font-display text-xl font-extrabold tabular-nums text-emerald-500">
                        {activeRuleCount} កំពុងបើក
                      </div>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                      <MessageCircleReply className="h-5 w-5" />
                    </span>
                  </button>
                </div>

                {/* Mobile 2x2 Quick Utilities Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        setAuthModalOpen(true);
                        return;
                      }
                      setHistoryOpen(true);
                    }}
                    className="flex items-center gap-2.5 rounded-2xl border border-slate-900/[0.08] bg-white/95 p-3 text-left shadow-sm active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#0d1221]/95"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400">
                      <History className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold">ប្រវត្តិផុស</div>
                      <div className="truncate text-[10px] text-slate-400">មើលផុសលើ FB</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGuideOpen(true)}
                    className="flex items-center gap-2.5 rounded-2xl border border-slate-900/[0.08] bg-white/95 p-3 text-left shadow-sm active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#0d1221]/95"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
                      <BookOpen className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold">របៀបប្រើ</div>
                      <div className="truncate text-[10px] text-slate-400">ណែនាំ ៥ ជំហាន</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => requirePaidAccess('ឆ្លើយតបស្វ័យប្រវត្តិ', () => setModal({ kind: 'auto-reply' }))}
                    className="flex items-center gap-2.5 rounded-2xl border border-slate-900/[0.08] bg-white/95 p-3 text-left shadow-sm active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#0d1221]/95"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                      <MessageCircleReply className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold">Auto Reply</div>
                      <div className="truncate text-[10px] text-slate-400">Love ❤️ + Inbox</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => requirePaidAccess('លុបផុសចាស់ៗ', () => setModal({ kind: 'delete-posts' }))}
                    className="flex items-center gap-2.5 rounded-2xl border border-slate-900/[0.08] bg-white/95 p-3 text-left shadow-sm active:scale-[0.98] dark:border-white/[0.08] dark:bg-[#0d1221]/95"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
                      <Trash2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold">លុបផុសចាស់ៗ</div>
                      <div className="truncate text-[10px] text-slate-400">សម្អាតផេកលឿន</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDownloaderOpen(true)}
                    className="col-span-2 flex items-center justify-between gap-2.5 rounded-2xl border border-blue-500/30 bg-gradient-to-r from-blue-500/[0.08] to-cyan-500/[0.06] p-3.5 text-left shadow-sm active:scale-[0.98] dark:from-blue-500/15 dark:to-cyan-500/10"
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] to-cyan-500 text-white shadow-sm">
                        <Download className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                          ដោនឡូតវីដេអូ (FB / TikTok / IG)
                        </div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-300">
                          ទាញវីដេអូ HD គ្មាន Watermark + Copy Caption
                        </div>
                      </div>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-blue-500" />
                  </button>
                </div>
              </section>

              {/* ROW 1: CLEAN EXECUTIVE TUBEFLOW HERO (desktop) */}
              <section className="hidden grid-cols-1 gap-4 lg:grid xl:grid-cols-12">
                <div className="relative overflow-hidden rounded-[28px] border border-slate-800/80 bg-gradient-to-br from-[#0b1224] via-[#101a36] to-[#16244a] p-6 text-white shadow-xl ring-1 ring-inset ring-white/10 sm:p-7 xl:col-span-8">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-indigo-500/15 blur-3xl"
                  />

                  <div className="relative z-10 grid h-full grid-cols-1 items-center gap-6 md:grid-cols-[1.4fr_0.95fr]">
                    <div className="flex flex-col justify-between gap-5">
                      <div>
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[11.5px] font-semibold text-blue-100 backdrop-blur-md">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-[#ff3b53]" />
                          <span>TubeFlow Studio • ភ្ជាប់ផ្ទាល់ជាមួយ Meta API</span>
                        </div>
                        <h1 className="font-display text-2xl leading-[1.3] font-extrabold tracking-tight sm:text-[28px]">
                          ផុសវីដេអូ Carousel (Post PE) ចូលផេក Facebook ក្នុងតែ ១ ចុច
                        </h1>
                        <p className="mt-2.5 text-[13.5px] leading-relaxed text-blue-100/80">
                          គ្រាន់តែបិទភ្ជាប់លីងវីដេអូ ប្រព័ន្ធនឹងទាញវីដេអូ HD + Caption អូតូ បង្កើត Card 1 វីដេអូ &amp; Card 2 រូបភាព មានប៊ូតុង Follow ហើយផុស ឬកំណត់ម៉ោងផុសចូលផេកភ្លាម។
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => requirePaidAccess('វីដេអូ Carousel (Post PE)', () => setPeStudioOpen(true))}
                          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563eb] to-[#3b82f6] px-5 py-3 text-xs font-extrabold text-white shadow-lg shadow-blue-900/40 transition hover:-translate-y-0.5 hover:brightness-110"
                        >
                          {isLocked ? <Lock className="h-4 w-4" /> : <Layers className="h-4 w-4" />}
                          <span>បើកផ្ទាំងផុស Post PE</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={handleRequestConnectFb}
                          className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/[0.08] px-4 py-3 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/15"
                        >
                          <Facebook className="h-4 w-4 text-sky-300" />
                          <span>
                            {fbConnection
                              ? `${fbConnection.profileName} (${selectedFbPageCount} ផេក)`
                              : 'ភ្ជាប់គណនី Facebook'}
                          </span>
                        </button>
                      </div>

                      {/* 3-Step Visual Workflow Strip */}
                      <div className="grid grid-cols-3 gap-2.5 border-t border-white/10 pt-4 text-[11px]">
                        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                          <div className="font-extrabold text-blue-300">១. បិទភ្ជាប់លីង</div>
                          <div className="mt-0.5 text-slate-300/80">ទាញ HD + Caption អូតូ</div>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                          <div className="font-extrabold text-blue-300">២. Post PE ឆ្លាតវៃ</div>
                          <div className="mt-0.5 text-slate-300/80">Card 1 វីដេអូ • Card 2 រូប</div>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                          <div className="font-extrabold text-blue-300">៣. ផុស &amp; Reply</div>
                          <div className="mt-0.5 text-slate-300/80">កំណត់ម៉ោង + Auto Inbox</div>
                        </div>
                      </div>
                    </div>

                    {/* TubeFlow Official Brand Banner Card */}
                    <div className="hidden overflow-hidden rounded-2xl border border-white/15 bg-white/95 p-1 shadow-2xl shadow-black/50 ring-1 ring-white/10 md:block">
                      <img
                        src="/tubeflow-banner.jpg"
                        alt="TubeFlow Official Brand Banner"
                        className="h-full w-full rounded-xl object-cover"
                      />
                    </div>
                  </div>
                </div>

                {/* Right Live Pulse Stack */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:col-span-4 xl:grid-cols-1">
                  <button
                    type="button"
                    onClick={handleRequestConnectFb}
                    className="flex items-center justify-between rounded-2xl border border-slate-900/10 bg-white/85 p-4 text-left shadow-sm backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-blue-500/50 dark:border-slate-400/15 dark:bg-[#0e1526]/85"
                  >
                    <div>
                      <span className="text-[11px] font-bold text-slate-500">
                        ផេក Facebook ដែលបានភ្ជាប់
                      </span>
                      <div className="font-display mt-1 text-2xl font-extrabold">{selectedFbPageCount} ផេក</div>
                    </div>
                    <span
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                        fbConnection
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-[#1877F2] text-white'
                      }`}
                    >
                      {fbConnection ? 'កំពុងដំណើរការ' : user ? 'ភ្ជាប់ឥឡូវ' : 'ចូលគណនី'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => requirePaidAccess('វីដេអូ Carousel (Post PE)', () => setPeStudioOpen(true))}
                    className="flex items-center justify-between rounded-2xl border border-slate-900/[0.08] bg-white/90 p-4 text-left shadow-sm backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-blue-500/50 dark:border-white/[0.08] dark:bg-[#0d1221]/90"
                  >
                    <div>
                      <span className="text-[11px] font-bold text-slate-500">
                        ឧបករណ៍ផុស Post PE
                      </span>
                      <div className="font-display mt-1 text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                        ១០ ប្រភេទ
                      </div>
                    </div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb]/20 to-[#f43f5e]/20 text-blue-500">
                      <Layers className="h-5 w-5" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => requirePaidAccess('ច្បាប់ឆ្លើយតបស្វ័យប្រវត្តិ', () => setModal({ kind: 'auto-reply' }))}
                    className="flex items-center justify-between rounded-2xl border border-slate-900/10 bg-white/85 p-4 text-left shadow-sm backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-emerald-500/50 dark:border-slate-400/15 dark:bg-[#0e1526]/85"
                  >
                    <div>
                      <span className="text-[11px] font-bold text-slate-500">
                        ច្បាប់ឆ្លើយតបស្វ័យប្រវត្តិ
                      </span>
                      <div className="font-display mt-1 text-2xl font-extrabold text-emerald-500">
                        {activeRuleCount} កំពុងបើក
                      </div>
                    </div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                      <MessageCircleReply className="h-5 w-5" />
                    </span>
                  </button>
                </div>
              </section>

              {/* ROW 2: FACEBOOK PAGE PUBLISHING DECK WITH CATEGORY FILTERS */}
              <section className="rounded-[24px] border border-slate-900/[0.08] bg-white/85 p-4 shadow-sm backdrop-blur-xl sm:p-6 dark:border-white/[0.08] dark:bg-[#0d1221]/85">
                <div className="mb-4 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-base font-extrabold tracking-tight sm:text-lg">
                      ឧបករណ៍ផុសចូលផេក Facebook
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      ជ្រើសរើសទម្រង់ផុស ដើម្បីផុស ឬកំណត់ម៉ោងផុសចូលផេកដែលបានភ្ជាប់ដោយផ្ទាល់
                    </p>
                  </div>

                  {/* Single-Line Swipeable Category Filter Pills on Phone */}
                  <div className="no-scrollbar flex w-full flex-nowrap gap-1.5 overflow-x-auto rounded-xl border border-slate-900/10 bg-slate-100 p-1 sm:inline-flex sm:w-auto dark:border-white/10 dark:bg-[#070913]">
                    {(
                      [
                        { id: 'all', label: 'ទាំងអស់ (10)' },
                        { id: 'video', label: 'វីដេអូ & Reels' },
                        { id: 'photo', label: 'រូបភាព & អត្ថបទ' },
                        { id: 'live', label: 'Live & Stories' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setToolFilter(cat.id)}
                        className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                          toolFilter === cat.id
                            ? 'bg-slate-900 text-white shadow-sm dark:bg-[#2563eb] dark:text-white'
                            : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mobile 2-Column Grid View -> Desktop Horizontal Bento Cards */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3 xl:grid-cols-5">
                  {filteredPageTools.map((tool) => {
                    const isPE = tool.id === 'video-carousel';
                    const requiredTier = getRequiredTierForTool(tool.id);
                    const toolLocked = !canUserAccessTier(user, requiredTier);
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => openComposer(tool.name, 'Facebook Pages')}
                        className={`group flex flex-col items-start gap-2.5 rounded-2xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] sm:p-4 ${
                          isPE
                            ? 'border-blue-500/45 bg-gradient-to-br from-blue-500/10 to-indigo-500/5 shadow-sm hover:border-blue-500 dark:bg-blue-500/10'
                            : 'border-slate-900/[0.08] bg-white/95 hover:border-blue-500/40 hover:shadow-md dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform group-hover:scale-105 ${ACCENT_ICON_STYLES[tool.accent]}`}
                          >
                            {renderPageToolIcon(tool.iconKey)}
                          </div>
                          {toolLocked ? (
                            <span className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full bg-slate-500/15 px-2 py-0.5 text-[9.5px] font-bold text-slate-600 dark:text-slate-300">
                              <Lock className="h-2.5 w-2.5" />
                              <span>{getTierBadgeLabel(requiredTier)}</span>
                            </span>
                          ) : isPE ? (
                            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#2563eb] px-2.5 py-0.5 text-[9.5px] font-bold text-white shadow-sm">
                              ពេញនិយម
                            </span>
                          ) : null}
                        </div>
                        <div className="w-full min-w-0">
                          <div className="line-clamp-1 text-[12.5px] font-extrabold text-slate-900 sm:text-[13.5px] dark:text-white">
                            {tool.name}
                          </div>
                          <div className="mt-0.5 line-clamp-1 text-[10.5px] text-slate-500 sm:text-[11.5px] dark:text-slate-400">
                            {tool.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* ROW 3: ASYMMETRIC BENTO — CROSS-PLATFORM SOCIALS (LEFT) + AUTOMATION DOCK (RIGHT) */}
              <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                {/* Left: Other Socials 2x2 */}
                <div className="rounded-[24px] border border-slate-900/10 bg-white/75 p-5 shadow-sm backdrop-blur-xl sm:p-6 xl:col-span-8 dark:border-slate-400/15 dark:bg-[#0d1424]/75">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-lg font-extrabold tracking-tight">
                        បណ្ដាញសង្គមផ្សេងៗ
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        ចែកចាយវីដេអូ Shorts, Reels, រូបភាព និងអត្ថបទទៅកាន់បណ្ដាញសង្គមផ្សេងទៀត
                      </p>
                    </div>
                    <span className="rounded-full border border-slate-900/10 bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-500 dark:border-slate-400/15 dark:bg-white/[0.04]">
                      ៤ បណ្ដាញ
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {SOCIAL_PLATFORMS.map((platform) => (
                      <div
                        key={platform.id}
                        className="rounded-2xl border border-slate-900/10 bg-white/85 p-4 transition hover:border-indigo-500/35 dark:border-slate-400/15 dark:bg-[#11192d]/80"
                      >
                        <div className="mb-3 flex items-center gap-3">
                          {renderBrandLogo(platform.id)}
                          <div>
                            <h3 className="text-sm font-bold">{platform.name}</h3>
                            <span className="text-[11.5px] text-slate-500 dark:text-slate-400">
                              {platform.subtitle}
                            </span>
                          </div>
                          <span className="ml-auto h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {platform.actions.map((act) => (
                            <button
                              key={act.toolName}
                              type="button"
                              onClick={() => openComposer(act.toolName, platform.name)}
                              className="flex items-center justify-between rounded-xl border border-slate-900/10 bg-slate-50 px-3 py-2 text-xs font-semibold transition hover:border-indigo-500/45 hover:bg-indigo-500/10 dark:border-slate-400/15 dark:bg-white/[0.04]"
                            >
                              <span className="flex items-center gap-1.5 truncate">
                                {renderSocialActionIcon(act.icon)}
                                <span className="truncate">{act.label}</span>
                              </span>
                              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: Automation & Utilities Stack */}
                <div className="flex flex-col justify-between rounded-[24px] border border-slate-900/10 bg-white/75 p-5 shadow-sm backdrop-blur-xl sm:p-6 xl:col-span-4 dark:border-slate-400/15 dark:bg-[#0d1424]/75">
                  <div className="mb-4">
                    <h2 className="font-display text-lg font-extrabold tracking-tight">
                      ស្វ័យប្រវត្តិកម្ម និងគ្រប់គ្រងផុស
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      សន្សំសំចៃពេលវេលាជាមួយការលុបផុស និងឆ្លើយតបស្វ័យប្រវត្តិ
                    </p>
                  </div>

                  <div className="flex flex-1 flex-col justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => requirePaidAccess('លុបផុសចាស់ៗ', () => setModal({ kind: 'delete-posts' }))}
                      className="group flex items-center gap-3 rounded-2xl border border-slate-900/[0.08] bg-white/90 p-3.5 text-left transition hover:border-rose-500/50 dark:border-white/[0.08] dark:bg-[#11182c]/85"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
                        <Trash2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold">លុបផុសចាស់ៗ</span>
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold text-rose-500">
                            រហ័ស
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          លុបផុសផ្សព្វផ្សាយចាស់ៗចេញពីផេកបានលឿន
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-rose-500" />
                    </button>

                    <button
                      type="button"
                      onClick={() => requirePaidAccess('ឆ្លើយតប Comment ស្វ័យប្រវត្តិ', () => setModal({ kind: 'auto-reply' }))}
                      className="group flex items-center gap-3 rounded-2xl border border-slate-900/10 bg-white/85 p-3.5 text-left transition hover:border-emerald-500/50 dark:border-slate-400/15 dark:bg-[#11192d]/80"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                        <MessageCircleReply className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold">ឆ្លើយតប Comment ស្វ័យប្រវត្តិ</span>
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">
                            {activeRuleCount} កំពុងបើក
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          ឆ្លើយតប Comment និងផ្ញើសារតាមពាក្យគន្លឹះអូតូ
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-500" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          setAuthModalOpen(true);
                          return;
                        }
                        setHistoryOpen(true);
                      }}
                      className="group flex items-center gap-3 rounded-2xl border border-slate-900/10 bg-white/85 p-3.5 text-left transition hover:border-blue-500/50 dark:border-slate-400/15 dark:bg-[#11192d]/80"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-500">
                        <History className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold">ប្រវត្តិផុស (Post History)</span>
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-bold text-blue-500">
                            Facebook
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          មើលផុសទាំងអស់ដែលបានផុស ឬកំណត់ម៉ោងទុក
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-500" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setGuideOpen(true)}
                      className="group flex items-center gap-3 rounded-2xl border border-slate-900/10 bg-white/85 p-3.5 text-left transition hover:border-indigo-500/50 dark:border-slate-400/15 dark:bg-[#11192d]/80"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
                        <BookOpen className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold">ណែនាំរបៀបប្រើ (User Guide)</span>
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-bold text-indigo-500">
                            ៥ ជំហាន
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          របៀបភ្ជាប់ផេក ផុស Post PE និង Auto Reply Comment
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDownloaderOpen(true)}
                      className="group flex items-center gap-3 rounded-2xl border border-blue-500/30 bg-blue-500/[0.05] p-3.5 text-left transition hover:border-blue-500 dark:bg-blue-500/10"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2563eb] text-white">
                        <Download className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold">ដោនឡូតវីដេអូ (FB / TikTok / IG)</span>
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-[#2563eb] px-2.5 py-0.5 text-[10px] font-bold text-white">
                            HD MP4
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          ទាញវីដេអូគ្មាន Logo + មានសម្លេង + Copy Caption
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-500" />
                    </button>
                  </div>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'pricing' && (
            <PricingView
              user={user}
              onSelectPlan={(plan) => {
                if (!user) {
                  setAuthModalOpen(true);
                  notify('សូមចូលគណនី ឬបង្កើតគណនីជាមុនសិន ដើម្បីទូទាត់!');
                  return;
                }
                setPaywallFeature('');
                setPaywallRequiredTier(plan.id);
                setPaywallInitialPlan(plan);
                setPaywallOpen(true);
              }}
            />
          )}
          {activeTab === 'contact' && <ContactView onNotify={notify} />}
          {activeTab === 'admin' && user?.role === 'admin' && (
            <AdminDashboard user={user} onNotify={notify} />
          )}
        </main>

        {/* Compact Studio Footer */}
        <footer className="mt-auto border-t border-slate-900/10 py-6 dark:border-slate-400/15">
          <div className="mx-auto flex max-w-[1260px] flex-wrap items-center justify-between gap-4 px-4 sm:px-7">
            <div className="flex items-center gap-2.5 text-xs text-slate-500">
              <img
                src="/tubeflow-icon.png"
                alt="TubeFlow"
                className="h-6 w-6 rounded-md bg-white p-0.5 ring-1 ring-slate-900/10"
              />
              <span>
                <strong className="text-slate-700 dark:text-slate-200">TubeFlow Studio</strong> • © 2026 All rights reserved.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900/10 bg-white px-2 py-1 text-[10.5px] font-bold text-slate-700 shadow-sm dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200">
                  <img src="/aba-icon.png" alt="ABA Pay" className="h-4 w-4 rounded object-cover" />
                  <span>ABA PAY</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900/10 bg-white px-2 py-1 text-[10.5px] font-bold text-slate-700 shadow-sm dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200">
                  <img src="/bakong-icon.png" alt="Bakong KHQR" className="h-4 w-4 rounded object-cover" />
                  <span>BAKONG KHQR</span>
                </span>
              </div>
              <button type="button" onClick={() => setGuideOpen(true)} className="hover:text-indigo-500">
                របៀបប្រើ
              </button>
              <button type="button" onClick={() => setActiveTab('pricing')} className="hover:text-indigo-500">
                តម្លៃកញ្ចប់
              </button>
              <button type="button" onClick={() => setActiveTab('contact')} className="hover:text-indigo-500">
                ទំនាក់ទំនង
              </button>
              <button
                type="button"
                onClick={() =>
                  setModal({
                    kind: 'legal',
                    title: 'លក្ខខណ្ឌប្រើប្រាស់',
                    content:
                      'TubeFlow Studio ផ្ដល់សេវាកម្មផុស និងកំណត់ម៉ោងផុសទៅកាន់ផេក Facebook ដោយអនុលោមតាមគោលការណ៍ផ្លូវការរបស់ Meta API។',
                  })
                }
                className="hover:text-indigo-500"
              >
                លក្ខខណ្ឌ
              </button>
              <button
                type="button"
                onClick={() =>
                  setModal({
                    kind: 'legal',
                    title: 'គោលការណ៍ឯកជនភាព',
                    content:
                      'ទិន្នន័យភ្ជាប់ Facebook និងផេករបស់អ្នកត្រូវបានការពារសុវត្ថិភាព និងមិនត្រូវបានចែករំលែកទៅភាគីទី ៣ ឡើយ។',
                  })
                }
                className="hover:text-indigo-500"
              >
                ឯកជនភាព
              </button>
            </div>
          </div>
        </footer>
      </StudioShell>

      {/* Modals & Command Palette */}
      <StudioModals
        user={user}
        modal={modal}
        onClose={() => setModal({ kind: 'none' })}
        fbConnection={fbConnection}
        onOpenConnectFb={handleRequestConnectFb}
        autoReplyRules={autoReplyRules}
        onAddAutoReply={(rule) =>
          setAutoReplyRules((prev) => [...prev, { ...rule, id: Date.now() }])
        }
        onToggleAutoReply={(id) =>
          setAutoReplyRules((prev) =>
            prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
          )
        }
        onNotify={notify}
      />

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onSelectTool={openComposer}
        onSelectTab={setActiveTab}
        onOpenModal={setModal}
      />

      {authModalOpen && (
        <AuthScreen
          onClose={() => setAuthModalOpen(false)}
          onAuthSuccess={handleAuthSuccess}
        />
      )}

      <FacebookConnectModal
        open={fbModalOpen}
        onClose={() => setFbModalOpen(false)}
        connection={fbConnection}
        onConnected={(conn) => {
          setFbConnection(conn);
          persistFbToServer(user, conn);
        }}
        onDisconnect={() => {
          setFbConnection(null);
          persistFbToServer(user, null);
        }}
        onNotify={notify}
      />

      <VideoCarouselPEStudio
        open={peStudioOpen}
        onClose={() => setPeStudioOpen(false)}
        fbConnection={fbConnection}
        onOpenConnectFb={handleRequestConnectFb}
        onNotify={notify}
      />

      <PaywallModal
        open={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        user={user}
        lockedFeatureName={paywallFeature}
        requiredTier={paywallRequiredTier}
        initialPlan={paywallInitialPlan}
        onRequireLogin={() => setAuthModalOpen(true)}
        onUserUpdated={(updatedUser) => {
          setUser(updatedUser);
          localStorage.setItem(SESSION_KEY, JSON.stringify(updatedUser));
        }}
        onNotify={notify}
      />

      <AutoReplyModal
        open={modal.kind === 'auto-reply'}
        onClose={() => setModal({ kind: 'none' })}
        user={user}
        fbConnection={fbConnection}
        onOpenConnectFb={handleRequestConnectFb}
        onNotify={notify}
      />

      <PostHistoryModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        user={user}
      />

      <UserGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onStartPostPE={() => requirePaidAccess('វីដេអូ Carousel (Post PE)', () => setPeStudioOpen(true))}
        onConnectFb={handleRequestConnectFb}
        onOpenPricing={() => setActiveTab('pricing')}
      />

      <VideoDownloaderModal
        open={downloaderOpen}
        onClose={() => setDownloaderOpen(false)}
        fbConnection={fbConnection}
        onOpenPostPEWithUrl={() => requirePaidAccess('វីដេអូ Carousel (Post PE)', () => setPeStudioOpen(true))}
        onNotify={notify}
      />

      {/* Toast Stack */}
      <div className="fixed right-4 bottom-24 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto lg:right-5 lg:bottom-5">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-fade-up flex items-center gap-2.5 rounded-xl border border-slate-900/15 bg-white/95 px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-xl backdrop-blur-xl dark:border-slate-400/20 dark:bg-[#111829]/95 dark:text-slate-100"
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
