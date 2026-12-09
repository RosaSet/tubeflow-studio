import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  ChevronDown,
  CircleDollarSign,
  CreditCard,
  Facebook,
  LayoutGrid,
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
import type { AuthUser, ModalState, TabId } from '../types';

interface FloatingHeaderProps {
  user: AuthUser | null;
  fbPageCount: number;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  scheduleCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenCmd: () => void;
  onQuickCreate: () => void;
  onOpenModal: (modal: ModalState) => void;
  onOpenConnectFb: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

const NAV_TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'scheduler', label: 'Scheduler', icon: CalendarClock },
  { id: 'affiliate', label: 'Affiliate', icon: CircleDollarSign },
  { id: 'pricing', label: 'Pricing', icon: Tag },
  { id: 'contact', label: 'Contact', icon: MessageSquare },
];

export const FloatingHeader: React.FC<FloatingHeaderProps> = ({
  user,
  fbPageCount,
  activeTab,
  onSelectTab,
  scheduleCount,
  isDark,
  onToggleTheme,
  onOpenCmd,
  onQuickCreate,
  onOpenModal,
  onOpenConnectFb,
  onOpenLogin,
  onLogout,
}) => {
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sliderStyle, setSliderStyle] = useState<{ left: number; width: number }>({ left: 4, width: 0 });

  const trackRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    dashboard: null,
    scheduler: null,
    affiliate: null,
    pricing: null,
    contact: null,
  });
  const accountWrapRef = useRef<HTMLDivElement>(null);

  const updateSlider = () => {
    const track = trackRef.current;
    const activeBtn = tabRefs.current[activeTab];
    if (!track || !activeBtn) return;
    const trackRect = track.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    if (btnRect.width === 0) return;
    setSliderStyle({
      left: btnRect.left - trackRect.left,
      width: btnRect.width,
    });
  };

  useLayoutEffect(() => {
    updateSlider();
  }, [activeTab, scheduleCount]);

  useEffect(() => {
    const onResize = () => updateSlider();
    window.addEventListener('resize', onResize);
    if (document.fonts?.ready) {
      document.fonts.ready.then(updateSlider);
    }
    return () => window.removeEventListener('resize', onResize);
  }, [activeTab]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountWrapRef.current && !accountWrapRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleTabClick = (tab: TabId) => {
    onSelectTab(tab);
    setMobileOpen(false);
    setAccountOpen(false);
  };

  return (
    <header className="sticky top-3.5 z-50 mx-auto max-w-[1320px] px-3 sm:px-5">
      <nav
        aria-label="Primary Navigation"
        className="flex items-center justify-between gap-3 rounded-3xl border border-slate-900/10 bg-white/80 px-3 py-2 shadow-xl shadow-slate-950/10 backdrop-blur-2xl transition-colors dark:border-slate-400/15 dark:bg-[#0c111f]/80 dark:shadow-black/50"
      >
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleTabClick('dashboard')}
          className="group flex shrink-0 items-center gap-2.5 text-left"
        >
          <div className="h-9 w-9 overflow-hidden rounded-xl bg-white p-0.5 shadow-md shadow-blue-900/25 ring-1 ring-slate-900/10 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3 dark:ring-white/15">
            <img
              src="/tubeflow-icon.png"
              alt="TubeFlow Logo"
              className="h-full w-full rounded-[9px] object-contain"
            />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-[1.12rem] font-extrabold tracking-tight">
              <span className="text-[#0a2a9c] dark:text-blue-400">Tube</span>
              <span className="text-[#dc0e28] dark:text-rose-500">Flow</span>
            </span>
            <span className="hidden rounded-md border border-indigo-500/25 bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-bold tracking-widest text-indigo-600 sm:inline-block dark:text-indigo-300">
              STUDIO
            </span>
          </div>
        </button>

        {/* Segmented Sliding Pill Tab Bar */}
        <div
          ref={trackRef}
          role="tablist"
          className="relative hidden items-center gap-0.5 rounded-full border border-slate-900/10 bg-slate-900/[0.045] p-1 lg:inline-flex dark:border-slate-400/15 dark:bg-white/[0.045]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 shadow-lg shadow-indigo-500/35 transition-all duration-300 ease-out"
            style={{
              width: sliderStyle.width,
              transform: `translateX(${sliderStyle.left - 4}px)`,
            }}
          />
          {NAV_TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                ref={(el) => {
                  tabRefs.current[id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTabClick(id)}
                className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition-colors ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
                {id === 'scheduler' && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-bold leading-none ${
                      isActive
                        ? 'bg-white/25 text-white'
                        : 'bg-slate-900/10 text-slate-700 dark:bg-white/10 dark:text-slate-300'
                    }`}
                  >
                    {scheduleCount}
                  </span>
                )}
                {id === 'affiliate' && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-bold leading-none ${
                      isActive
                        ? 'bg-white/25 text-white'
                        : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    20%
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right Action Dock */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCmd}
            title="Quick Search Tools (Ctrl+K)"
            className="inline-flex items-center gap-2 rounded-full border border-slate-900/10 bg-slate-900/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-900/20 hover:text-slate-950 dark:border-slate-400/15 dark:bg-white/[0.04] dark:text-slate-400 dark:hover:border-slate-400/30 dark:hover:text-white"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Quick tool...</span>
            <kbd className="hidden rounded border border-slate-400/25 bg-slate-500/10 px-1.5 py-0.5 font-mono text-[10px] xl:inline">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onQuickCreate}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 px-3.5 py-2 text-[13px] font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5 hover:brightness-110"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span className="hidden sm:inline">Create</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle Light/Dark Theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-900/10 bg-slate-900/[0.04] text-slate-600 transition hover:border-slate-900/25 hover:text-slate-950 dark:border-slate-400/15 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-slate-400/35 dark:hover:text-white"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Login Button (Logged Out) or Account Popover (Logged In) */}
          {!user ? (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/40 bg-indigo-500/12 px-4 py-2 text-[13px] font-semibold text-indigo-600 transition hover:-translate-y-0.5 hover:bg-indigo-500 hover:text-white hover:shadow-lg hover:shadow-indigo-500/30 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500 dark:hover:text-white"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Login</span>
            </button>
          ) : (
            <div className="relative" ref={accountWrapRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                aria-expanded={accountOpen}
                className="inline-flex items-center gap-2 rounded-full border border-slate-900/10 bg-slate-900/[0.04] py-1 pr-2.5 pl-1 transition hover:border-indigo-500/40 dark:border-slate-400/15 dark:bg-white/[0.04]"
              >
                <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-indigo-500 text-[11px] font-bold text-white">
                  {user.initials}
                  <span className="absolute right-0 bottom-0 h-2 w-2 rounded-full border border-white bg-emerald-500 dark:border-[#0c111f]" />
                </span>
                <span className="hidden text-[13px] font-semibold text-slate-800 sm:inline dark:text-slate-100">
                  {user.name}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform ${accountOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {accountOpen && (
                <div className="animate-fade-up absolute right-0 mt-3 w-64 rounded-2xl border border-slate-900/15 bg-white/95 p-2 shadow-2xl shadow-black/25 backdrop-blur-2xl dark:border-slate-400/20 dark:bg-[#111829]/95 dark:shadow-black/60">
                  <div className="flex items-center gap-3 p-2.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-500 text-sm font-bold text-white">
                      {user.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-slate-900 dark:text-white">{user.name}</div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</div>
                      <span className="mt-1 inline-block rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-indigo-600 dark:text-indigo-300">
                        {user.plan}
                      </span>
                    </div>
                  </div>

                  <div className="my-1.5 h-px bg-slate-200 dark:bg-slate-700/60" />

                  <DropdownBtn
                    icon={User}
                    iconColor="text-cyan-400"
                    label="My Account"
                    onClick={() => {
                      setAccountOpen(false);
                      onOpenModal({ kind: 'account' });
                    }}
                  />
                  <DropdownBtn
                    icon={CreditCard}
                    iconColor="text-blue-400"
                    label="Subscriptions"
                    onClick={() => handleTabClick('pricing')}
                  />
                  <DropdownBtn
                    icon={Facebook}
                    iconColor="text-[#1877F2]"
                    label="Facebook Accounts"
                    badge={fbPageCount > 0 ? `${fbPageCount} Pages` : 'Connect'}
                    badgeTone="blue"
                    onClick={() => {
                      setAccountOpen(false);
                      onOpenConnectFb();
                    }}
                  />
                  <DropdownBtn
                    icon={Settings}
                    iconColor="text-sky-400"
                    label="Configurations"
                    onClick={() => {
                      setAccountOpen(false);
                      onOpenModal({ kind: 'configurations' });
                    }}
                  />
                  <DropdownBtn
                    icon={CircleDollarSign}
                    iconColor="text-emerald-400"
                    label="Earn Money"
                    badge="20%"
                    badgeTone="green"
                    onClick={() => handleTabClick('affiliate')}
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

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-900/10 bg-slate-900/[0.04] text-slate-700 lg:hidden dark:border-slate-400/15 dark:bg-white/[0.04] dark:text-slate-200"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="animate-fade-up mt-2 flex flex-wrap gap-1.5 rounded-2xl border border-slate-900/10 bg-white/90 p-2 shadow-xl backdrop-blur-xl lg:hidden dark:border-slate-400/15 dark:bg-[#0f1628]/95">
          {NAV_TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleTabClick(id)}
              className={`flex-1 rounded-xl px-3 py-2 text-center text-xs font-semibold transition ${
                activeTab === id
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white'
                  : 'text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};

interface DropdownBtnProps {
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: string;
  label: string;
  badge?: string;
  badgeTone?: 'blue' | 'green';
  onClick: () => void;
}

const DropdownBtn: React.FC<DropdownBtnProps> = ({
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
