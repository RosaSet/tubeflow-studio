import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  ChevronDown,
  CircleDollarSign,
  CreditCard,
  Facebook,
  LayoutDashboard,
  Layers,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Tag,
  User,
  X,
} from 'lucide-react';
import type { AuthUser, FacebookConnection, ModalState, TabId } from '../types';

interface StudioShellProps {
  user: AuthUser | null;
  fbConnection: FacebookConnection | null;
  selectedFbPageCount: number;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  scheduleCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenCmd: () => void;
  onOpenPostPE: () => void;
  onQuickCreate: () => void;
  onOpenModal: (modal: ModalState) => void;
  onOpenConnectFb: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const TAB_TITLES: Record<TabId, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Creator Studio',
    subtitle: 'Multi-channel publishing, Video Carousels (Post PE) & growth tools',
  },
  scheduler: {
    title: 'Publishing Queue',
    subtitle: 'Review and manage your scheduled cross-platform posts',
  },
  affiliate: {
    title: 'Affiliate Hub',
    subtitle: 'Track referrals, recurring commissions & payouts',
  },
  pricing: {
    title: 'Plans & Billing',
    subtitle: 'Simple pricing built for creators & agencies',
  },
  contact: {
    title: 'Support Desk',
    subtitle: 'Direct Telegram & email help from the TubeFlow team',
  },
};

