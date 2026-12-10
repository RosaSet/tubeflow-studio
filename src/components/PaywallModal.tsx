import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Lock,
  QrCode,
  Upload,
  X,
} from 'lucide-react';
import type { AuthUser } from '../types';

interface PaywallModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
  lockedFeatureName?: string;
  onRequireLogin: () => void;
  onUserUpdated: (user: AuthUser) => void;
  onNotify: (msg: string) => void;
}

interface PlanOption {
  id: string;
  name: string;
  desc: string;
  monthlyPrice: string;
  yearlyPrice: string;
  featured?: boolean;
  features: string[];
}

const PLANS: PlanOption[] = [
  {
    id: 'starter',
    name: 'Starter',
    desc: 'សម្រាប់អ្នកគ្រប់គ្រងផេកតិច',
    monthlyPrice: '$9',
    yearlyPrice: '$84',
    features: [
      'ភ្ជាប់បានដល់ ៥ ផេក Facebook',
      'ផុស Post PE (Video + Image)',
      'កំណត់ម៉ោងផុសបាន ៥០ ផុស / ខែ',
      'ទាញវីដេអូ & Auto Caption',
    ],
  },
  {
    id: 'pro',
    name: 'Pro Studio',
    desc: 'ពេញនិយមសម្រាប់ផុសប្រចាំថ្ងៃ',
    monthlyPrice: '$24',
    yearlyPrice: '$216',
    featured: true,
    features: [
      'ភ្ជាប់បានដល់ ៣០ ផេក Facebook',
      'ផុស Post PE & កំណត់ម៉ោងគ្មានដែនកំណត់',
      'Auto Reply Comment គ្មានដែនកំណត់',
      'ទាញវីដេអូ HD ល្បឿនលឿនអាទិភាព',
    ],
  },
  {
    id: 'agency',
    name: 'Agency Max',
    desc: 'សម្រាប់ក្រុមការងារ និងផេកច្រើន',
    monthlyPrice: '$59',
    yearlyPrice: '$528',
    features: [
      'ភ្ជាប់ផេក Facebook គ្មានដែនកំណត់',
      'ផុសច្រើនផេកព្រមគ្នា និងលុបផុសរហ័ស',
      'ជំនួយបច្ចេកទេសផ្ទាល់តាម Telegram',
      'អាទិភាពមុខងារថ្មីៗទាំងអស់',
    ],
  },
];

