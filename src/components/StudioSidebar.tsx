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
    title: 'ផ្ទាំងគ្រប់គ្រង TubeFlow',
    subtitle: 'ផុសវីដេអូ Carousel (Post PE), កំណត់ម៉ោងផុស និងគ្រប់គ្រងផេក Facebook គ្រប់មុខងារ',
  },
  pricing: {
    title: 'កញ្ចប់សេវាកម្ម និងតម្លៃ',
    subtitle: 'តម្លៃសមរម្យសម្រាប់អ្នកបង្កើតមាតិកា និងក្រុមហ៊ុនផ្សព្វផ្សាយ',
  },
  contact: {
    title: 'ទំនាក់ទំនងជំនួយបច្ចេកទេស',
    subtitle: 'ទាក់ទងក្រុមការងារ TubeFlow តាម Telegram ឬ Email ដោយផ្ទាល់',
  },
  admin: {
    title: 'ផ្ទាំងគ្រប់គ្រង Admin',
    subtitle: 'តាមដានគណនីអ្នកប្រើប្រាស់ វិក្កយបត្រ KHQR និងបើក/បិទសិទ្ធិប្រើប្រាស់',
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
      section: 'ម៉ឺនុយមេ',
      items: [
        { id: 'dashboard', label: 'ទំព័រដើម', icon: LayoutDashboard },
        ...(user?.role === 'admin'
          ? [{ id: 'admin' as TabId, label: 'ផ្ទាំង Admin', icon: ShieldCheck, badge: 'ADMIN', badgeTone: 'green' as const }]
          : []),
      ],
    },
    {
      section: 'ព័ត៌មានបន្ថែម',
      items: [
        { id: 'pricing', label: 'តម្លៃកញ្ចប់', icon: Tag },
        { id: 'contact', label: 'ទំនាក់ទំនង', icon: MessageSquare },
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
            title="TubeFlow Studio Home"
          >
            <img
              src="/tubeflow-icon.png"
              alt="TubeFlow"
              className="h-9 w-9 shrink-0 rounded-xl bg-white p-0.5 shadow-sm ring-1 ring-slate-900/10 transition group-hover:scale-105 dark:ring-white/15"
            />
            <div className="min-w-0">
              <div className="font-display flex items-center gap-1.5 text-base font-extrabold tracking-tight">
                <span className="text-slate-900 dark:text-white">TubeFlow</span>
                <span className="rounded-md bg-blue-500/15 px-1.5 py-0.5 text-[9.5px] font-extrabold tracking-wider text-blue-600 uppercase dark:text-blue-400">
                  PRO
                </span>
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
          className="mb-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#4f46e5] px-4 py-3 text-xs font-extrabold text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:brightness-110"
        >
          <Layers className="h-4 w-4" />
          <span>បង្កើតផុស Post PE ថ្មី</span>
          {isLocked && <Lock className="h-3.5 w-3.5 opacity-90" />}
        </button>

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
                      onClick={() => handleNav(id)}
                      className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-semibold transition ${
                        isActive
                          ? 'bg-blue-600/12 text-blue-700 ring-1 ring-blue-600/25 dark:bg-blue-500/15 dark:text-white dark:ring-blue-400/30'
                          : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <span className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-[#2563eb]" />
                      )}
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-[#2563eb] dark:text-blue-400' : 'text-slate-400'
                        }`}
                      />
                      <span className="flex-1">{label}</span>
                      {badge && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                            badgeTone === 'green'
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
                {group.section === 'ម៉ឺនុយមេ' && onOpenHistory && (
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      onOpenHistory();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-semibold text-slate-600 transition hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                  >
                    <History className="h-4 w-4 shrink-0 text-blue-500" />
                    <span className="flex-1">ប្រវត្តិផុស</span>
                  </button>
                )}
                {group.section === 'ម៉ឺនុយមេ' && onOpenDownloader && (
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      onOpenDownloader();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-semibold text-slate-600 transition hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                  >
                    <Download className="h-4 w-4 shrink-0 text-blue-500" />
                    <span className="flex-1">ដោនឡូតវីដេអូ</span>
                  </button>
                )}
                {group.section === 'ព័ត៌មានបន្ថែម' && onOpenGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      onOpenGuide();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-semibold text-slate-600 transition hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                  >
                    <BookOpen className="h-4 w-4 shrink-0 text-indigo-500" />
                    <span className="flex-1">ណែនាំរបៀបប្រើ</span>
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
            {fbConnection ? `${selectedFbPageCount} ផេក` : 'មិនទាន់ភ្ជាប់'}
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
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1877F2] text-xs font-bold text-white">
                  {fbConnection.profileName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {fbConnection.profileName}
                </div>
                <div className="text-[10.5px] text-emerald-600 dark:text-emerald-400">
                  បានភ្ជាប់ Facebook រួចរាល់
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                onOpenConnectFb();
              }}
              className="w-full rounded-xl border border-slate-900/10 bg-white py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-500/40 hover:text-indigo-600 dark:border-slate-400/15 dark:bg-white/[0.05] dark:text-slate-200"
            >
              ជ្រើសរើស / គ្រប់គ្រងផេក
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              onOpenConnectFb();
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] py-2 text-xs font-bold text-white shadow-md shadow-blue-600/25 transition hover:bg-[#166fe5]"
          >
            <Facebook className="h-3.5 w-3.5" />
            <span>{user ? 'ភ្ជាប់គណនី Facebook' : 'ចូលគណនី និងភ្ជាប់ FB'}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[252px] shrink-0 border-r border-slate-900/[0.08] bg-white/85 backdrop-blur-2xl lg:block dark:border-white/[0.07] dark:bg-[#090d1a]/90">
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
          <aside className="h-full w-[270px] border-r border-white/10 bg-white shadow-2xl dark:bg-[#090d1a]">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Top Command Header */}
        <header className="sticky top-0 z-40 border-b border-slate-900/[0.08] bg-white/80 px-4 py-3 backdrop-blur-2xl sm:px-7 dark:border-white/[0.07] dark:bg-[#070913]/82">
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
                  src="/tubeflow-icon.png"
                  alt="TubeFlow"
                  className="h-8 w-8 rounded-xl bg-white p-0.5 shadow-sm ring-1 ring-slate-900/10 dark:ring-white/15"
                />
                <span className="font-display text-base font-extrabold tracking-tight">
                  <span className="text-[#0a2a9c] dark:text-blue-400">Tube</span>
                  <span className="text-[#dc0e28] dark:text-rose-500">Flow</span>
                </span>
              </button>

              {/* Desktop Page Title */}
              <div className="hidden min-w-0 lg:block">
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
                className="hidden items-center gap-2 rounded-xl border border-slate-900/10 bg-slate-100/80 px-3 py-2 text-xs font-medium text-slate-500 transition hover:border-indigo-500/40 hover:text-slate-900 sm:inline-flex dark:border-slate-400/15 dark:bg-white/[0.04] dark:text-slate-400 dark:hover:text-white"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">ស្វែងរកមុខងារ...</span>
                <kbd className="hidden rounded border border-slate-400/25 bg-slate-500/10 px-1.5 py-0.5 font-mono text-[10px] md:inline">
                  Ctrl K
                </kbd>
              </button>

              <button
                type="button"
                onClick={onQuickCreate}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-2.5 text-xs font-bold text-white transition hover:bg-indigo-600 sm:px-3.5 dark:bg-white dark:text-slate-950 dark:hover:bg-indigo-400 dark:hover:text-white"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">ផុសរហ័ស</span>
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/25 transition hover:bg-[#1d4ed8]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>ចូលគណនី</span>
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
                      {user.initials}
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
                          {user.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {user.name}
                          </div>
                          <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {user.email}
                          </div>
                          <span className="mt-1 inline-block rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-indigo-600 dark:text-indigo-300">
                            {user.plan}
                          </span>
                        </div>
                      </div>

                      <div className="my-1.5 h-px bg-slate-200 dark:bg-slate-700/60" />

                      {user.role === 'admin' && (
                        <AccountMenuItem
                          icon={ShieldCheck}
                          iconColor="text-emerald-500"
                          label="ផ្ទាំងគ្រប់គ្រង Admin"
                          badge="ADMIN"
                          badgeTone="green"
                          onClick={() => handleNav('admin')}
                        />
                      )}
                      <AccountMenuItem
                        icon={User}
                        iconColor="text-cyan-400"
                        label="គណនីរបស់ខ្ញុំ"
                        onClick={() => {
                          setAccountOpen(false);
                          onOpenModal({ kind: 'account' });
                        }}
                      />
                      <AccountMenuItem
                        icon={CreditCard}
                        iconColor="text-blue-400"
                        label="កញ្ចប់សេវាកម្ម"
                        onClick={() => handleNav('pricing')}
                      />
                      <AccountMenuItem
                        icon={Facebook}
                        iconColor="text-[#1877F2]"
                        label="គណនី Facebook"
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
                        label="ការកំណត់"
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
                        <span>ចាកចេញពីគណនី</span>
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

      {/* ============ MOBILE-ONLY BOTTOM TAB BAR (App-like UI on phones) ============ */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-900/10 bg-white/95 px-2 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(2,6,23,0.12)] backdrop-blur-2xl lg:hidden dark:border-slate-400/15 dark:bg-[#080d1a]/95"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-end">
          <MobileTab
            icon={LayoutDashboard}
            label="ទំព័រដើម"
            active={activeTab === 'dashboard'}
            onClick={() => handleNav('dashboard')}
          />
          <MobileTab
            icon={Facebook}
            label="ផេក"
            badge={selectedFbPageCount > 0 ? String(selectedFbPageCount) : undefined}
            active={false}
            onClick={onOpenConnectFb}
          />

          {/* Center floating Post PE button */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={onOpenPostPE}
              aria-label="បង្កើតផុស Post PE ថ្មី"
              className="relative -mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563eb] to-[#4f46e5] text-white shadow-[0_8px_22px_rgba(37,99,235,0.45)] ring-4 ring-white transition active:scale-90 dark:ring-[#080d1a]"
            >
              <Layers className="h-6 w-6" />
              {isLocked && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-white shadow">
                  <Lock className="h-2.5 w-2.5" />
                </span>
              )}
            </button>
            <span className="mt-0.5 text-[10px] font-extrabold text-[#2563eb] dark:text-blue-400">
              Post PE
            </span>
          </div>

          {user?.role === 'admin' ? (
            <MobileTab
              icon={ShieldCheck}
              label="Admin"
              active={activeTab === 'admin'}
              onClick={() => handleNav('admin')}
            />
          ) : (
            <MobileTab
              icon={Tag}
              label="កញ្ចប់"
              active={activeTab === 'pricing'}
              onClick={() => handleNav('pricing')}
            />
          )}
          <MobileTab
            icon={Menu}
            label="ម៉ឺនុយ"
            active={false}
            onClick={() => setSidebarOpen(true)}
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
        active ? 'bg-blue-500/12 ring-1 ring-blue-500/20 dark:bg-blue-400/15' : ''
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
