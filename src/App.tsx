import {Subscription} from './components/Subscription';
import {active} from './lib/subscription';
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
  ShieldCheck,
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
  blue: 'bg-blue-50 text-[#1877F2] border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-400/25',
  cyan: 'bg-cyan-50 text-cyan-600 border-cyan-200/80 dark:bg-cyan-500/15 dark:text-cyan-400 dark:border-cyan-400/25',
  indigo: 'bg-blue-50 text-blue-600 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-400/25',
  rose: 'bg-rose-50 text-rose-500 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-400/25',
  violet: 'bg-blue-50 text-[#1877F2] border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-400/25',
  sky: 'bg-sky-50 text-sky-600 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-400 dark:border-sky-400/25',
  fuchsia: 'bg-fuchsia-50 text-fuchsia-600 border-fuchsia-200/80 dark:bg-fuchsia-500/15 dark:text-fuchsia-400 dark:border-fuchsia-400/25',
  amber: 'bg-amber-50 text-amber-600 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-400/25',
  emerald: 'bg-emerald-50 text-emerald-600 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-400/25',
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

import {useConfig} from './components/Console';
import {tr} from './lib/language';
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
  const [clockOffset,setClockOffset]=useState(0);
  const [user, setUser] = useState<AuthUser | null>(loadSession);
  const [fbConnection, setFbConnection] = useState<FacebookConnection | null>(() => {
    const s = loadSession();
    return s ? loadFbConnection(s.email) : null;
  });
  const [fbModalOpen, setFbModalOpen] = useState(false);
  const config = useConfig();
  useEffect(()=>{
    const change=(e:Event)=>{
      const updated=(e as CustomEvent<AuthUser>).detail;
      if(updated.id!==user?.id || updated.token!==user?.token) return;
      localStorage.setItem(SESSION_KEY,JSON.stringify(updated));
      setUser(updated);
    };
    window.addEventListener('studio-avatar',change);
    return ()=>window.removeEventListener('studio-avatar',change);
  },[user]);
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
  const [homeWorkspaceTab, setHomeWorkspaceTab] = useState<'fb-tools' | 'socials'>('fb-tools');
  const [isDark, setIsDark] = useState<boolean>(() => localStorage.getItem('pulsepost-theme') === 'dark');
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
    let alive=true;
    let pending=false;
    const refresh=async()=>{
      if(pending || document.hidden) return;
      pending=true;
      try {
        const r=await fetch('/api/auth/me',{cache:'no-store',headers:{Authorization:'Bearer '+user.token}});
        if (!alive) return;
        if (r.status===401) {
          setUser(null);
          localStorage.removeItem(SESSION_KEY);
          setFbConnection(null);
          return;
        }
        if(!r.ok)return;
        const data=await r.json();
        if(!alive || !data.ok || !data.user)return;
        if(Number.isFinite(data.serverNow))setClockOffset(data.serverNow-Date.now());
        setUser(old=>{
          if(!old || old.token!==user.token || JSON.stringify(old)===JSON.stringify(data.user))return old;
          return data.user;
        });
        localStorage.setItem(SESSION_KEY,JSON.stringify(data.user));
      } catch { /* Local expiration still runs when offline. */ }
      finally { pending=false; }
    };
    void refresh();
    const timer=setInterval(refresh,60000);
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{
      alive=false;
      clearInterval(timer);
      window.removeEventListener('focus',refresh);
      document.removeEventListener('visibilitychange',refresh);
    };
  },[user?.token,user?.paidUntil]);

  useEffect(()=>{
    if(!user?.token)return;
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
                action: tr("ភ្ជាប់គណនី Facebook", "Connect Facebook"),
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

  useEffect(()=>{
    if (!user?.paid || user.role==='admin')return;
    const end=Date.parse(user.paidUntil||'');
    let timer:ReturnType<typeof setTimeout>;
    const expire=()=>{
      clearTimeout(timer);
      const left=end-Date.now()-clockOffset;
      if(left>0){
        timer=setTimeout(expire,Math.min(left,60000));
        return;
      }
      const locked:AuthUser={...user,paid:false,planTier:'free'};
      setUser(locked);
      localStorage.setItem(SESSION_KEY,JSON.stringify(locked));
    };
    expire();
    document.addEventListener('visibilitychange',expire);
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',expire)};
  },[user,clockOffset]);

  const isPaidAccess=active(user,Date.now()+clockOffset);
  useEffect(()=>{
    if(isPaidAccess)return;
    setPeStudioOpen(false);
    setDownloaderOpen(false);
    setModal(prev=>['composer','auto-reply','delete-posts'].includes(prev.kind)?{kind:'none'}:prev);
  },[isPaidAccess]);
  const isLocked = !isPaidAccess;

  const requirePaidAccess = (
    featureName: string,
    action: () => void,
    requiredTier?: 'standard' | 'advance' | 'professional'
  ) => {
    const tier = requiredTier || getRequiredTierForTool(featureName);
    if (active(user,Date.now()+clockOffset) && canUserAccessTier(user, tier)) {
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
    setClockOffset(0);
    setFbConnection(null);
    void fetch('/api/media/logout',{method:'POST'}).catch(()=>{});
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

  if (config?.maintenance && user?.role!=='admin') return (
    <main className="grid min-h-screen place-items-center bg-[#01062f] p-6 text-center text-white">
      <div className="max-w-lg space-y-5">
        <img className="mx-auto size-20" src="/tubeflow-post.svg" alt="TubeFlow Post" />
        <h1 className="text-2xl font-bold">{tr('កំពុងថែទាំប្រព័ន្ធ','Maintenance in progress')}</h1>
        <p>{config.message}</p>
        <button className="tf-primary rounded-xl p-3" onClick={()=>setAuthModalOpen(true)}>Admin login</button>
      </div>
      {authModalOpen && <AuthScreen onClose={()=>setAuthModalOpen(false)} onAuthSuccess={handleAuthSuccess}/>}
    </main>
  );

  return (
    <div className="relative min-h-screen bg-[#f3f6ff] text-slate-900 transition-colors duration-300 dark:bg-[#040922] dark:text-slate-100">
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
        onOpenPostPE={() => requirePaidAccess(tr("វីដេអូ Carousel (Post PE)", "Video carousel (Post PE)"), () => setPeStudioOpen(true))}
        onQuickCreate={() => openComposer(tr("អត្ថបទ & លីង", "Text & links"), 'Facebook Pages')}
        onOpenHistory={() => {
          if (!user) {
            setAuthModalOpen(true);
            return;
          }
          setHistoryOpen(true);
        }}
        onOpenDownloader={() => requirePaidAccess('Video downloader',()=>setDownloaderOpen(true))}
        onOpenGuide={() => setGuideOpen(true)}
        onOpenModal={next=>next.kind==='auto-reply'||next.kind==='delete-posts'
          ? requirePaidAccess(next.kind,()=>setModal(next)) : setModal(next)}
        onOpenConnectFb={handleRequestConnectFb}
        onOpenLogin={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
      >
        <main className="tf-workspace mx-auto max-w-[1260px] px-3.5 py-4 sm:px-7 sm:py-7">
          {config?.message && <aside role="status" className="mb-4 whitespace-pre-wrap rounded-2xl border border-blue-400/30 bg-blue-500/10 p-4 text-sm font-semibold">{config.message}</aside>}
          {user && <Subscription user={user} offset={clockOffset} renew={()=>{
            setPaywallFeature('');
            setPaywallInitialPlan(null);
            setPaywallOpen(true);
          }}/>}
          {activeTab === 'dashboard' && (
            <div className="animate-fade-up space-y-5 sm:space-y-8">
              {/* ================= MOBILE-ONLY HOME (phone UI) ================= */}
              <section className="space-y-4 lg:hidden">
                {/* Clean Modern SaaS Mobile Hero Card (Facebook/Canva Blue) */}
                <div className="studio-hero relative overflow-hidden rounded-3xl p-5 text-white">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-14 -right-14 h-40 w-40 rounded-full bg-white/15 blur-2xl"
                  />
                  <div className="relative z-10 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-white">
                          {user ? `សួស្ដី ${user.name.split(' ')[0]} 👋` : tr("សួស្ដី! TubeFlow Post", "Welcome to TubeFlow Post")}
                        </p>
                        <p className="text-[11px] text-blue-50">
                          {tr("ផុសវីដេអូ Carousel (Post PE) & Auto Reply", "Video carousel and auto reply")}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                        Meta API
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                      <button
                        type="button"
                        onClick={() => requirePaidAccess(tr("វីដេអូ Carousel (Post PE)", "Video carousel (Post PE)"), () => setPeStudioOpen(true))}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3 text-xs font-extrabold text-[#1877F2] shadow-lg transition active:scale-[0.98]"
                      >
                        {isLocked ? <Lock className="h-4 w-4" /> : <Layers className="h-4 w-4" />}
                        <span>{tr("បង្កើតផុស Post PE ថ្មី", "Create Post PE")}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>

                      {fbConnection ? (
                        <button
                          type="button"
                          onClick={handleRequestConnectFb}
                          className="flex w-full items-center justify-between rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-left backdrop-blur-md transition active:scale-[0.99]"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            {fbConnection.profilePicture ? (
                              <img
                                src={fbConnection.profilePicture}
                                alt={fbConnection.profileName}
                                className="h-8 w-8 shrink-0 rounded-xl object-cover ring-2 ring-white/30"
                              />
                            ) : (
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1877F2] text-white">
                                <Facebook className="h-4 w-4" />
                              </span>
                            )}
                            <span className="min-w-0">
                              <span className="block truncate text-xs font-extrabold text-white">
                                {fbConnection.profileName}
                              </span>
                              <span className="block text-[10.5px] font-semibold text-emerald-300">
                                បានភ្ជាប់ {selectedFbPageCount} ផេក រួចរាល់
                              </span>
                            </span>
                          </span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-white/70" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={user ? handleRequestConnectFb : () => setAuthModalOpen(true)}
                          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 py-2.5 text-xs font-bold text-white backdrop-blur-md transition active:scale-[0.98]"
                        >
                          <Facebook className="h-4 w-4" />
                          <span>{user ? tr("ភ្ជាប់គណនី Facebook", "Connect Facebook") : tr("ចូលគណនី / បង្កើតគណនីថ្មី", "Sign in / Register")}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Clean 4-Icon App Dock (1-Click Access to Core Features) */}
                <div className="grid grid-cols-4 gap-2.5">
                  {[
                    {
                      label: 'Post PE',
                      icon: Layers,
                      primary: true,
                      tint: 'bg-[#1877F2] text-white shadow-md shadow-blue-600/25',
                      action: () => requirePaidAccess(tr("វីដេអូ Carousel (Post PE)", "Video carousel (Post PE)"), () => setPeStudioOpen(true)),
                    },
                    {
                      label: 'Auto Reply',
                      icon: MessageCircleReply,
                      primary: false,
                      tint: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/20',
                      action: () => requirePaidAccess('ឆ្លើយតបស្វ័យប្រវត្តិ', () => setModal({ kind: 'auto-reply' })),
                    },
                    {
                      label: tr("ទាញវីដេអូ", "Download"),
                      icon: Download,
                      primary: false,
                      tint: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/20',
                      action: () => requirePaidAccess('Video downloader',()=>setDownloaderOpen(true)),
                    },
                    {
                      label: tr("ប្រវត្តិផុស", "History"),
                      icon: History,
                      primary: false,
                      tint: 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-500/20',
                      action: () => {
                        if (!user) {
                          setAuthModalOpen(true);
                          return;
                        }
                        setHistoryOpen(true);
                      },
                    },
                  ].map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={q.action}
                      className={`card-3d flex flex-col items-center gap-2 rounded-2xl border py-3 text-xs font-bold active:scale-95 ${
                        q.primary
                          ? 'border-blue-500/35 bg-blue-500/[0.08] dark:border-blue-400/30 dark:bg-[#1877F2]/20'
                          : 'border-slate-200/80 bg-white hover:border-blue-500/35 dark:border-slate-700/60 dark:bg-[#0c1633]'
                      }`}
                    >
                      <span className={`icon-3d flex h-11 w-11 items-center justify-center rounded-2xl ${q.tint}`}>
                        <q.icon className="h-5 w-5" />
                      </span>
                      <span className="truncate text-slate-800 dark:text-slate-100">{q.label}</span>
                    </button>
                  ))}
                </div>

                {/* Compact 2-Column Live Status Pills */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleRequestConnectFb}
                    className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 text-left shadow-sm active:scale-95 dark:border-slate-700/60 dark:bg-[#0c1633]"
                  >
                    <div>
                      <div className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">{tr('ផេក Facebook','Facebook Pages')}</div>
                      <div className="font-display text-base font-extrabold text-[#1877F2] tabular-nums">
                        {selectedFbPageCount} {tr("ផេក", "Pages")}
                      </div>
                    </div>
                    <Facebook className="h-5 w-5 text-[#1877F2]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => requirePaidAccess('ឆ្លើយតបស្វ័យប្រវត្តិ', () => setModal({ kind: 'auto-reply' }))}
                    className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 text-left shadow-sm active:scale-95 dark:border-slate-700/60 dark:bg-[#0c1633]"
                  >
                    <div>
                      <div className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">Auto Reply</div>
                      <div className="font-display text-base font-extrabold text-emerald-500 tabular-nums">
                        {activeRuleCount} {tr("កំពុងបើក", "active")}
                      </div>
                    </div>
                    <MessageCircleReply className="h-5 w-5 text-emerald-500" />
                  </button>
                </div>
              </section>

              {/* ROW 1: COMPACT SAAS HERO + 3-COL KPI STRIP (desktop) */}
              <section className="hidden space-y-4 lg:block">
                <div className="studio-hero relative overflow-hidden rounded-3xl px-8 py-8 text-white">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-white/15 blur-3xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-blue-400/15 blur-3xl"
                  />
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
                    <div className="min-w-0 max-w-xl">
                      <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
                        <span>TubeFlow Post • Meta Official API</span>
                      </div>
                      <h1 className="font-display text-2xl xl:text-3xl leading-snug font-extrabold tracking-tight">
                        {tr("ផុសវីដេអូ Carousel (Post PE) ចូលផេក Facebook ក្នុងតែ ១ ចុច", "Publish video carousels to Facebook")}
                      </h1>
                      <p className="mt-3 text-sm leading-relaxed text-blue-50">
                        {tr("បិទភ្ជាប់លីងវីដេអូ ឬ Upload MP4 — ទាញវីដេអូ HD + Caption អូតូ • Card 1 វីដេអូ & Card 2 រូបភាព + ប៊ូតុង Follow", "Paste a video link or upload an MP4. Add a cover image, a caption and a Follow button.")}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => requirePaidAccess(tr("វីដេអូ Carousel (Post PE)", "Video carousel (Post PE)"), () => setPeStudioOpen(true))}
                          className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-extrabold text-[#1877F2] shadow-md transition hover:-translate-y-0.5 hover:bg-blue-50"
                        >
                          {isLocked ? <Lock className="h-4 w-4" /> : <Layers className="h-4 w-4" />}
                          <span>{tr("បើកផ្ទាំងផុស Post PE", "Open Post PE")}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={handleRequestConnectFb}
                          className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/15 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/25"
                        >
                          {fbConnection?.profilePicture ? (
                            <img
                              src={fbConnection.profilePicture}
                              alt={fbConnection.profileName}
                              className="h-4 w-4 rounded-full object-cover ring-1 ring-white/50"
                            />
                          ) : (
                            <Facebook className="h-4 w-4 text-white" />
                          )}
                          <span>
                            {fbConnection
                              ? `${fbConnection.profileName} (${selectedFbPageCount} ផេក)`
                              : tr("ភ្ជាប់គណនី Facebook", "Connect Facebook")}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Right: Sleek 3-Step Workflow Glass Card */}
                    <div className="hidden min-w-[270px] rounded-2xl border border-white/25 bg-[#01062f]/45 p-4 backdrop-blur-md xl:block">
                      <div className="mb-2.5 flex items-center justify-between text-[11px] font-bold text-blue-50">
                        <span>{tr("របៀបប្រើលឿនបំផុត", "Quick start")}</span>
                        <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] text-emerald-200">
                          {tr("3 ជំហាន", "3 steps")}
                        </span>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-extrabold text-[#1877F2]">
                            1
                          </span>
                          <span className="font-semibold text-white">{tr("Paste លីង ឬ Upload MP4", "Paste a link or upload an MP4")}</span>
                        </div>
                        <div className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-extrabold text-[#1877F2]">
                            2
                          </span>
                          <span className="font-semibold text-white">{tr("ទាញរូបភាព Card 2 & Caption អូតូ", "Generate a cover and caption")}</span>
                        </div>
                        <div className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-extrabold text-[#1877F2]">
                            3
                          </span>
                          <span className="font-semibold text-white">{tr("ជ្រើសផេក & ចុចផុសឥឡូវ", "Select Pages and publish")}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4 Direct 1-Click Core Feature Cards */}
                <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                  {[
                    {
                      title: 'Post PE Carousel',
                      sub: `${selectedFbPageCount} ផេកភ្ជាប់`,
                      icon: Layers,
                      iconCls: 'bg-[#1877F2]/12 text-[#0046cf] dark:text-blue-300',
                      onClick: () => requirePaidAccess(tr("វីដេអូ Carousel (Post PE)", "Video carousel (Post PE)"), () => setPeStudioOpen(true)),
                    },
                    {
                      title: 'Auto Reply & Love ❤️',
                      sub: `${activeRuleCount} ច្បាប់កំពុងបើក`,
                      icon: MessageCircleReply,
                      iconCls: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300',
                      onClick: () => requirePaidAccess('ឆ្លើយតបស្វ័យប្រវត្តិ', () => setModal({ kind: 'auto-reply' })),
                    },
                    {
                      title: tr("ដោនឡូតវីដេអូ HD", "Download HD video"),
                      sub: 'FB • TikTok • IG',
                      icon: Download,
                      iconCls: 'bg-sky-500/12 text-sky-600 dark:text-sky-300',
                      onClick: () => requirePaidAccess('Video downloader',()=>setDownloaderOpen(true)),
                    },
                    {
                      title: tr("ប្រវត្តិផុស & ស្ថិតិ", "History and insights"),
                      sub: tr("មើលផុសលើ Facebook", "View posts on Facebook"),
                      icon: History,
                      iconCls: 'bg-blue-500/12 text-blue-600 dark:text-blue-300',
                      onClick: () => {
                        if (!user) {
                          setAuthModalOpen(true);
                          return;
                        }
                        setHistoryOpen(true);
                      },
                    },
                  ].map((card) => (
                    <button
                      key={card.title}
                      type="button"
                      onClick={card.onClick}
                      className="card-3d group flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 text-left hover:border-[#1877F2]/45 dark:border-slate-700/60 dark:bg-[#0c1633] dark:hover:border-blue-500/50"
                    >
                      <span className={`icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-105 ${card.iconCls}`}>
                        <card.icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                          {card.title}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {card.sub}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#1877F2]" />
                    </button>
                  ))}
                </div>
              </section>

              {/* WORKSPACE TAB SWITCHER (1 Clean Grid at a Time — Zero Clutter) */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-slate-200/80 bg-white p-1 shadow-sm dark:border-white/10 dark:bg-[#0d121f]">
                  <button
                    type="button"
                    onClick={() => setHomeWorkspaceTab('fb-tools')}
                    className={`rounded-lg px-4 py-2 text-xs font-extrabold transition ${
                      homeWorkspaceTab === 'fb-tools'
                        ? 'bg-[#1877F2] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {tr("ឧបករណ៍ផុសផេក Facebook (10)", "Facebook tools (10)")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHomeWorkspaceTab('socials')}
                    className={`rounded-lg px-4 py-2 text-xs font-extrabold transition ${
                      homeWorkspaceTab === 'socials'
                        ? 'bg-[#1877F2] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {tr("បណ្ដាញសង្គម & ឧបករណ៍ជំនួយ", "Social and utilities")}
                  </button>
                </div>

                {homeWorkspaceTab === 'fb-tools' && (
                  <div className="no-scrollbar flex w-full flex-nowrap gap-1.5 overflow-x-auto rounded-xl border border-slate-200/80 bg-white p-1 shadow-sm sm:inline-flex sm:w-auto dark:border-white/10 dark:bg-[#0d121f]">
                    {(
                      [
                        { id: 'all', label: tr("ទាំងអស់ (10)", "All (10)") },
                        { id: 'video', label: tr("វីដេអូ & Reels", "Video & Reels") },
                        { id: 'photo', label: tr("រូបភាព & អត្ថបទ", "Photos & text") },
                        { id: 'live', label: 'Live & Stories' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setToolFilter(cat.id)}
                        className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition ${
                          toolFilter === cat.id
                            ? 'bg-[#1877F2] text-white shadow-sm'
                            : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* TAB 1: FACEBOOK PAGE PUBLISHING TOOLS */}
              {homeWorkspaceTab === 'fb-tools' && (
              <section>

                {/* Mobile 2-Column Grid View -> Desktop Horizontal Bento Cards */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
                  {filteredPageTools.map((tool) => {
                    const isPE = tool.id === 'video-carousel';
                    const requiredTier = getRequiredTierForTool(tool.id);
                    const toolLocked = !canUserAccessTier(user, requiredTier);
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => openComposer(tool.name, 'Facebook Pages')}
                        className={`card-3d group flex flex-col items-start gap-2.5 rounded-2xl border p-4 text-left ${
                          isPE
                            ? 'border-[#1877F2]/50 bg-gradient-to-br from-blue-50/90 via-white to-white ring-1 ring-[#1877F2]/10 hover:border-[#1877F2] dark:border-blue-500/40 dark:from-[#1877F2]/20 dark:via-[#111c33] dark:to-[#111827] dark:ring-blue-400/15'
                            : 'border-slate-200/80 bg-white hover:border-[#1877F2]/45 dark:border-slate-700/60 dark:bg-[#0c1633] dark:hover:border-blue-500/40 dark:hover:bg-[#162033]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <div
                            className={`icon-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform group-hover:scale-105 ${ACCENT_ICON_STYLES[tool.accent]}`}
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
              )}

              {/* TAB 2: CROSS-PLATFORM SOCIALS + UTILITIES */}
              {homeWorkspaceTab === 'socials' && (
              <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                {/* Left: Other Socials 2x2 */}
                <div className="rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-7 dark:border-white/[0.07] dark:bg-[#0d121f]">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-extrabold tracking-tight sm:text-lg">
                        បណ្ដាញសង្គមផ្សេងៗ
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        ចែកចាយវីដេអូ Shorts, Reels និងរូបភាពទៅកាន់បណ្ដាញផ្សេងទៀត
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
                      ៤ បណ្ដាញ
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {SOCIAL_PLATFORMS.map((platform) => (
                      <div
                        key={platform.id}
                        className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4 transition hover:border-blue-500/35 dark:border-white/[0.06] dark:bg-white/[0.025]"
                      >
                        <div className="mb-3 flex items-center gap-3">
                          {renderBrandLogo(platform.id)}
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold">{platform.name}</h3>
                            <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {platform.subtitle}
                            </span>
                          </div>
                          <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {platform.actions.map((act) => (
                            <button
                              key={act.toolName}
                              type="button"
                              onClick={() => openComposer(act.toolName, platform.name)}
                              className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold transition hover:border-blue-500/40 hover:text-blue-600 dark:border-white/[0.07] dark:bg-[#0a0f1a] dark:hover:text-blue-400"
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

                {/* Right: Clean Divided Automation & Utilities List (Desktop only — Mobile already has top grid) */}
                <div className="hidden flex-col rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 lg:flex xl:col-span-5 dark:border-white/[0.07] dark:bg-[#0d121f]">
                  <div className="mb-3">
                    <h2 className="font-display text-base font-extrabold tracking-tight sm:text-lg">
                      ស្វ័យប្រវត្តិកម្ម និងឧបករណ៍ជំនួយ
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      គ្រប់គ្រងផុស, Auto Reply Comment និងទាញវីដេអូ HD
                    </p>
                  </div>

                  <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                    {[
                      {
                        title: 'លុបផុសចាស់ៗ',
                        desc: 'សម្អាតផុសចាស់ៗចេញពីផេកបានលឿន',
                        badge: 'រហ័ស',
                        badgeCls: 'bg-rose-500/12 text-rose-500',
                        iconBg: 'bg-rose-500/12 text-rose-500',
                        Icon: Trash2,
                        onClick: () => requirePaidAccess('លុបផុសចាស់ៗ', () => setModal({ kind: 'delete-posts' })),
                      },
                      {
                        title: 'ឆ្លើយតប Comment ស្វ័យប្រវត្តិ',
                        desc: 'Auto Reply + Auto Love ❤️ + Inbox',
                        badge: `${activeRuleCount} កំពុងបើក`,
                        badgeCls: 'bg-emerald-500/12 text-emerald-500',
                        iconBg: 'bg-emerald-500/12 text-emerald-500',
                        Icon: MessageCircleReply,
                        onClick: () => requirePaidAccess('ឆ្លើយតប Comment ស្វ័យប្រវត្តិ', () => setModal({ kind: 'auto-reply' })),
                      },
                      {
                        title: 'ប្រវត្តិផុស (Post History)',
                        desc: 'មើលផុសទាំងអស់ដែលបានផុស ឬកំណត់ម៉ោង',
                        badge: 'Facebook',
                        badgeCls: 'bg-blue-500/12 text-blue-500',
                        iconBg: 'bg-blue-500/12 text-blue-500',
                        Icon: History,
                        onClick: () => {
                          if (!user) {
                            setAuthModalOpen(true);
                            return;
                          }
                          setHistoryOpen(true);
                        },
                      },
                      {
                        title: 'ណែនាំរបៀបប្រើ (User Guide)',
                        desc: 'របៀបភ្ជាប់ផេក ផុស Post PE & Auto Reply',
                        badge: '៥ ជំហាន',
                        badgeCls: 'bg-blue-500/12 text-blue-500',
                        iconBg: 'bg-blue-500/12 text-blue-500',
                        Icon: BookOpen,
                        onClick: () => setGuideOpen(true),
                      },
                      {
                        title: 'ដោនឡូតវីដេអូ (FB / TikTok / IG)',
                        desc: 'ទាញវីដេអូ HD គ្មាន Logo + Copy Caption',
                        badge: 'HD MP4',
                        badgeCls: 'bg-[#2563eb] text-white',
                        iconBg: 'bg-[#2563eb] text-white',
                        Icon: Download,
                        onClick: () => requirePaidAccess('Video downloader',()=>setDownloaderOpen(true)),
                      },
                    ].map((row) => (
                      <button
                        key={row.title}
                        type="button"
                        onClick={row.onClick}
                        className="group flex w-full items-center gap-3 py-3 text-left transition hover:opacity-90 first:pt-1 last:pb-1"
                      >
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${row.iconBg}`}>
                          <row.Icon className="h-4.5 w-4.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13px] font-bold text-slate-900 dark:text-white">
                              {row.title}
                            </span>
                            <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold ${row.badgeCls}`}>
                              {row.badge}
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {row.desc}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-500" />
                      </button>
                    ))}
                  </div>
                </div>
              </section>
              )}

              {/* SaaS Trust & Core Capabilities Strip */}
              <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                {[
                  {
                    icon: ShieldCheck,
                    iconCls: 'bg-[#1877F2]/10 text-[#0046cf] dark:text-blue-300',
                    title: 'សុវត្ថិភាព Meta Official API',
                    desc: 'ភ្ជាប់ផេកផ្ទាល់តាមប្រព័ន្ធផ្លូវការរបស់ Meta និងមានប្រព័ន្ធការពារលីង Private មិនឱ្យ Copy។',
                  },
                  {
                    icon: Zap,
                    iconCls: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
                    title: 'ទាញវីដេអូ HD & Card 2 អូតូ',
                    desc: 'គាំទ្រ Facebook, TikTok, Instagram, YouTube — ទាញវីដេអូ និងរូបភាព Card 2 ដោយស្វ័យប្រវត្តិ។',
                  },
                  {
                    icon: MessageCircleReply,
                    iconCls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                    title: 'Auto Reply ❤️ & Post Insights',
                    desc: 'ឆ្លើយតប Comment ហៅឈ្មោះ + ទម្លាក់ ❤️ Love ស្វ័យប្រវត្តិ និងតាមដាន Views/Likes ផ្ទាល់។',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="card-3d flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-700/60 dark:bg-[#0c1633]"
                  >
                    <span className={`icon-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.iconCls}`}>
                      <item.icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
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
                src="/tubeflow-post.svg"
                alt="TubeFlow Post"
                className="h-6 w-6 rounded-md ring-1 ring-slate-900/10"
              />
              <span>
                <strong className="text-slate-700 dark:text-slate-200">TubeFlow Post</strong> • © 2026 All rights reserved.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900/10 bg-white px-2 py-1 text-[10.5px] font-bold text-slate-700 shadow-sm dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200">
                  <img src="/bakong-icon.png" alt="Bakong KHQR" className="h-4 w-4 rounded object-cover" />
                  <span>BAKONG KHQR</span>
                </span>
              </div>
              <button type="button" onClick={() => setGuideOpen(true)} className="transition hover:text-[#1877F2]">
                របៀបប្រើ
              </button>
              <button type="button" onClick={() => setActiveTab('pricing')} className="transition hover:text-[#1877F2]">
                {tr("តម្លៃកញ្ចប់", "Pricing")}
              </button>
              <button type="button" onClick={() => setActiveTab('contact')} className="transition hover:text-[#1877F2]">
                {tr("ទំនាក់ទំនង", "Contact")}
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
                className="transition hover:text-[#1877F2]"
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
                className="transition hover:text-[#1877F2]"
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
        modal={!isPaidAccess && ['composer','delete-posts'].includes(modal.kind)?{kind:'none'}:modal}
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
        onOpenModal={next=>next.kind==='auto-reply'||next.kind==='delete-posts'
          ? requirePaidAccess(next.kind,()=>setModal(next)) : setModal(next)}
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

      <VideoCarouselPEStudio key={user?.id} owner={user?.id || ""}
        open={peStudioOpen && isPaidAccess}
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
        open={isPaidAccess && modal.kind === 'auto-reply'}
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
        fbConnection={fbConnection}
      />

      <UserGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onStartPostPE={() => requirePaidAccess(tr("វីដេអូ Carousel (Post PE)", "Video carousel (Post PE)"), () => setPeStudioOpen(true))}
        onConnectFb={handleRequestConnectFb}
        onOpenPricing={() => setActiveTab('pricing')}
      />

      <VideoDownloaderModal
        open={downloaderOpen && isPaidAccess} token={user?.token}
        onClose={() => setDownloaderOpen(false)}
        fbConnection={fbConnection}
        onOpenPostPEWithUrl={() => requirePaidAccess(tr("វីដេអូ Carousel (Post PE)", "Video carousel (Post PE)"), () => setPeStudioOpen(true))}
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
