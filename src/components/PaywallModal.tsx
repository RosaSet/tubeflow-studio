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
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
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

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {PLAN_TIERS.map((plan) => {
        const isCurrent = currentTier === plan.id;
        const isRecommended = highlightTier === plan.id;

        return (
          <div
            key={plan.id}
            className={`flex flex-col overflow-hidden rounded-2xl border bg-[#151e2e] text-slate-100 shadow-xl transition ${
              isRecommended
                ? 'border-blue-400 ring-2 ring-blue-500/40'
                : 'border-white/10 hover:border-white/20'
            }`}
          >
            {/* Top Colored Header Banner (matching reference image: Silver / Lime Green / Cyan) */}
            <div className={`${plan.headerBg} px-4 py-3.5 text-center`}>
              <h3 className={`font-display text-lg font-extrabold tracking-tight ${plan.headerText}`}>
                {plan.name}
              </h3>
            </div>

            {/* Price Header */}
            <div className="px-4 pt-5 pb-4 text-center">
              <div className="font-display text-2xl font-extrabold text-white">{plan.priceLabel}</div>
              {plan.includesPrevLabel && (
                <>
                  <p className="mt-1 text-[11px] font-medium text-slate-300/90">
                    {plan.includesPrevLabel}
                  </p>
                  <div className="mt-3 flex items-center justify-center border-y border-white/[0.06] bg-white/[0.03] py-1.5">
                    <Plus className="h-3.5 w-3.5 text-sky-400" />
                  </div>
                </>
              )}
            </div>

            {/* Striped Feature Rows */}
            <div className="flex-1 divide-y divide-white/[0.05] text-xs">
              {plan.features.map((feat, idx) => (
                <div
                  key={`${plan.id}-${idx}`}
                  className={`px-4 py-2.5 ${idx % 2 === 0 ? 'bg-white/[0.02]' : 'bg-transparent'}`}
                >
                  <div className="flex items-center gap-2.5">
                    {renderPlanRowIcon(feat.icon)}
                    <span className="text-slate-200">
                      {feat.icon === 'fb' || feat.icon === 'page' ? (
                        <>
                          <strong className="font-bold text-amber-400">{feat.highlight}</strong>{' '}
                          {feat.text}
                        </>
                      ) : (
                        <>
                          {feat.text}{' '}
                          {feat.highlight && (
                            <strong className="font-bold text-amber-400">{feat.highlight}</strong>
                          )}
                        </>
                      )}
                    </span>
                  </div>

                  {feat.subItems && (
                    <ul className="mt-2 space-y-1.5 pl-6 text-[11.5px]">
                      {feat.subItems.map((sub) => (
                        <li key={sub} className="flex items-center gap-2 text-slate-300">
                          <Check className="h-3 w-3 shrink-0 text-emerald-400" />
                          <span>{sub}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            {/* Bottom Centered Subscribe Button */}
            <div className="p-5 pt-4 text-center">
              <button
                type="button"
                disabled={isCurrent}
                onClick={() => onSelectPlan(plan)}
                className={`inline-flex min-w-[140px] items-center justify-center rounded-xl px-6 py-2.5 text-xs font-extrabold transition ${
                  isCurrent
                    ? 'cursor-default bg-emerald-600/25 text-emerald-300 ring-1 ring-emerald-500/40'
                    : 'bg-[#5c78c8] text-white shadow-md shadow-blue-950/50 hover:bg-[#4e6bc0] active:scale-95'
                }`}
              >
                {isCurrent ? 'កំពុងប្រើកញ្ចប់នេះ ✓' : 'ជ្រើសរើសកញ្ចប់'}
              </button>
            </div>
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
  const [note, setNote] = useState('');
  const [slipDataUrl, setSlipDataUrl] = useState('');
  const [slipName, setSlipName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [qrImgFailed, setQrImgFailed] = useState(false);

  React.useEffect(() => {
    if (open) {
      setSelectedPlan(initialPlan || null);
      setSubmitted(false);
    }
  }, [open, initialPlan]);

  if (!open) return null;

  const handleSelectPlan = (plan: PlanTierDef) => {
    if (!user) {
      onClose();
      onRequireLogin();
      onNotify('សូមចូលគណនី ឬបង្កើតគណនីជាមុនសិន ដើម្បីទូទាត់បើកសិទ្ធិ!');
      return;
    }
    setSelectedPlan(plan);
    setSubmitted(false);
  };

  const handleUploadSlip = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('សូមជ្រើសរើសរូបភាពវិក្កយបត្រ (.jpg / .png)!');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSlipDataUrl(reader.result);
        setSlipName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.token || !selectedPlan) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/payment/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          planName: selectedPlan.name,
          amount: `$${selectedPlan.priceMonthly}`,
          durationDays: 30,
          note: note.trim(),
          slipDataUrl,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; user?: AuthUser; error?: string };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'មិនអាចផ្ញើវិក្កយបត្របានទេ។');
        return;
      }
      if (data.user) {
        onUserUpdated(data.user);
      }
      setSubmitted(true);
      onNotify('បានផ្ញើវិក្កយបត្រជោគជ័យ! Admin នឹងពិនិត្យ និងបើកសិទ្ធិជូនភ្លាមៗ។');
    } catch {
      onNotify('មានបញ្ហាការតភ្ជាប់ សូមព្យាយាមម្ដងទៀត។');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/85 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-up flex max-h-[95dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[28px] border border-white/15 bg-[#0b1020] text-white shadow-2xl sm:rounded-[26px]">
        <div className="flex justify-center pt-2 pb-0.5 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-slate-600" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] to-[#f43f5e] text-white shadow-md">
              {selectedPlan ? <QrCode className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-white sm:text-lg">
                {selectedPlan
                  ? `ទូទាត់តាម ABA KHQR — ${selectedPlan.name} (${selectedPlan.priceLabel})`
                  : 'ជ្រើសរើសកញ្ចប់សេវាកម្ម ដើម្បីបើកមុខងារ'}
              </h2>
              <p className="text-xs text-slate-400">
                {selectedPlan
                  ? 'ស្កេន KHQR បាញ់លុយ រួច Upload វិក្កយបត្រដើម្បីឱ្យ Admin បើកសិទ្ធិភ្លាម'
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
          ) : submitted ? (
            <div className="space-y-4 py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="font-display text-xl font-extrabold">បានផ្ញើវិក្កយបត្រជោគជ័យ!</h3>
              <p className="mx-auto max-w-md text-xs text-slate-400">
                Admin កំពុងពិនិត្យវិក្កយបត្រកញ្ចប់ <strong className="text-white">{selectedPlan.name}</strong> (
                {selectedPlan.priceLabel}) របស់អ្នក។ ពេល Admin ចុចអនុម័ត មុខងារក្នុងកញ្ចប់{' '}
                {selectedPlan.name} នឹងបើកដំណើរការភ្លាម!
              </p>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-gradient-to-r from-[#2563eb] to-[#f43f5e] px-6 py-2.5 text-xs font-bold text-white"
              >
                យល់ព្រម
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitPayment} className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Left: ABA KHQR Card */}
              <div className="flex flex-col items-center justify-center rounded-2xl border border-blue-500/25 bg-gradient-to-br from-[#0a1638] via-[#13255c] to-[#1e1b4b] p-5 text-center text-white">
                <div className="mb-3 flex items-center gap-2">
                  <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-extrabold tracking-wider">
                    KHQR
                  </span>
                  <span className="text-xs font-bold text-blue-100">ABA BANK • SET ROSA</span>
                </div>

                {!qrImgFailed ? (
                  <img
                    src="/aba-khqr.png"
                    alt="ABA KHQR SET ROSA"
                    onError={() => setQrImgFailed(true)}
                    className="h-52 w-52 rounded-2xl bg-white object-contain p-2 shadow-xl"
                  />
                ) : (
                  <div className="flex h-48 w-full max-w-[230px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
                    <QrCode className="h-14 w-14 text-sky-300" />
                    <div className="text-sm font-extrabold">ABA Bank • SET ROSA</div>
                    <div className="font-mono text-xs text-blue-100">016 607 801 (USD)</div>
                    <div className="text-[11px] text-blue-200/80">
                      ទូទាត់តាម ABA Mobile រួច Upload វិក្កយបត្រខាងស្ដាំ
                    </div>
                  </div>
                )}

                <div className="mt-3 text-xs text-blue-100">
                  ចំនួនទឹកប្រាក់៖ <strong className="text-base text-white">${selectedPlan.priceMonthly}</strong> (30 ថ្ងៃ)
                </div>
              </div>

              {/* Right: Upload Payment Slip */}
              <div className="space-y-3.5">
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  className="text-xs font-semibold text-sky-400 hover:underline"
                >
                  ← ត្រឡប់ទៅជ្រើសកញ្ចប់ផ្សេង
                </button>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-300">
                    ១. Upload រូបវិក្កយបត្របាញ់លុយ (ABA Slip)
                  </label>
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-blue-500/35 bg-blue-500/[0.08] p-4 text-center transition hover:bg-blue-500/15">
                    {slipDataUrl ? (
                      <img src={slipDataUrl} alt="Payment Slip" className="max-h-36 rounded-xl object-contain" />
                    ) : (
                      <>
                        <Upload className="h-6 w-6 text-sky-400" />
                        <span className="text-xs font-bold text-sky-300">
                          ចុចជ្រើសរូបវិក្កយបត្រ (.jpg / .png)
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadSlip(e.target.files?.[0])}
                    />
                  </label>
                  {slipName && <p className="mt-1 text-[11px] text-emerald-400">បានជ្រើស៖ {slipName}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-300">
                    ២. លេខទូរស័ព្ទ / Telegram របស់អ្នក (ស្រេចចិត្ត)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="ឧ. 088 xxx xxxx ឬ @username"
                    className="w-full rounded-xl border border-white/15 bg-[#151e2e] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563eb] via-[#4f46e5] to-[#f43f5e] py-3 text-xs font-extrabold text-white shadow-lg shadow-blue-600/30 hover:brightness-110 disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  <span>ផ្ញើវិក្កយបត្រស្នើបើកកញ្ចប់ {selectedPlan.name}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
