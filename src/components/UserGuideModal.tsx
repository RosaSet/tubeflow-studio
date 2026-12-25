import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CreditCard,
  Facebook,
  History,
  Layers,
  MessageCircleReply,
  Sparkles,
  X,
} from 'lucide-react';

interface UserGuideModalProps {
  open: boolean;
  onClose: () => void;
  onStartPostPE: () => void;
  onConnectFb: () => void;
  onOpenPricing: () => void;
}

const GUIDE_STEPS = [
  {
    step: 'ជំហានទី ១',
    title: 'បង្កើតគណនី & បើកកញ្ចប់សេវាកម្ម ($3 / $4 / $5)',
    icon: CreditCard,
    tone: 'from-blue-600 to-indigo-600',
    points: [
      'ចុះឈ្មោះដោយប្រើ Email ពិតរបស់អ្នក (ងាយស្រួលទទួលវិក្កយបត្រ និងកូដ OTP ពេលភ្លេចពាក្យសម្ងាត់)។',
      'ជ្រើសកញ្ចប់ Standard ($3), Advance ($4) ឬ Professional ($5) ហើយទូទាត់តាម ABA Pay ឬ Bakong KHQR។',
      'ប្រព័ន្ធនឹងដោះសោមុខងារដោយស្វ័យប្រវត្តិភ្លាមៗក្រោយទូទាត់ជោគជ័យ!',
    ],
  },
  {
    step: 'ជំហានទី ២',
    title: 'ភ្ជាប់គណនី Facebook & ជ្រើសរើសផេក',
    icon: Facebook,
    tone: 'from-[#1877F2] to-sky-500',
    points: [
      'ចុចប៊ូតុង «ភ្ជាប់គណនី Facebook» រួចអនុញ្ញាតសិទ្ធិផេកដែលអ្នកចង់គ្រប់គ្រង។',
      'អ្នកអាចចុច «+ បន្ថែមគណនី Facebook ថ្មី» ដើម្បីភ្ជាប់គណនីច្រើន (ឬចែកគ្នាប្រើជាមួយមិត្តភក្តិក្នុងក្រុម)។',
      'គ្រប់ផេកដែលបានភ្ជាប់នឹងរក្សាទុកជាប់លើ Server ទោះ Refresh ឬប្តូរទូរស័ព្ទក៏មិនបាត់ដែរ។',
    ],
  },
  {
    step: 'ជំហានទី ៣',
    title: 'ផុសវីដេអូ Carousel (Post PE) ក្នុង ១ ចុច',
    icon: Layers,
    tone: 'from-rose-500 to-orange-500',
    points: [
      'ចុច «បង្កើតផុស Post PE ថ្មី» → បិទភ្ជាប់លីងវីដេអូ (Facebook, TikTok, YouTube) → ចុចទាញវីដេអូ។',
      'ប្រព័ន្ធបំពេញ Card 1 ជាវីដេអូ HD + Card 2 ជារូបភាព + ប៊ូតុង Follow ផេកដោយស្វ័យប្រវត្តិ។',
      'ជ្រើស «ផុសឥឡូវ» ឬ «កំណត់ម៉ោងផុស» (+15នាទី, +1ម៉ោង, ស្អែក 9ព្រឹក...) ហើយចុចផុស!',
    ],
  },
  {
    step: 'ជំហានទី ៤',
    title: 'Auto Reply Comment + Auto Like + Auto Inbox 24/7',
    icon: MessageCircleReply,
    tone: 'from-emerald-500 to-teal-600',
    points: [
      'ចុច «ឆ្លើយតប Comment ស្វ័យប្រវត្តិ» → ជ្រើសផេក និងផុស (Content) ដែលចង់ដាក់។',
      'សរសេរសារឆ្លើយតប (ប្រើ {name} ដើម្បីហៅឈ្មោះអ្នក Comment អូតូ) និងកំណត់រយៈពេលពន្យារ (វិនាទី)។',
      'អាចធីកបើក ❤️ Auto Like និង 📩 Auto Inbox (Private Reply) ដើម្បីផ្ញើសារចូល Messenger អតិថិជនអូតូ!',
    ],
  },
  {
    step: 'ជំហានទី ៥',
    title: 'តាមដានប្រវត្តិផុស & គ្រប់គ្រងគណនី',
    icon: History,
    tone: 'from-violet-600 to-fuchsia-600',
    points: [
      'ចុច «ប្រវត្តិផុស (Post History)» ដើម្បីមើលផុសទាំងអស់ដែលបានផុស និងកំណត់ម៉ោងទុក ព្រមទាំងចុចបើកមើលលើ Facebook។',
      'ប្រសិនបើភ្លេចពាក្យសម្ងាត់ ចុច «ភ្លេចពាក្យសម្ងាត់?» ដើម្បីទទួលកូដ OTP ៦ ខ្ទង់តាម Email ផ្ទាល់។',
    ],
  },
];