export const PaywallModal: React.FC<PaywallModalProps> = ({
  open,
  onClose,
  user,
  lockedFeatureName,
  onRequireLogin,
  onUserUpdated,
  onNotify,
}) => {
  const [yearly, setYearly] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanOption | null>(null);
  const [note, setNote] = useState('');
  const [slipDataUrl, setSlipDataUrl] = useState('');
  const [slipName, setSlipName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [qrImgFailed, setQrImgFailed] = useState(false);

  if (!open) return null;

  const handleSelectPlan = (plan: PlanOption) => {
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
      const amount = yearly ? selectedPlan.yearlyPrice : selectedPlan.monthlyPrice;
      const durationDays = yearly ? 365 : 30;
      const res = await fetch('/api/payment/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          planName: selectedPlan.name,
          amount,
          durationDays,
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
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-up flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[28px] border border-slate-900/15 bg-white shadow-2xl sm:rounded-[26px] dark:border-white/15 dark:bg-[#0d1221]">
        <div className="flex justify-center pt-2 pb-0.5 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-900/10 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] to-[#f43f5e] text-white shadow-md">
              {selectedPlan ? <QrCode className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                {selectedPlan
                  ? `ទូទាត់តាម ABA KHQR — ${selectedPlan.name}`
                  : 'សូមជ្រើសរើសកញ្ចប់ ដើម្បីបើកសិទ្ធិប្រើប្រាស់'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedPlan
                  ? 'ស្កេន KHQR បាញ់លុយ រួច Upload វិក្កយបត្រដើម្បីឱ្យ Admin បើកសិទ្ធិភ្លាម'
                  : lockedFeatureName
                  ? `មុខងារ "${lockedFeatureName}" ត្រូវបានចាក់សោសម្រាប់គណនីមិនទាន់ទូទាត់`
                  : 'គណនីរបស់អ្នកមិនទាន់បានទូទាត់នៅឡើយទេ — ទូទាត់ម្ដង បើកប្រើបានគ្រប់មុខងារ'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-900/10 text-slate-500 hover:bg-slate-100 dark:border-white/15 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {user?.paymentStatus === 'pending' && !selectedPlan && (
            <div className="mb-4 flex items-center gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300">
              <Clock className="h-5 w-5 shrink-0" />
              <div>
                <strong className="block font-bold">វិក្កយបត្ររបស់អ្នកកំពុងរង់ចាំ Admin ពិនិត្យ...</strong>
                <span>ពេល Admin អនុម័ត សោ 🔒 ទាំងអស់នឹងដោះចេញដោយស្វ័យប្រវត្តិ!</span>
              </div>
            </div>
          )}

          {!selectedPlan ? (
            <div className="space-y-5">
              {/* Billing Toggle */}
              <div className="flex justify-center">
                <div className="inline-flex gap-1 rounded-full border border-slate-900/10 bg-slate-100 p-1 dark:border-white/10 dark:bg-white/[0.04]">
                  <button
                    type="button"
                    onClick={() => setYearly(false)}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                      !yearly ? 'bg-gradient-to-r from-[#2563eb] to-[#f43f5e] text-white' : 'text-slate-500'
                    }`}
                  >
                    ប្រចាំខែ (30 ថ្ងៃ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setYearly(true)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                      yearly ? 'bg-gradient-to-r from-[#2563eb] to-[#f43f5e] text-white' : 'text-slate-500'
                    }`}
                  >
                    <span>ប្រចាំឆ្នាំ (365 ថ្ងៃ)</span>
                    <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                      -25%
                    </span>
                  </button>
                </div>
              </div>

              {/* 3 Plans Grid */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {PLANS.map((plan) => (
                  <div
                    key={plan.id}
                    className={`relative flex flex-col justify-between rounded-2xl border p-5 ${
                      plan.featured
                        ? 'border-blue-500 bg-blue-500/[0.06] shadow-lg shadow-blue-500/15 dark:bg-blue-500/10'
                        : 'border-slate-900/10 bg-slate-50/70 dark:border-white/10 dark:bg-white/[0.03]'
                    }`}
                  >
                    {plan.featured && (
                      <span className="absolute -top-2.5 right-4 rounded-full bg-gradient-to-r from-[#2563eb] to-[#f43f5e] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                        ពេញនិយម
                      </span>
                    )}
                    <div>
                      <h3 className="font-display text-lg font-extrabold">{plan.name}</h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{plan.desc}</p>
                      <div className="my-4 flex items-baseline gap-1">
                        <span className="font-display text-3xl font-extrabold">
                          {yearly ? plan.yearlyPrice : plan.monthlyPrice}
                        </span>
                        <span className="text-xs text-slate-500">/ {yearly ? 'ឆ្នាំ' : 'ខែ'}</span>
                      </div>
                      <ul className="mb-5 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectPlan(plan)}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                        plan.featured
                          ? 'bg-gradient-to-r from-[#2563eb] via-[#4f46e5] to-[#f43f5e] text-white shadow-md shadow-blue-600/25 hover:brightness-110'
                          : 'border border-slate-900/15 bg-white text-slate-800 hover:border-blue-500 dark:border-white/15 dark:bg-white/[0.06] dark:text-white'
                      }`}
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>ទូទាត់តាម ABA KHQR</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : submitted ? (
            <div className="space-y-4 py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="font-display text-xl font-extrabold">បានផ្ញើវិក្កយបត្រជោគជ័យ!</h3>
              <p className="mx-auto max-w-md text-xs text-slate-500 dark:text-slate-400">
                Admin កំពុងពិនិត្យវិក្កយបត្រកញ្ចប់ <strong>{selectedPlan.name}</strong> (
                {yearly ? selectedPlan.yearlyPrice : selectedPlan.monthlyPrice}) របស់អ្នក។ ពេល Admin ចុចអនុម័ត
                គ្រប់មុខងារផុស Post PE នឹងបើកដំណើរការភ្លាម!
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
                      ទូទាត់តាម ABA Mobile ឬ KHQR រួច Upload វិក្កយបត្រខាងស្ដាំ
                    </div>
                  </div>
                )}

                <div className="mt-3 text-xs text-blue-100">
                  ចំនួនទឹកប្រាក់៖{' '}
                  <strong className="text-base text-white">
                    {yearly ? selectedPlan.yearlyPrice : selectedPlan.monthlyPrice}
                  </strong>{' '}
                  ({yearly ? '1 ឆ្នាំ' : '30 ថ្ងៃ'})
                </div>
              </div>

              {/* Right: Upload Payment Slip */}
              <div className="space-y-3.5">
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  className="text-xs font-semibold text-blue-500 hover:underline"
                >
                  ← ត្រឡប់ទៅជ្រើសកញ្ចប់ផ្សេង
                </button>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">
                    ១. Upload រូបវិក្កយបត្របាញ់លុយ (ABA Slip)
                  </label>
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-blue-500/35 bg-blue-500/[0.05] p-4 text-center transition hover:bg-blue-500/10">
                    {slipDataUrl ? (
                      <img
                        src={slipDataUrl}
                        alt="Payment Slip"
                        className="max-h-36 rounded-xl object-contain"
                      />
                    ) : (
                      <>
                        <Upload className="h-6 w-6 text-blue-500" />
                        <span className="text-xs font-bold text-blue-600 dark:text-blue-300">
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
                  {slipName && <p className="mt-1 text-[11px] text-emerald-500">បានជ្រើស៖ {slipName}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">
                    ២. លេខទូរស័ព្ទ / Telegram របស់អ្នក (ស្រេចចិត្ត)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="ឧ. 088 xxx xxxx ឬ @username"
                    className="w-full rounded-xl border border-slate-900/15 bg-slate-100 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#070913]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563eb] via-[#4f46e5] to-[#f43f5e] py-3 text-xs font-extrabold text-white shadow-lg shadow-blue-600/30 hover:brightness-110 disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  <span>ផ្ញើវិក្កយបត្រស្នើបើកសិទ្ធិប្រើប្រាស់</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
