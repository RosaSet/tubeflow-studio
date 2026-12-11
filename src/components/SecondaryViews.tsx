import React, { useState } from 'react';
import type { AuthUser } from '../types';
import type { PlanTierDef } from '../data/plansData';
import { PlanTierCards } from './PaywallModal';

interface PricingViewProps {
  user: AuthUser | null;
  onSelectPlan: (plan: PlanTierDef) => void;
}

export const PricingView: React.FC<PricingViewProps> = ({ user, onSelectPlan }) => {
  return (
    <div className="animate-fade-up space-y-6">
      <div className="text-center">
        <span className="inline-block rounded-full border border-blue-500/25 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-500 dark:text-blue-300">
          តម្លៃសមរម្យ • បើកមុខងារតាមកញ្ចប់
        </span>
        <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          ជ្រើសរើសកញ្ចប់សេវាកម្ម TubeFlow
        </h1>
        <p className="mx-auto mt-1 max-w-lg text-xs text-slate-500 sm:text-sm dark:text-slate-400">
          Standard ($3/ខែ) • Advance ($4/ខែ) • Professional ($5/ខែ) — បើកសិទ្ធិប្រើប្រាស់មុខងារតាមកញ្ចប់ភ្លាមៗ
        </p>
      </div>

      <PlanTierCards user={user} onSelectPlan={onSelectPlan} />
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
    <div className="animate-fade-up space-y-6">
      <div>
        <span className="inline-block rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-500 dark:text-indigo-300">
          ជំនួយបច្ចេកទេស 24/7
        </span>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight">ទំនាក់ទំនងក្រុមការងារ</h1>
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
          className="space-y-4 rounded-2xl border border-slate-900/10 bg-white/80 p-6 backdrop-blur-xl dark:border-slate-400/15 dark:bg-[#111829]/70"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">ឈ្មោះរបស់អ្នក</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ឈ្មោះពេញ..."
                className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-400/15 dark:bg-[#090d19]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">អ៊ីមែល</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-400/15 dark:bg-[#090d19]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">សាររបស់អ្នក</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="សូមសរសេរសំណួរ ឬបញ្ហាដែលអ្នកត្រូវការជំនួយ..."
              className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-400/15 dark:bg-[#090d19]"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-gradient-to-r from-[#2563eb] via-[#4f46e5] to-[#f43f5e] px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30"
          >
            ផ្ញើសារឥឡូវ
          </button>
        </form>

        <div className="space-y-4 rounded-2xl border border-slate-900/10 bg-white/80 p-6 backdrop-blur-xl dark:border-slate-400/15 dark:bg-[#111829]/70">
          <h3 className="font-display text-lg font-bold">បណ្ដាញទំនាក់ទំនងផ្ទាល់</h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-700/60">
            <a
              href="https://t.me/set_rosa"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 py-3.5 transition hover:opacity-90"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-xs font-extrabold text-blue-500">
                  TG
                </span>
                <div>
                  <div className="text-sm font-bold">ឆាតជាមួយ Admin Support</div>
                  <div className="text-xs text-slate-500">@set_rosa • ឆ្លើយតបលឿន ២៤/៧</div>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-blue-500/15 px-3 py-1 text-[11px] font-bold text-blue-500">
                ឆាតឥឡូវ →
              </span>
            </a>
            <a
              href="https://t.me/tubeflow_post"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 py-3.5 transition hover:opacity-90"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-xs font-extrabold text-cyan-500">
                  GR
                </span>
                <div>
                  <div className="text-sm font-bold">ក្រុម Telegram TubeFlow</div>
                  <div className="text-xs text-slate-500">t.me/tubeflow_post • ព័ត៌មាន &amp; គន្លឹះប្រើប្រាស់</div>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-cyan-500/15 px-3 py-1 text-[11px] font-bold text-cyan-500">
                ចូលក្រុម →
              </span>
            </a>
            <div className="flex items-center gap-3 py-3.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-xs font-extrabold text-violet-500">
                EM
              </span>
              <div>
                <div className="text-sm font-bold">អ៊ីមែលជំនួយ</div>
                <div className="text-xs text-slate-500">support@tubeflow.space</div>
              </div>
            </div>
            <div className="flex items-center gap-3 py-3.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-xs font-extrabold text-emerald-500">
                ST
              </span>
              <div>
                <div className="text-sm font-bold">ស្ថានភាពប្រព័ន្ធ</div>
                <div className="text-xs text-slate-500">99.98% ដំណើរការល្អប្រសើរ</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