export const UserGuideModal: React.FC<UserGuideModalProps> = ({
  open,
  onClose,
  onStartPostPE,
  onConnectFb,
  onOpenPricing,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);

  if (!open) return null;

  const current = GUIDE_STEPS[activeIdx];
  const Icon = current.icon;

  return (
    <div
      className="tf-overlay fixed inset-0 z-[70] flex items-end justify-center overflow-y-auto bg-slate-950/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tf-dialog tf-guide animate-fade-up relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-slate-900/15 bg-white shadow-2xl sm:rounded-[26px] dark:border-slate-400/20 dark:bg-[#0d1424]">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-600" />

        {/* Header */}
        <div className="tf-toolbar flex items-center justify-between gap-3 border-b border-slate-900/10 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-rose-500 text-white shadow-md">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                ណែនាំរបៀបប្រើប្រាស់ TubeFlow Studio
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ៥ ជំហានងាយៗសម្រាប់អតិថិជនថ្មី — ចាប់ផ្ដើមផុសក្នុង ២ នាទី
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

        {/* Step Pills */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-slate-900/10 bg-slate-50/80 px-5 py-3 dark:border-white/10 dark:bg-white/[0.02]">
          {GUIDE_STEPS.map((st, idx) => (
            <button
              key={st.step}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                activeIdx === idx
                  ? 'bg-gradient-to-r from-[#2563eb] to-[#f43f5e] text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-200/70 dark:bg-white/[0.06] dark:text-slate-300'
              }`}
            >
              {st.step}
            </button>
          ))}
        </div>

        {/* Active Step Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="rounded-2xl border border-slate-900/10 bg-slate-50/90 p-5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ${current.tone}`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <div className="text-[11px] font-extrabold text-blue-500 uppercase">{current.step}</div>
                <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                  {current.title}
                </h3>
              </div>
            </div>

            <ul className="mt-4 space-y-2.5">
              {current.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Jump Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPricing();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 px-3 py-2 text-xs font-bold hover:border-blue-500 dark:border-white/15"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                <span>មើលតម្លៃកញ្ចប់</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConnectFb();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2]/15 px-3 py-2 text-xs font-bold text-[#1877F2] dark:text-sky-300"
              >
                <Facebook className="h-3.5 w-3.5" />
                <span>ភ្ជាប់ Facebook</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartPostPE();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#f43f5e] px-3.5 py-2 text-xs font-extrabold text-white shadow"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>សាកផុស Post PE</span>
              </button>
            </div>

            {activeIdx < GUIDE_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setActiveIdx((i) => Math.min(GUIDE_STEPS.length - 1, i + 1))}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white dark:bg-white dark:text-slate-900"
              >
                ជំហានបន្ទាប់ →
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white"
              >
                យល់ព្រម &amp; ចាប់ផ្ដើម ✓
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
