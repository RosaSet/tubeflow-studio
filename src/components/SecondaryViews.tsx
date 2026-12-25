import {PLAN_TIERS} from '../data/plansData';
import React, { useState } from 'react';
import { Activity, ArrowUpRight, Mail, Send, Users } from 'lucide-react';
import type { AuthUser } from '../types';
import type { PlanTierDef } from '../data/plansData';
import { PlanTierCards } from './PaywallModal';

interface PricingViewProps {
  user: AuthUser | null;
  onSelectPlan: (plan: PlanTierDef) => void;
}

export const PricingView: React.FC<PricingViewProps> = ({ user, onSelectPlan }) => {
  return (
    <div className="tf-page animate-fade-up space-y-6">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1877F2]/25 bg-[#1877F2]/10 px-3.5 py-1 text-xs font-bold text-[#1877F2] dark:text-blue-300">
          តម្លៃសមរម្យ • បើកមុខងារតាមកញ្ចប់
        </span>
        <h1 className="font-display mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          ជ្រើសរើសកញ្ចប់សេវាកម្ម TubeFlow
        </h1>
        <p className="mx-auto mt-1.5 max-w-lg text-xs text-slate-500 sm:text-sm dark:text-slate-400">
          {PLAN_TIERS.map(p=>p.name+' '+p.priceLabel).join(' / ')} — បើកសិទ្ធិប្រើប្រាស់មុខងារតាមកញ្ចប់ភ្លាមៗ
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          <span className="rounded-full bg-slate-100 px-3 py-1 dark:bg-white/5">✓ Meta Official API</span>
          <span className="rounded-full bg-slate-100 px-3 py-1 dark:bg-white/5">✓ ទូទាត់ Bakong KHQR ភ្លាមៗ</span>
          <span className="rounded-full bg-slate-100 px-3 py-1 dark:bg-white/5">✓ ជំនួយបច្ចេកទេស ២៤/៧</span>
        </div>
      </div>

      <PlanTierCards user={user} onSelectPlan={onSelectPlan} />

      {/* Clean SaaS Pricing FAQ Strip */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 dark:border-white/10 dark:bg-[#0d1424]">
        <h2 className="font-display mb-4 text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
          សំណួរដែលសួរញឹកញាប់ (FAQ)
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="text-xs font-extrabold text-[#1877F2]">តើបង់ប្រាក់ហើយបើកសិទ្ធិភ្លាមទេ?</div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              បាទ/ចាស! ស្កេន Bakong KHQR រួចប្រព័ន្ធនឹងបើកសិទ្ធិប្រើប្រាស់កញ្ចប់របស់អ្នកដោយស្វ័យប្រវត្តិភ្លាមៗ។
            </p>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="text-xs font-extrabold text-[#1877F2]">តើអាចប្រើលើទូរស័ព្ទបានទេ?</div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              ប្រើបាន ១០០% ទាំងលើទូរស័ព្ទ (iPhone / Android) និងកុំព្យូទ័រ ដោយមិនចាំបាច់ដំឡើងកម្មវិធីបន្ថែម។
            </p>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="text-xs font-extrabold text-[#1877F2]">តើមានប្រព័ន្ធណែនាំមិត្តភក្ដិទេ?</div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              មាន! ចែករំលែកកូដណែនាំរបស់អ្នក — ពេលមិត្តភក្ដិទិញកញ្ចប់ អ្នកទទួលបានថ្ងៃប្រើបន្ថែម +7 ថ្ងៃ Free ភ្លាមៗ។
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ContactViewProps {
  onNotify: (msg: string) => void;
}

export const ContactView: React.FC<ContactViewProps> = ({ onNotify }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  return (
    <div className="tf-page animate-fade-up space-y-6">
      <div>
        <span className="inline-block rounded-full border border-[#1877F2]/25 bg-[#1877F2]/10 px-3 py-1 text-xs font-bold text-[#1877F2] dark:text-blue-300">
          ជំនួយបច្ចេកទេស 24/7
        </span>
        <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          ទំនាក់ទំនងក្រុមការងារ
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          មានសំណួរអំពីការភ្ជាប់ផេក ការផុស Post PE ឬកញ្ចប់សេវាកម្ម? ផ្ញើសារមកពួកយើងបានគ្រប់ពេល។
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onNotify('បានផ្ញើសារជោគជ័យ! ក្រុមការងារនឹងឆ្លើយតបវិញក្នុងពេលឆាប់ៗ។');
            setName('');
            setEmail('');
            setMessage('');
          }}
          className="space-y-4 rounded-[24px] border border-slate-900/10 bg-white/85 p-5 shadow-sm backdrop-blur-xl sm:p-6 dark:border-white/10 dark:bg-[#0e1526]/85"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">ឈ្មោះរបស់អ្នក</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ឈ្មោះពេញ..."
                className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 dark:border-white/10 dark:bg-[#090d19]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">អ៊ីមែល</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 dark:border-white/10 dark:bg-[#090d19]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">សាររបស់អ្នក</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="សូមសរសេរសំណួរ ឬបញ្ហាដែលអ្នកត្រូវការជំនួយ..."
              className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 dark:border-white/10 dark:bg-[#090d19]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-[#166fe5]"
          >
            <Send className="h-4 w-4" />
            <span>ផ្ញើសារឥឡូវ</span>
          </button>
        </form>

        <div className="space-y-3 rounded-[24px] border border-slate-900/10 bg-white/85 p-5 shadow-sm backdrop-blur-xl sm:p-6 dark:border-white/10 dark:bg-[#0e1526]/85">
          <h3 className="font-display text-lg font-extrabold">បណ្ដាញទំនាក់ទំនងផ្ទាល់</h3>
          <div className="space-y-2.5">
            <a
              href="https://t.me/set_rosa"
              target="_blank"
              rel="noreferrer"
              className="group flex items-center justify-between gap-3 rounded-2xl border border-sky-500/25 bg-sky-500/[0.06] p-3 transition hover:border-sky-500/60 hover:bg-sky-500/10"
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src="/telegram-icon.png"
                  alt="Telegram"
                  className="h-10 w-10 shrink-0 rounded-xl object-contain shadow-sm"
                />
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">ឆាតជាមួយ Admin Support</div>
                  <div className="truncate text-xs text-slate-500 dark:text-slate-400">@set_rosa • ឆ្លើយតបលឿន ២៤/៧</div>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-sky-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition group-hover:brightness-110">
                <span>ឆាតឥឡូវ</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>

            <a
              href="https://t.me/tubeflow_post"
              target="_blank"
              rel="noreferrer"
              className="group flex items-center justify-between gap-3 rounded-2xl border border-cyan-500/25 bg-cyan-500/[0.06] p-3 transition hover:border-cyan-500/60 hover:bg-cyan-500/10"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative h-10 w-10 shrink-0">
                  <img
                    src="/telegram-icon.png"
                    alt="Telegram Group"
                    className="h-10 w-10 rounded-xl object-contain shadow-sm"
                  />
                  <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white dark:ring-[#0e1526]">
                    <Users className="h-2.5 w-2.5" />
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">ក្រុម Telegram TubeFlow</div>
                  <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                    t.me/tubeflow_post • ព័ត៌មាន &amp; គន្លឹះប្រើប្រាស់
                  </div>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-cyan-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition group-hover:brightness-110">
                <span>ចូលក្រុម</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>

            <a
              href="mailto:support@tubeflow.space"
              className="flex items-center gap-3 rounded-2xl border border-slate-900/10 bg-slate-50/80 p-3 transition hover:border-violet-500/40 dark:border-white/10 dark:bg-white/[0.03]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                <Mail className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold">អ៊ីមែលជំនួយ</div>
                <div className="truncate text-xs text-slate-500 dark:text-slate-400">support@tubeflow.space</div>
              </div>
            </a>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-900/10 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                <Activity className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold">ស្ថានភាពប្រព័ន្ធ</div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-500 font-semibold">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  <span>99.98% ដំណើរការល្អប្រសើរ</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
