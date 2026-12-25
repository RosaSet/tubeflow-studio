import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clapperboard,
  Clock,
  Copy,
  Facebook,
  Film,
  Flag,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  MessageCircleReply,
  PenSquare,
  PlayCircle,
  Plus,
  QrCode,
  Radio,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { AuthUser } from '../types';
import {
  PLAN_TIERS,
  getUserPlanTier,
  type PlanFeatureRow,
  type PlanTierDef,
} from '../data/plansData';

function renderPlanRowIcon(icon: PlanFeatureRow['icon']) {
  const cls = 'h-3.5 w-3.5 shrink-0';
  switch (icon) {
    case 'fb':
      return <Facebook className={`${cls} text-[#3b82f6]`} />;
    case 'page':
      return <Flag className={`${cls} text-amber-400`} />;
    case 'link':
    case 'text':
      return <PenSquare className={`${cls} text-sky-400`} />;
    case 'photo':
      return <ImageIcon className={`${cls} text-sky-400`} />;
    case 'video':
      return <Film className={`${cls} text-sky-400`} />;
    case 'carousel':
      return <Layers className={`${cls} text-sky-400`} />;
    case 'reply':
      return <MessageCircleReply className={`${cls} text-emerald-400`} />;
    case 'clone':
      return <Copy className={`${cls} text-sky-400`} />;
    case 'trash':
      return <Trash2 className={`${cls} text-rose-400`} />;
    case 'reels':
      return <Clapperboard className={`${cls} text-sky-400`} />;
    case 'cta':
      return <PlayCircle className={`${cls} text-sky-400`} />;
    case 'bolt':
      return <Zap className={`${cls} text-sky-400`} />;
    case 'stories':
      return <Sparkles className={`${cls} text-sky-400`} />;
    case 'live':
      return <Radio className={`${cls} text-sky-400`} />;
    case 'edit':
      return <SlidersHorizontal className={`${cls} text-sky-400`} />;
  }
}

interface PlanTierCardsProps {
  user: AuthUser | null;
  highlightTier?: 'standard' | 'advance' | 'professional';
  onSelectPlan: (plan: PlanTierDef) => void;
}