export const StudioShell: React.FC<StudioShellProps> = ({
  user,
  fbConnection,
  selectedFbPageCount,
  activeTab,
  onSelectTab,
  scheduleCount,
  isDark,
  onToggleTheme,
  onOpenCmd,
  onOpenPostPE,
  onQuickCreate,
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
      section: 'Workspace',
      items: [
        { id: 'dashboard', label: 'Studio Home', icon: LayoutDashboard },
        { id: 'scheduler', label: 'Scheduler', icon: CalendarClock, badge: String(scheduleCount) },
        { id: 'affiliate', label: 'Affiliate Hub', icon: CircleDollarSign, badge: '20%', badgeTone: 'green' },
      ],
    },
    {
      section: 'Resources',
      items: [
        { id: 'pricing', label: 'Pricing Plans', icon: Tag },
        { id: 'contact', label: 'Contact Support', icon: MessageSquare },
      ],
    },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Full TubeFlow Homepage Banner Logo */}
        <div className="mb-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="group relative flex-1 overflow-hidden rounded-2xl border border-slate-900/10 bg-white shadow-md shadow-blue-900/20 transition-transform duration-200 hover:scale-[1.02] dark:border-white/15"
            title="TubeFlow Studio Home"
          >
            <img
              src="/tubeflow-banner.jpg"
              alt="TubeFlow Logo"
              className="h-[74px] w-full object-cover"
            />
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
          className="mb-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#062592] via-[#1d4ed8] to-[#dc0e28] px-4 py-3 text-xs font-bold text-white shadow-lg shadow-blue-900/35 transition hover:-translate-y-0.5 hover:brightness-110"
        >
          <Layers className="h-4 w-4" />
          <span>New Post PE Carousel</span>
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
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-semibold transition ${
                        isActive
                          ? 'bg-gradient-to-r from-[#062592]/15 via-blue-600/12 to-[#dc0e28]/12 text-[#062592] ring-1 ring-[#062592]/25 dark:from-[#062592]/45 dark:to-[#dc0e28]/25 dark:text-white dark:ring-blue-400/30'
                          : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-[#dc0e28] dark:text-[#ff4d64]' : 'text-slate-400'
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
            {fbConnection ? `${selectedFbPageCount} Pages` : 'Offline'}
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
                  Graph API Connected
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
              Manage Pages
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
            <span>{user ? 'Connect Facebook' : 'Login & Connect FB'}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[252px] shrink-0 border-r border-slate-900/10 bg-white/75 backdrop-blur-2xl lg:block dark:border-slate-400/15 dark:bg-[#0a0f1d]/85">
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSidebarOpen(false);
          }}
        >
          <aside className="h-full w-[270px] border-r border-slate-400/15 bg-white shadow-2xl dark:bg-[#0a0f1d]">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Top Command Header */}
        <header className="sticky top-0 z-40 border-b border-slate-900/10 bg-white/75 px-4 py-3 backdrop-blur-2xl sm:px-7 dark:border-slate-400/15 dark:bg-[#070a12]/80">
          <div className="mx-auto flex max-w-[1260px] items-center justify-between gap-3">
            {/* Left: Mobile Menu + Current Page Title */}
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-slate-900/[0.04] text-slate-700 lg:hidden dark:border-slate-400/15 dark:bg-white/[0.04] dark:text-slate-200"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h2 className="font-display truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                  {TAB_TITLES[activeTab].title}
                </h2>
                <p className="hidden truncate text-xs text-slate-500 md:block dark:text-slate-400">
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
                className="inline-flex items-center gap-2 rounded-xl border border-slate-900/10 bg-slate-100/80 px-3 py-2 text-xs font-medium text-slate-500 transition hover:border-indigo-500/40 hover:text-slate-900 dark:border-slate-400/15 dark:bg-white/[0.04] dark:text-slate-400 dark:hover:text-white"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Search tools...</span>
                <kbd className="hidden rounded border border-slate-400/25 bg-slate-500/10 px-1.5 py-0.5 font-mono text-[10px] md:inline">
                  Ctrl K
                </kbd>
              </button>

              <button
                type="button"
                onClick={onQuickCreate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-indigo-600 dark:bg-white dark:text-slate-950 dark:hover:bg-indigo-400 dark:hover:text-white"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">Quick Post</span>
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0a2a9c] via-indigo-600 to-[#dc0e28] px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-500/25 transition hover:brightness-110"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Login</span>
                </button>
              ) : (
                <div className="relative" ref={accountWrapRef}>
                  <button
                    type="button"
                    onClick={() => setAccountOpen((p) => !p)}
                    aria-expanded={accountOpen}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-900/10 bg-slate-100/80 py-1 pr-2.5 pl-1.5 transition hover:border-indigo-500/40 dark:border-slate-400/15 dark:bg-white/[0.04]"
                  >
                    <span className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#0a2a9c] to-[#dc0e28] text-[11px] font-bold text-white">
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

                      <AccountMenuItem
                        icon={User}
                        iconColor="text-cyan-400"
                        label="My Account"
                        onClick={() => {
                          setAccountOpen(false);
                          onOpenModal({ kind: 'account' });
                        }}
                      />
                      <AccountMenuItem
                        icon={CreditCard}
                        iconColor="text-blue-400"
                        label="Subscriptions"
                        onClick={() => handleNav('pricing')}
                      />
                      <AccountMenuItem
                        icon={Facebook}
                        iconColor="text-[#1877F2]"
                        label="Facebook Accounts"
                        badge={selectedFbPageCount > 0 ? `${selectedFbPageCount} Pages` : 'Connect'}
                        badgeTone="blue"
                        onClick={() => {
                          setAccountOpen(false);
                          onOpenConnectFb();
                        }}
                      />
                      <AccountMenuItem
                        icon={Settings}
                        iconColor="text-sky-400"
                        label="Configurations"
                        onClick={() => {
                          setAccountOpen(false);
                          onOpenModal({ kind: 'configurations' });
                        }}
                      />
                      <AccountMenuItem
                        icon={CircleDollarSign}
                        iconColor="text-emerald-400"
                        label="Earn Money"
                        badge="20%"
                        badgeTone="green"
                        onClick={() => handleNav('affiliate')}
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
                        <span>Log Out</span>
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
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-900/10 bg-white/90 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(2,6,23,0.12)] backdrop-blur-2xl lg:hidden dark:border-slate-400/15 dark:bg-[#080d1a]/92"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-end">
          <MobileTab
            icon={LayoutDashboard}
            label="Home"
            active={activeTab === 'dashboard'}
            onClick={() => handleNav('dashboard')}
          />
          <MobileTab
            icon={CalendarClock}
            label="Queue"
            badge={scheduleCount > 0 ? String(scheduleCount) : undefined}
            active={activeTab === 'scheduler'}
            onClick={() => handleNav('scheduler')}
          />

          {/* Center floating Post PE button */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onOpenPostPE}
              aria-label="New Post PE Carousel"
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#062592] via-[#1d4ed8] to-[#dc0e28] text-white shadow-xl shadow-blue-900/40 ring-4 ring-white transition active:scale-95 dark:ring-[#080d1a]"
            >
              <Layers className="h-6 w-6" />
            </button>
          </div>

          <MobileTab
            icon={CircleDollarSign}
            label="Earn"
            active={activeTab === 'affiliate'}
            onClick={() => handleNav('affiliate')}
          />
          <MobileTab
            icon={Menu}
            label="More"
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
        active ? 'bg-[#062592]/12 dark:bg-blue-400/15' : ''
      }`}
    >
      <Icon className={`h-5 w-5 ${active ? 'text-[#dc0e28] dark:text-[#ff4d64]' : ''}`} />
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
