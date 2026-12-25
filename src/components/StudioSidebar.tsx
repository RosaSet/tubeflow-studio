import {tr} from '../lib/language';
import {AvatarEditor} from './Console';
import {switchLanguage,english} from '../lib/language';
import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  CreditCard,
  Download,
  Facebook,
  History,
  LayoutDashboard,
  Layers,
  Lock,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Tag,
  User,
  X,
} from 'lucide-react';
import type { AuthUser, FacebookConnection, ModalState, TabId } from '../types';

interface StudioShellProps {
  user: AuthUser | null;
  isLocked: boolean;
  fbConnection: FacebookConnection | null;
  selectedFbPageCount: number;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenCmd: () => void;
  onOpenPostPE: () => void;
  onQuickCreate: () => void;
  onOpenHistory?: () => void;
  onOpenDownloader?: () => void;
  onOpenGuide?: () => void;
  onOpenModal: (modal: ModalState) => void;
  onOpenConnectFb: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const TAB_TITLES: Record<TabId, { title: string; subtitle: string }> = {
  dashboard: {
    title: tr("ផ្ទាំងគ្រប់គ្រង TubeFlow", "TubeFlow dashboard"),
    subtitle: tr("ផុសវីដេអូ Carousel (Post PE), កំណត់ម៉ោងផុស និងគ្រប់គ្រងផេក Facebook គ្រប់មុខងារ", "Publish carousels, schedule posts and manage Facebook Pages"),
  },
  pricing: {
    title: tr("កញ្ចប់សេវាកម្ម និងតម្លៃ", "Plans and pricing"),
    subtitle: tr("តម្លៃសមរម្យសម្រាប់អ្នកបង្កើតមាតិកា និងក្រុមហ៊ុនផ្សព្វផ្សាយ", "Plans for creators and agencies"),
  },
  contact: {
    title: tr("ទំនាក់ទំនងជំនួយបច្ចេកទេស", "Support"),
    subtitle: tr("ទាក់ទងក្រុមការងារ TubeFlow តាម Telegram ឬ Email ដោយផ្ទាល់", "Contact TubeFlow via Telegram or email"),
  },
  admin: {
    title: tr("ផ្ទាំងគ្រប់គ្រង Admin", "Admin dashboard"),
    subtitle: tr("តាមដានគណនីអ្នកប្រើប្រាស់ វិក្កយបត្រ KHQR និងបើក/បិទសិទ្ធិប្រើប្រាស់", "Manage accounts, payments and access"),
  },
};

export const StudioShell: React.FC<StudioShellProps> = ({
  user,
  isLocked,
  fbConnection,
  selectedFbPageCount,
  activeTab,
  onSelectTab,
  isDark,
  onToggleTheme,
  onOpenCmd,
  onOpenPostPE,
  onQuickCreate,
  onOpenHistory,
  onOpenDownloader,
  onOpenGuide,
  onOpenModal,
  onOpenConnectFb,
  onOpenLogin,
  onLogout,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountWrapRef.current && !accountWrapRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNav = (tab: TabId) => {
    onSelectTab(tab);
    setSidebarOpen(false);
    setAccountOpen(false);
  };

  const navItems: {
    section: string;
    items: {
      id: TabId;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: string;
      badgeTone?: 'default' | 'green';
    }[];
  }[] = [
    {
      section: tr("ម៉ឺនុយមេ", "Main menu"),
      items: [
        { id: 'dashboard', label: tr("ទំព័រដើម", "Home"), icon: LayoutDashboard },
        ...(user?.role === 'admin'
          ? [{ id: 'admin' as TabId, label: tr("ផ្ទាំង Admin", "Admin"), icon: ShieldCheck, badge: 'ADMIN', badgeTone: 'green' as const }]
          : []),
      ],
    },
    {
      section: tr("ព័ត៌មានបន្ថែម", "More"),
      items: [
        { id: 'pricing', label: tr("តម្លៃកញ្ចប់", "Pricing"), icon: Tag },
        { id: 'contact', label: tr("ទំនាក់ទំនង", "Contact"), icon: MessageSquare },
      ],
    },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Clean Native TubeFlow Brand Lockup */}
        <div className="mb-5 flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="group flex flex-1 items-center gap-2.5 rounded-xl py-1 text-left transition"
            title="TubeFlow Post Home"
          >
            <img
              src="/tubeflow-post.svg"
              alt="TubeFlow Post"
              className="h-10 w-10 shrink-0 rounded-xl shadow-sm ring-1 ring-slate-900/10 transition group-hover:scale-105 dark:ring-white/15"
            />
            <div className="min-w-0">
              <div className="font-display flex items-center gap-1.5 text-base font-extrabold tracking-tight">
                <span className="text-slate-900 dark:text-white">TubeFlow</span>
                <span className="text-[#ed0026] dark:text-rose-500">Post</span>
              </div>
              <div className="truncate text-[10.5px] font-medium text-slate-400">
                Facebook Auto Studio
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-500/10 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Signature Post PE Quick Launch CTA */}
        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            onOpenPostPE();
          }}
          className="btn-3d mb-6 flex w-full items-center justify-center gap-2 rounded-2xl tf-create px-4 py-3 text-xs font-extrabold text-white hover:brightness-110"
        >
          <Layers className="h-4 w-4" />
          <span>{tr("បង្កើតផុស Post PE ថ្មី", "Create Post PE")}</span>
          {isLocked && <Lock className="h-3.5 w-3.5 opacity-90" />}
        </button>

        <button type="button" className="mb-4 w-full rounded-xl border border-blue-400/25 py-2 text-xs font-bold" onClick={switchLanguage}>{english?'ភាសាខ្មែរ':'English'} ⇄</button>
        {/* Grouped Navigation */}
        <nav className="space-y-5">
          {navItems.map((group) => (
            <div key={group.section}>
              <div className="mb-2 px-2.5 text-[10.5px] font-bold tracking-widest text-slate-400 uppercase">
                {group.section}
              </div>
              <div className="space-y-1">
                {group.items.map(({ id, label, icon: Icon, badge, badgeTone }) => {
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => handleNav(id)}
                      className={`relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-bold transition ${
                        isActive
                          ? 'text-white'
                          : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-white' : 'text-slate-400'
                        }`}
                      />
                      <span className="flex-1">{label}</span>
                      {badge && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : badgeTone === 'green'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-slate-900/10 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
                {group.section === tr("ម៉ឺនុយមេ", "Main menu") && onOpenHistory && (
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      onOpenHistory();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-semibold text-slate-600 transition hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                  >
                    <History className="h-4 w-4 shrink-0 text-blue-500" />
                    <span className="flex-1">{tr("ប្រវត្តិផុស", "History")}</span>
                  </button>
                )}
                {group.section === tr("ម៉ឺនុយមេ", "Main menu") && onOpenDownloader && (
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      onOpenDownloader();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-semibold text-slate-600 transition hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                  >
                    <Download className="h-4 w-4 shrink-0 text-blue-500" />
                    <span className="flex-1">{tr("ដោនឡូតវីដេអូ", "Download video")}</span>
                  </button>
                )}
                {group.section === tr("ព័ត៌មានបន្ថែម", "More") && onOpenGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      onOpenGuide();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-semibold text-slate-600 transition hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                  >
                    <BookOpen className="h-4 w-4 shrink-0 text-blue-500" />
                    <span className="flex-1">{tr("ណែនាំរបៀបប្រើ", "User guide")}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Connected Facebook Widget */}
      <div className="mt-6 rounded-2xl border border-slate-900/10 bg-slate-50/90 p-3.5 dark:border-slate-400/15 dark:bg-white/[0.03]">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase">
            <Facebook className="h-3.5 w-3.5 text-[#1877F2]" />
            <span>Facebook</span>
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              fbConnection
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-slate-500/15 text-slate-500'
            }`}
          >
            {fbConnection ? `${selectedFbPageCount} ផេក` : tr("មិនទាន់ភ្ជាប់", "Not connected")}
          </span>
        </div>

        {fbConnection ? (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              {fbConnection.profilePicture ? (
                <img
                  src={fbConnection.profilePicture}
                  alt={fbConnection.profileName}
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-emerald-500/40"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full tf-primary text-xs font-bold text-white">
                  {fbConnection.profileName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {fbConnection.profileName}
                </div>
                <div className="text-[10.5px] text-emerald-600 dark:text-emerald-400">
                  {tr("បានភ្ជាប់ Facebook រួចរាល់", "Facebook connected")}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                onOpenConnectFb();
              }}
              className="w-full rounded-xl border border-slate-900/10 bg-white py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-500/40 hover:text-blue-600 dark:border-slate-400/15 dark:bg-white/[0.05] dark:text-slate-200"
            >
              {tr("ជ្រើសរើស / គ្រប់គ្រងផេក", "Manage Pages")}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              onOpenConnectFb();
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl tf-primary py-2 text-xs font-bold text-white shadow-md shadow-blue-600/25 transition hover:bg-[#166fe5]"
          >
            <Facebook className="h-3.5 w-3.5" />
            <span>{user ? tr("ភ្ជាប់គណនី Facebook", "Connect Facebook") : tr("ចូលគណនី និងភ្ជាប់ FB", "Sign in to connect")}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="studio-shell flex min-h-screen">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 border-r border-slate-900/[0.08] bg-white/85 backdrop-blur-2xl lg:block dark:border-white/[0.07] dark:bg-[#070f2b]/90">
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSidebarOpen(false);
          }}
        >
          <aside className="h-full w-[270px] border-r border-white/10 bg-white shadow-2xl dark:bg-[#070f2b]">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Top Command Header */}
        <header className="sticky top-0 z-40 border-b border-slate-900/[0.08] bg-white/80 px-4 py-3 backdrop-blur-2xl sm:px-7 dark:border-white/[0.07] dark:bg-[#040922]/82">
          <div className="mx-auto flex max-w-[1260px] items-center justify-between gap-3">
            {/* Left: Mobile Brand Mark + Desktop Page Title */}
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-slate-900/[0.04] text-slate-700 active:scale-95 lg:hidden dark:border-slate-400/15 dark:bg-white/[0.04] dark:text-slate-200"
              >
                <Menu className="h-4 w-4" />
              </button>

              {/* Compact Native-App Brand on Phone */}
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                className="flex items-center gap-2 lg:hidden"
              >
                <img
                  src="/tubeflow-post.svg"
                  alt="TubeFlow Post"
                  className="h-8 w-8 rounded-xl shadow-sm ring-1 ring-slate-900/10 dark:ring-white/15"
                />
                <span className="font-display hidden min-[460px]:inline whitespace-nowrap text-sm font-extrabold tracking-tight">
                  <span className="text-slate-950 dark:text-white">TubeFlow</span>{' '}<span className="text-[#ed0026] dark:text-rose-500">Post</span>
                </span>
              </button>

              {/* Desktop Page Title */}
              <div className="hidden min-w-0 border-l-4 border-[#ff0024] pl-3 lg:block">
                <h2 className="font-display truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                  {TAB_TITLES[activeTab].title}
                </h2>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {TAB_TITLES[activeTab].subtitle}
                </p>
              </div>
            </div>

            {/* Right: Search + Create + Theme + Login / Account */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenCmd}
                title="Search Tools (Ctrl+K)"
                className="hidden items-center gap-2 rounded-xl border border-slate-900/10 bg-slate-100/80 px-3 py-2 text-xs font-medium text-slate-500 transition hover:border-blue-500/40 hover:text-slate-900 sm:inline-flex dark:border-slate-400/15 dark:bg-white/[0.04] dark:text-slate-400 dark:hover:text-white"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{tr("ស្វែងរកមុខងារ...", "Search tools…")}</span>
                <kbd className="hidden rounded border border-slate-400/25 bg-slate-500/10 px-1.5 py-0.5 font-mono text-[10px] md:inline">
                  Ctrl K
                </kbd>
              </button>

              <button
                type="button"
                onClick={onQuickCreate}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl tf-primary whitespace-nowrap px-2.5 text-xs font-bold text-white shadow-sm shadow-blue-600/25 transition hover:bg-[#166fe5] sm:px-3.5"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">{tr("ផុសរហ័ស", "Quick post")}</span>
                {isLocked && <Lock className="h-3 w-3 opacity-80" />}
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle Theme"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-900/10 bg-slate-100/80 text-slate-600 transition hover:border-slate-400/40 hover:text-slate-950 dark:border-slate-400/15 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:text-white"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {!user ? (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex items-center gap-1.5 rounded-xl tf-primary whitespace-nowrap px-2 sm:px-4 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/25 transition hover:bg-[#1d4ed8]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{tr("ចូលគណនី", "Sign in")}</span>
                </button>
              ) : (
                <div className="relative" ref={accountWrapRef}>
                  <button
                    type="button"
                    onClick={() => setAccountOpen((p) => !p)}
                    aria-expanded={accountOpen}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-900/10 bg-slate-100/80 py-1 pr-2.5 pl-1.5 transition hover:border-blue-500/40 dark:border-white/10 dark:bg-white/[0.04]"
                  >
                    <span className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563eb] to-[#4f46e5] text-[11px] font-bold text-white">
                      {user.avatar?<img className="size-full rounded-lg object-cover" alt="" src={user.avatar}/>:user.initials}
                      <span className="absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full border border-white bg-emerald-500 dark:border-[#0a0f1d]" />
                    </span>
                    <span className="hidden text-xs font-bold text-slate-800 sm:inline dark:text-slate-100">
                      {user.name}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-slate-400 transition-transform ${accountOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {accountOpen && (
                    <div className="animate-fade-up absolute right-0 mt-2.5 w-64 rounded-2xl border border-slate-900/15 bg-white/95 p-2 shadow-2xl shadow-black/25 backdrop-blur-2xl dark:border-slate-400/20 dark:bg-[#111829]/95 dark:shadow-black/60">
                      <div className="flex items-center gap-3 p-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0a2a9c] to-[#dc0e28] text-sm font-bold text-white">
                          {user.avatar?<img className="size-full rounded-lg object-cover" alt="" src={user.avatar}/>:user.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {user.name}
                          </div>
                          <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {user.email}
                          </div>
                          <span className="mt-1 inline-block rounded-full bg-blue-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-blue-600 dark:text-blue-300">
                            {user.plan}
                          </span>
                        </div>
                      </div>

                      <AvatarEditor user={user}/>
                      <div className="my-1.5 h-px bg-slate-200 dark:bg-slate-700/60" />

                      {user.role === 'admin' && (
                        <AccountMenuItem
                          icon={ShieldCheck}
                          iconColor="text-emerald-500"
                          label={tr("ផ្ទាំងគ្រប់គ្រង Admin", "Admin dashboard")}
                          badge="ADMIN"
                          badgeTone="green"
                          onClick={() => handleNav('admin')}
                        />
                      )}
                      <AccountMenuItem
                        icon={User}
                        iconColor="text-cyan-400"
                        label={tr("គណនីរបស់ខ្ញុំ", "My account")}
                        onClick={() => {
                          setAccountOpen(false);
                          onOpenModal({ kind: 'account' });
                        }}
                      />
                      <AccountMenuItem
                        icon={CreditCard}
                        iconColor="text-blue-400"
                        label={tr("កញ្ចប់សេវាកម្ម", "Subscription")}
                        onClick={() => handleNav('pricing')}
                      />
                      <AccountMenuItem
                        icon={Facebook}
                        iconColor="text-[#1877F2]"
                        label={tr("គណនី Facebook", "Facebook account")}
                        badge={selectedFbPageCount > 0 ? `${selectedFbPageCount} ផេក` : 'ភ្ជាប់'}
                        badgeTone="blue"
                        onClick={() => {
                          setAccountOpen(false);
                          onOpenConnectFb();
                        }}
                      />
                      <AccountMenuItem
                        icon={Settings}
                        iconColor="text-sky-400"
                        label={tr("ការកំណត់", "Settings")}
                        onClick={() => {
                          setAccountOpen(false);
                          onOpenModal({ kind: 'configurations' });
                        }}
                      />

                      <div className="my-1.5 h-px bg-slate-200 dark:bg-slate-700/60" />

                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          onLogout();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13.5px] font-medium text-rose-500 transition hover:bg-rose-500/10"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{tr("ចាកចេញពីគណនី", "Sign out")}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Content (extra bottom padding on phones for the tab bar) */}
        <div className="flex-1 pb-24 lg:pb-0">{children}</div>
      </div>

      {/* ============ MOBILE-ONLY BOTTOM TAB BAR (App-like 4-Button 3D UI on phones) ============ */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 px-3 pt-1.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(15,23,42,0.1)] backdrop-blur-2xl lg:hidden dark:border-slate-700/60 dark:bg-[#0d1424]/95"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 items-end gap-1">
          <MobileTab
            icon={LayoutDashboard}
            label={tr("ទំព័រដើម", "Home")}
            active={activeTab === 'dashboard'}
            onClick={() => handleNav('dashboard')}
          />

          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={onOpenPostPE}
              aria-label={tr("បង្កើតផុស Post PE ថ្មី", "Create Post PE")}
              className="btn-3d relative -mt-4 flex h-11 w-12 items-center justify-center rounded-2xl tf-create text-white ring-4 ring-white dark:ring-[#0d1424]"
            >
              <Layers className="h-5 w-5" />
              {isLocked && (
                <span className="absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-amber-500 text-white shadow">
                  <Lock className="h-2.5 w-2.5" />
                </span>
              )}
            </button>
            <span className="mt-0.5 text-[10.5px] font-extrabold text-[#1877F2] dark:text-blue-400">
              Post PE
            </span>
          </div>

          <MobileTab
            icon={History}
            label={tr("ប្រវត្តិផុស", "History")}
            active={false}
            onClick={() => {
              if (onOpenHistory) onOpenHistory();
              else onOpenModal({ kind: 'none' });
            }}
          />

          <MobileTab
            icon={Tag}
            label={tr("តម្លៃ", "Pricing")}
            active={activeTab === 'pricing'}
            onClick={() => handleNav('pricing')}
          />
        </div>
      </nav>
    </div>
  );
};

interface MobileTabProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
  badge?: string;
  onClick: () => void;
}

const MobileTab: React.FC<MobileTabProps> = ({ icon: Icon, label, active, badge, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10.5px] font-bold transition active:scale-95 ${
      active ? 'text-[#062592] dark:text-blue-300' : 'text-slate-500 dark:text-slate-400'
    }`}
  >
    <span
      className={`relative flex h-7 w-11 items-center justify-center rounded-full transition ${
        active ? 'bg-blue-500/15 ring-1 ring-blue-500/25 dark:bg-blue-400/20' : ''
      }`}
    >
      <Icon className={`h-5 w-5 ${active ? 'text-[#2563eb] dark:text-blue-400' : ''}`} />
      {badge && (
        <span className="absolute -top-1 right-0.5 rounded-full bg-[#dc0e28] px-1.5 text-[9px] leading-4 font-bold text-white">
          {badge}
        </span>
      )}
    </span>
    <span>{label}</span>
  </button>
);

interface AccountMenuItemProps {
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: string;
  label: string;
  badge?: string;
  badgeTone?: 'blue' | 'green';
  onClick: () => void;
}

const AccountMenuItem: React.FC<AccountMenuItemProps> = ({
  icon: Icon,
  iconColor = 'text-slate-400',
  label,
  badge,
  badgeTone,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13.5px] font-medium text-slate-700 transition hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/[0.06]"
  >
    <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
    <span>{label}</span>
    {badge && (
      <span
        className={`ml-auto rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
          badgeTone === 'green'
            ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400'
            : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
        }`}
      >
        {badge}
      </span>
    )}
  </button>
);