export const PlanTierCards: React.FC<PlanTierCardsProps> = ({
  user,
  highlightTier,
  onSelectPlan,
}) => {
  const currentTier = getUserPlanTier(user);

  const tierStyle = {
    standard: {
      badge: 'ចាប់ផ្ដើម',
      badgeCls: 'bg-slate-500/15 text-slate-600 dark:bg-white/10 dark:text-slate-300',
      glow: 'from-blue-500/15 via-transparent to-transparent',
      cardCls:
        'border-slate-900/10 bg-white/95 dark:border-white/10 dark:bg-[#0d1324]/95',
      priceCls: 'text-slate-900 dark:text-white',
      btnCls:
        'border border-slate-900/15 bg-slate-900 text-white hover:bg-blue-600 dark:border-white/15 dark:bg-white/10 dark:hover:bg-blue-600',
    },
    advance: {
      badge: 'ពេញនិយមបំផុត',
      badgeCls: 'bg-gradient-to-r from-[#2563eb] to-[#f43f5e] text-white shadow-md shadow-rose-500/25',
      glow: 'from-[#2563eb]/25 via-[#4f46e5]/12 to-[#f43f5e]/15',
      cardCls:
        'border-blue-500/50 bg-white shadow-2xl shadow-blue-600/15 ring-1 ring-blue-500/30 lg:-translate-y-2 dark:border-blue-400/50 dark:bg-[#101830] dark:shadow-blue-950/60',
      priceCls: 'bg-gradient-to-r from-[#2563eb] via-[#6366f1] to-[#f43f5e] bg-clip-text text-transparent',
      btnCls:
        'bg-gradient-to-r from-[#2563eb] via-[#4f46e5] to-[#f43f5e] text-white shadow-lg shadow-blue-600/30 hover:brightness-110',
    },
    professional: {
      badge: 'កម្រិតអាជីព',
      badgeCls: 'bg-cyan-500/15 text-cyan-600 dark:bg-cyan-400/15 dark:text-cyan-300',
      glow: 'from-cyan-500/20 via-blue-500/10 to-transparent',
      cardCls:
        'border-cyan-500/30 bg-white/95 dark:border-cyan-400/25 dark:bg-[#0d1528]/95',
      priceCls: 'text-cyan-600 dark:text-cyan-300',
      btnCls:
        'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-600/25 hover:brightness-110',
    },
  } as const;

  return (
    <div className="grid grid-cols-1 items-stretch gap-5 pt-2 lg:grid-cols-3">
      {PLAN_TIERS.map((plan) => {
        const isCurrent = currentTier === plan.id;
        const isRecommended = highlightTier === plan.id;
        const st = tierStyle[plan.id];

        return (
          <div
            key={plan.id}
            className={`relative flex flex-col overflow-hidden rounded-[26px] border p-6 backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 ${st.cardCls} ${
              isRecommended ? 'ring-2 ring-rose-500/60' : ''
            }`}
          >
            {/* Subtle Ambient Gradient Glow */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b ${st.glow}`}
            />

            {/* Top Row: Plan Name + Tier Pill */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    plan.id === 'advance'
                      ? 'bg-gradient-to-br from-[#2563eb] to-[#f43f5e] text-white shadow-md'
                      : plan.id === 'professional'
                      ? 'bg-cyan-500/15 text-cyan-500 dark:text-cyan-300'
                      : 'bg-blue-500/12 text-blue-600 dark:text-blue-400'
                  }`}
                >
                  {plan.id === 'professional' ? (
                    <Radio className="h-4.5 w-4.5" />
                  ) : plan.id === 'advance' ? (
                    <Zap className="h-4.5 w-4.5" />
                  ) : (
                    <Layers className="h-4.5 w-4.5" />
                  )}
                </span>
                <h3 className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {plan.name}
                </h3>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[10.5px] font-extrabold ${st.badgeCls}`}>
                {st.badge}
              </span>
            </div>

            {/* Big Modern Price Display */}
            <div className="relative z-10 mt-5 mb-4 border-b border-slate-900/[0.08] pb-5 dark:border-white/[0.08]">
              <div className="flex items-baseline gap-1.5">
                <span className={`font-display text-4xl font-extrabold tracking-tight ${st.priceCls}`}>
                  ${plan.priceMonthly}
                </span>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">/ ខែ (30 ថ្ងៃ)</span>
              </div>
              {plan.includesPrevLabel ? (
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-blue-500/20 bg-blue-500/[0.08] px-3 py-1.5 text-[11px] font-bold text-blue-600 dark:text-blue-300">
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span>{plan.includesPrevLabel}</span>
                </div>
              ) : (
                <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                  គ្រប់មុខងារមូលដ្ឋានសម្រាប់ផុស Post PE និងគ្រប់គ្រងផេកប្រចាំថ្ងៃ
                </p>
              )}
            </div>

            {/* Clean Modern Feature Checklist */}
            <ul className="relative z-10 mb-6 flex-1 space-y-2.5 text-xs">
              {plan.features.map((feat, idx) => (
                <li key={`${plan.id}-${idx}`} className="space-y-1.5">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-slate-900/[0.05] dark:bg-white/[0.06]">
                      {renderPlanRowIcon(feat.icon)}
                    </span>
                    <span className="leading-relaxed text-slate-700 dark:text-slate-200">
                      {feat.icon === 'fb' || feat.icon === 'page' ? (
                        <>
                          <strong className="font-extrabold text-slate-950 dark:text-white">{feat.highlight}</strong>{' '}
                          {feat.text}
                        </>
                      ) : (
                        <>
                          {feat.text}{' '}
                          {feat.highlight && (
                            <strong className="font-bold text-blue-600 dark:text-sky-300">{feat.highlight}</strong>
                          )}
                        </>
                      )}
                    </span>
                  </div>

                  {feat.subItems && (
                    <ul className="ml-7 space-y-1.5 rounded-xl border border-cyan-500/15 bg-cyan-500/[0.05] p-2.5 text-[11px]">
                      {feat.subItems.map((sub) => (
                        <li key={sub} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                          <Check className="h-3 w-3 shrink-0 text-emerald-500" />
                          <span>{sub}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>

            {/* Full-Width Modern CTA Button */}
            <button
              type="button"
              disabled={isCurrent}
              onClick={() => onSelectPlan(plan)}
              className={`relative z-10 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-extrabold transition active:scale-[0.98] ${
                isCurrent
                  ? 'cursor-default bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/35 dark:text-emerald-300'
                  : st.btnCls
              }`}
            >
              {isCurrent ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>កំពុងប្រើកញ្ចប់នេះ</span>
                </>
              ) : (
                <span>ជ្រើសរើសកញ្ចប់ {plan.name} →</span>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
};

interface PaywallModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
  lockedFeatureName?: string;
  requiredTier?: 'standard' | 'advance' | 'professional';
  initialPlan?: PlanTierDef | null;
  onRequireLogin: () => void;
  onUserUpdated: (user: AuthUser) => void;
  onNotify: (msg: string) => void;
}

export const PaywallModal: React.FC<PaywallModalProps> = ({
  open,
  onClose,
  user,
  lockedFeatureName,
  requiredTier,
  initialPlan,
  onRequireLogin,
  onUserUpdated,
  onNotify,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanTierDef | null>(initialPlan || null);
  const [qrColor, setQrColor] = useState('#b91c1c');
  const [qrImgFailed, setQrImgFailed] = useState(false);
  const [refCode, setRefCode] = useState('');
  const [dynamicQrDataUrl, setDynamicQrDataUrl] = useState('');
  const [khqrMerchantName, setKhqrMerchantName] = useState('SET ROSA');
  const [verifyingBakong, setVerifyingBakong] = useState(false);
  const [autoUnlocked, setAutoUnlocked] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [qrSecondsLeft, setQrSecondsLeft] = useState(300);
  const [qrRefreshNonce, setQrRefreshNonce] = useState(0);

  React.useEffect(() => {
    if (open) {
      setSelectedPlan(initialPlan || null);
      setAutoUnlocked(false);
      setRefCode('');
      setDynamicQrDataUrl('');
      setQrSecondsLeft(300);
    }
  }, [open, initialPlan]);

  React.useEffect(() => {
    if (!open || !selectedPlan || autoUnlocked || !dynamicQrDataUrl) return;
    if (qrSecondsLeft <= 0) return;
    const t = setInterval(() => {
      setQrSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [open, selectedPlan, autoUnlocked, dynamicQrDataUrl, qrSecondsLeft]);

  // Create payment intent & poll every 4s for instant Auto-Unlock via ABA Telegram Webhook
  React.useEffect(() => {
    if (!open || !selectedPlan || !user?.token || autoUnlocked) return;
    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    fetch('/api/payment/create-intent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user.token}`,
      },
      body: JSON.stringify({ planId: selectedPlan.id }),
    })
      .then((r) => r.json())
      .then(
        (data: {
          ok?: boolean;
          intent?: { refCode: string };
          khqr?: { qrDataUrl: string; accountId: string; merchantName?: string };
        }) => {
          if (cancelled || !data.ok || !data.intent?.refCode) return;
          const code = data.intent.refCode;
          setRefCode(code);
          if (data.khqr?.qrDataUrl) {
            setDynamicQrDataUrl(data.khqr.qrDataUrl);
            setQrSecondsLeft(300);
          }
          if (data.khqr?.merchantName) setKhqrMerchantName(data.khqr.merchantName);

        pollTimer = setInterval(() => {
          if (cancelled) return;
          fetch(`/api/payment/status?ref=${encodeURIComponent(code)}`, {
            headers: { Authorization: `Bearer ${user.token}` },
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((st: { ok?: boolean; status?: string; user?: AuthUser } | null) => {
              if (!cancelled && st?.ok && st.status === 'approved' && st.user) {
                if (pollTimer) clearInterval(pollTimer);
                setAutoUnlocked(true);
                onUserUpdated(st.user);
                onNotify(`🎉 ទូទាត់ជោគជ័យ! បានដោះសោគ្រប់មុខងារកញ្ចប់ ${selectedPlan.name} រួចរាល់!`);
              }
            })
            .catch(() => {});
        }, 4000);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [open, selectedPlan, user?.token, autoUnlocked, onUserUpdated, onNotify, qrRefreshNonce]);

  if (!open) return null;

  const handleSelectPlan = (plan: PlanTierDef) => {
    if (!user) {
      onClose();
      onRequireLogin();
      onNotify('សូមចូលគណនី ឬបង្កើតគណនីជាមុនសិន ដើម្បីទូទាត់បើកសិទ្ធិ!');
      return;
    }
    setSelectedPlan(plan);
    setAutoUnlocked(false);
  };

  return (
    <div
      className="tf-overlay fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/85 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tf-dialog tf-billing animate-fade-up flex max-h-[95dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[28px] border border-white/15 bg-[#0b1020] text-white shadow-2xl sm:rounded-[26px]">
        <div className="flex justify-center pt-2 pb-0.5 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-slate-600" />
        </div>

        {/* Header */}
        <div className="tf-toolbar flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] to-[#f43f5e] text-white shadow-md">
              {selectedPlan ? <QrCode className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-white sm:text-lg">
                {selectedPlan
                  ? `ទូទាត់តាម Bakong KHQR — ${selectedPlan.name} (${selectedPlan.priceLabel})`
                  : 'ជ្រើសរើសកញ្ចប់សេវាកម្ម ដើម្បីបើកមុខងារ'}
              </h2>
              <p className="text-xs text-slate-400">
                {selectedPlan
                  ? 'ស្កេន Bakong KHQR បាញ់លុយ — ប្រព័ន្ធនឹងដោះសោជូនដោយស្វ័យប្រវត្តិភ្លាមៗ ⚡'
                  : lockedFeatureName
                  ? `មុខងារ "${lockedFeatureName}" តម្រូវឱ្យមានកញ្ចប់ ${
                      requiredTier === 'professional'
                        ? 'Professional ($5/ខែ)'
                        : requiredTier === 'advance'
                        ? 'Advance ($4/ខែ)'
                        : 'Standard ($3/ខែ)'
                    } ឡើងទៅ`
                  : 'មុខងារត្រូវបានបើកដោយស្វ័យប្រវត្តិតាមកញ្ចប់តម្លៃដែលអ្នកបានជ្រើស'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {user?.paymentStatus === 'pending' && !selectedPlan && (
            <div className="mb-4 flex items-center gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-300">
              <Clock className="h-5 w-5 shrink-0" />
              <div>
                <strong className="block font-bold">វិក្កយបត្ររបស់អ្នកកំពុងរង់ចាំ Admin ពិនិត្យ...</strong>
                <span>ពេល Admin អនុម័ត មុខងារតាមកញ្ចប់របស់អ្នកនឹងបើកដំណើរការដោយស្វ័យប្រវត្តិ!</span>
              </div>
            </div>
          )}

          {!selectedPlan ? (
            <PlanTierCards
              user={user}
              highlightTier={requiredTier}
              onSelectPlan={handleSelectPlan}
            />
          ) : autoUnlocked ? (
            <div className="space-y-4 py-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h3 className="font-display text-2xl font-extrabold text-white">
                🎉 ទូទាត់ជោគជ័យ &amp; ដោះសោរួចរាល់!
              </h3>
              <p className="mx-auto max-w-md text-xs text-slate-300">
                ប្រព័ន្ធបានផ្ទៀងផ្ទាត់ការទូទាត់កញ្ចប់ <strong className="text-white">{selectedPlan.name}</strong> (
                ${selectedPlan.priceMonthly}.00) ដោយស្វ័យប្រវត្តិ និងបានដោះសោមុខងារទាំងអស់ជូនអ្នកភ្លាមៗ!
              </p>
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-8 py-3 text-xs font-extrabold text-white shadow-lg shadow-emerald-600/30"
              >
                ចាប់ផ្ដើមផុសឥឡូវ →
              </button>
            </div>
          ) : (
            <div className="mx-auto max-w-xl space-y-5">
              {/* Top Order Summary + Auto-Unlock Live Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-3">
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  className="text-xs font-bold text-sky-400 hover:underline"
                >
                  ← ប្ដូរកញ្ចប់ផ្សេង
                </button>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {refCode && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(refCode);
                        setCopiedRef(true);
                        onNotify(`បាន Copy កូដ Auto-Unlock: ${refCode}`);
                        setTimeout(() => setCopiedRef(false), 2000);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-0.5 font-mono text-[11px] font-extrabold text-emerald-300"
                      title="ដាក់កូដនេះក្នុង Remark (ស្រេចចិត្ត) ដើម្បី Auto-Unlock លឿនបំផុត"
                    >
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                      <span>Auto-Unlock: {refCode}</span>
                      <Copy className="h-3 w-3" />
                      {copiedRef && <span>✓</span>}
                    </button>
                  )}
                  <span className="rounded-full bg-gradient-to-r from-[#2563eb] to-[#f43f5e] px-3 py-0.5 font-extrabold text-white">
                    {selectedPlan.name} • ${selectedPlan.priceMonthly}.00 / 30 ថ្ងៃ
                  </span>
                </div>
              </div>

              {/* Centered Bakong KHQR Checkout Card (Auto-Unlock Mode) */}
              <div className="mx-auto max-w-md">
                  {/* Authentic Vertical Bakong KHQR Card (Red Theme) */}
                  <div className="mx-auto flex w-full max-w-[316px] flex-col overflow-hidden rounded-[26px] border border-slate-200 bg-white text-slate-900 shadow-xl shadow-slate-950/10">
                    {/* Official KHQR Red Header with angled corner */}
                    <div className="relative flex items-center justify-between bg-gradient-to-r from-[#d91c27] to-[#ef2b37] px-5 py-3.5 text-white">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-lg font-black tracking-widest">KHQR</span>
                        <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[9.5px] font-extrabold tracking-wider">
                          BAKONG
                        </span>
                      </div>
                      <span className="rounded-full bg-black/20 px-2 py-0.5 text-[9.5px] font-bold">
                        USD
                      </span>
                      <div
                        aria-hidden="true"
                        className="absolute right-0 -bottom-2 h-4 w-4 rotate-45 bg-white"
                      />
                    </div>

                    {/* Merchant & Amount with ticket notches */}
                    <div className="relative border-b-2 border-dashed border-slate-200 px-5 pt-4 pb-3.5 text-left">
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-2.5 -left-2.5 h-5 w-5 rounded-full bg-slate-950/90"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -right-2.5 -bottom-2.5 h-5 w-5 rounded-full bg-slate-950/90"
                      />
                      <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                        ឈ្មោះគណនីទទួលប្រាក់
                      </div>
                      <div className="mt-0.5 text-sm font-black tracking-wide text-slate-900">
                        {khqrMerchantName}
                      </div>
                      <div className="font-display mt-1 flex items-baseline gap-1.5 text-3xl font-black text-[#e1232e] tabular-nums">
                        <span>${selectedPlan.priceMonthly}.00</span>
                        <span className="text-xs font-extrabold text-slate-400">USD</span>
                      </div>
                    </div>

                    {/* Vertical QR Body + Expiration Countdown */}
                    <div className="flex flex-col items-center justify-center px-5 pt-4 pb-5">
                      {dynamicQrDataUrl ? (
                        <div className="relative isolate w-full max-w-[244px] overflow-hidden rounded-xl border border-slate-100" style={{ backgroundColor: qrColor }}>
                          <img
                            src={dynamicQrDataUrl}
                            alt={`Dynamic Bakong KHQR $${selectedPlan.priceMonthly}`}
                            className={`aspect-square w-full object-contain mix-blend-screen [image-rendering:pixelated] ${
                              qrSecondsLeft <= 0 ? 'opacity-25 blur-[2px]' : ''
                            }`}
                          />
                          {qrSecondsLeft <= 0 && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-white/80 p-3 text-center">
                              <span className="text-xs font-extrabold text-rose-600">
                                QR Code ផុតកំណត់ហើយ!
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setDynamicQrDataUrl('');
                                  setQrSecondsLeft(300);
                                  setQrRefreshNonce((n) => n + 1);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#e1232e] px-3.5 py-2 text-[11px] font-extrabold text-white shadow hover:brightness-110"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                                <span>បង្កើត QR ថ្មី</span>
                              </button>
                            </div>
                          )}
                        </div>
                      ) : !qrImgFailed && selectedPlan.khqrImage ? (
                        <img
                          src={selectedPlan.khqrImage}
                          alt={`KHQR Bakong SET ROSA $${selectedPlan.priceMonthly}`}
                          onError={() => setQrImgFailed(true)}
                          className="h-44 w-44 rounded-xl object-contain"
                        />
                      ) : (
                        <div className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-rose-200 bg-rose-50/70 p-4 text-center">
                          <Loader2 className="h-8 w-8 animate-spin text-[#e1232e]" />
                          <span className="text-xs font-extrabold text-slate-800">
                            កំពុងបង្កើត Bakong KHQR...
                          </span>
                        </div>
                      )}

                      {dynamicQrDataUrl && qrSecondsLeft > 0 && (
                        <fieldset className="mt-3 rounded-2xl bg-slate-50 px-3 pb-2">
                          <legend className="mx-auto text-xs font-bold text-slate-600">ពណ៌ QR</legend>
                          <div className="flex justify-center gap-1">
                            {[
                              ['#b91c1c', 'ក្រហម'],
                              ['#111827', 'ខ្មៅ'],
                              ['#1e40af', 'ខៀវ'],
                              ['#065f46', 'បៃតង'],
                              ['#5b21b6', 'ស្វាយ'],
                            ].map(([color, label]) => (
                              <button
                                type="button"
                                key={color}
                                title={label}
                                aria-label={label}
                                aria-pressed={qrColor === color}
                                onClick={() => setQrColor(color)}
                                className="grid size-10 place-items-center rounded-full"
                              >
                                <span
                                  style={{ backgroundColor: color }}
                                  className="grid size-7 place-items-center rounded-full font-bold text-white ring-offset-2 ring-offset-slate-50 in-aria-pressed:ring-2 in-aria-pressed:ring-slate-500"
                                >
                                  {qrColor === color && '✓'}
                                </span>
                              </button>
                            ))}
                          </div>
                        </fieldset>
                      )}

                      {/* QR Expiration Countdown Pill */}
                      {dynamicQrDataUrl && (
                        <div
                          className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold tabular-nums ${
                            qrSecondsLeft <= 0
                              ? 'bg-rose-100 text-rose-600'
                              : qrSecondsLeft <= 60
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          <span>
                            {qrSecondsLeft > 0
                              ? `ផុតកំណត់ក្នុង ${String(Math.floor(qrSecondsLeft / 60)).padStart(2, '0')}:${String(qrSecondsLeft % 60).padStart(2, '0')}`
                              : 'QR ផុតកំណត់ — ចុចបង្កើតថ្មី'}
                          </span>
                        </div>
                      )}

                      {refCode && (
                        <button
                          type="button"
                          disabled={verifyingBakong || qrSecondsLeft <= 0}
                          onClick={async () => {
                            if (!user?.token) return;
                            setVerifyingBakong(true);
                            try {
                              const r = await fetch('/api/payment/verify-bakong', {
                                method: 'POST',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${user.token}`,
                                },
                                body: JSON.stringify({ refCode }),
                              });
                              const d = (await r.json()) as {
                                ok?: boolean;
                                paid?: boolean;
                                user?: AuthUser;
                                error?: string;
                              };
                              if (d.ok && d.paid && d.user) {
                                setAutoUnlocked(true);
                                onUserUpdated(d.user);
                                onNotify(`🎉 ទូទាត់ KHQR ជោគជ័យ! បានដោះសោ ${selectedPlan.name} ហើយ!`);
                              } else if (d.error) {
                                onNotify('កំពុងរង់ចាំសញ្ញាពី ABA/Bakong — ពេលបាញ់រួចនឹងដោះសោអូតូ!');
                              } else {
                                onNotify('មិនទាន់ឃើញការទូទាត់ចូលទេ — សូមស្កេនបាញ់លុយរួចសាកម្ដងទៀត។');
                              }
                            } finally {
                              setVerifyingBakong(false);
                            }
                          }}
                          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#d91c27] to-[#ef2b37] py-3 text-xs font-extrabold text-white shadow-md shadow-rose-600/25 transition hover:brightness-110 disabled:opacity-60"
                        >
                          {verifyingBakong ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          <span>ខ្ញុំបានស្កេនទូទាត់រួច (ពិនិត្យភ្លាម)</span>
                        </button>
                      )}
                      <div className="mt-2.5 flex flex-wrap justify-center gap-1 text-[9.5px] font-bold text-slate-500">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">ABA</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">ACLEDA</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">Wing</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">Bakong</span>
                      </div>
                    </div>
                  </div>
              </div>

              {/* Live Auto-Unlock Waiting Indicator */}
              <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.08] px-4 py-3 text-center text-xs font-semibold text-emerald-300">
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-400" />
                <span>
                  កំពុងរង់ចាំការទូទាត់តាម Bakong KHQR... ពេលបាញ់លុយរួច ប្រព័ន្ធនឹងដោះសោអូតូភ្លាម ⚡
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
