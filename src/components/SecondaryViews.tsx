import React, { useState } from 'react';
import { Check } from 'lucide-react';

interface PricingViewProps {
  onNotify: (msg: string) => void;
}

export const PricingView: React.FC<PricingViewProps> = ({ onNotify }) => {
  const [yearly, setYearly] = useState(false);

  const plans = [
    {
      name: 'កញ្ចប់ចាប់ផ្ដើម (Starter)',
      desc: 'សមស្របសម្រាប់អ្នកបង្កើតមាតិកាដែលគ្រប់គ្រងផេកតិច។',
      monthly: '$9',
      yearly: '$7',
      featured: false,
      cta: 'ជ្រើសកញ្ចប់ Starter',
      features: [
        'ភ្ជាប់បានដល់ ៥ ផេក Facebook',
        'គាំទ្រ YouTube, TikTok, Instagram & X',
        'កំណត់ម៉ោងផុសបាន ៥០ ផុស / ខែ',
        'ទាញវីដេអូ និង Auto Caption មូលដ្ឋាន',
      ],
    },
    {
      name: 'កញ្ចប់ Pro Studio',
      desc: 'សម្រាប់ផេកធំៗ និងអ្នកផ្សព្វផ្សាយប្រចាំថ្ងៃ។',
      monthly: '$24',
      yearly: '$18',
      featured: true,
      cta: 'កញ្ចប់កំពុងប្រើប្រាស់',
      features: [
        'ភ្ជាប់បានដល់ ៣០ ផេក Facebook',
        'ផុស Post PE និងកំណត់ម៉ោងផុសគ្មានដែនកំណត់',
        'ផ្សាយផ្ទាល់វីដេអូ (RTMP Live)',
        'ឆ្លើយតប Comment ស្វ័យប្រវត្តិគ្មានដែនកំណត់',
        'ទាញវីដេអូ HD ល្បឿនលឿនអាទិភាព',
      ],
    },
    {
      name: 'កញ្ចប់ Agency Max',
      desc: 'សម្រាប់ក្រុមការងារ និងក្រុមហ៊ុនគ្រប់គ្រងផេកច្រើន។',
      monthly: '$59',
      yearly: '$44',
      featured: false,
      cta: 'ដំឡើងទៅ Agency',
      features: [
        'ភ្ជាប់ផេក Facebook គ្មានដែនកំណត់',
        'សមាជិកក្រុមការងារ ៥ គណនី',
        'លុបផុសចាស់ៗ និងផុសច្រើនផេកព្រមគ្នា',
        'ជំនួយបច្ចេកទេសផ្ទាល់តាម Telegram 24/7',
      ],
    },
  ];

  return (
    <div className="animate-fade-up space-y-8">
      <div className="text-center">
        <span className="inline-block rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-500 dark:text-indigo-300">
          តម្លៃសមរម្យ និងច្បាស់លាស់
        </span>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight">ពង្រីកការគ្រប់គ្រងផេករបស់អ្នក</h1>
        <p className="mx-auto mt-1 max-w-lg text-sm text-slate-500 dark:text-slate-400">
          ជ្រើសរើសកញ្ចប់សេវាកម្មដែលសមស្របតាមចំនួនផេក និងតម្រូវការផុសរបស់អ្នក។
        </p>

        <div className="mt-5 inline-flex gap-1 rounded-full border border-slate-900/10 bg-slate-900/[0.04] p-1 dark:border-slate-400/15 dark:bg-white/[0.04]">
          <button
            type="button"
            onClick={() => setYearly(false)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              !yearly ? 'bg-gradient-to-r from-[#2563eb] to-[#f43f5e] text-white' : 'text-slate-500'
            }`}
          >
            ប្រចាំខែ
          </button>
          <button
            type="button"
            onClick={() => setYearly(true)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              yearly ? 'bg-gradient-to-r from-[#2563eb] to-[#f43f5e] text-white' : 'text-slate-500'
            }`}
          >
            <span>ប្រចាំឆ្នាំ</span>
            <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
              -25%
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {plans.map((p) => (
          <div
            key={p.name}
            className={`relative flex flex-col justify-between rounded-3xl border p-6 backdrop-blur-xl ${
              p.featured
                ? 'border-indigo-500 bg-white/90 shadow-2xl shadow-indigo-500/20 dark:bg-[#131c33]/90'
                : 'border-slate-900/10 bg-white/80 dark:border-slate-400/15 dark:bg-[#111829]/70'
            }`}
          >
            {p.featured && (
              <span className="absolute -top-3 right-5 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 px-3 py-1 text-[11px] font-bold text-white">
                ពេញនិយមបំផុត
              </span>
            )}
            <div>
              <h3 className="font-display text-xl font-bold">{p.name}</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{p.desc}</p>
              <div className="my-5 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-extrabold">{yearly ? p.yearly : p.monthly}</span>
                <span className="text-sm text-slate-500">/ ខែ</span>
              </div>
              <ul className="mb-6 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => onNotify(`Selected "${p.name}" plan!`)}
              className={`w-full rounded-full py-2.5 text-sm font-semibold transition ${
                p.featured
                  ? 'bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/30 hover:brightness-110'
                  : 'border border-slate-400/30 hover:border-indigo-500 hover:bg-indigo-500/10'
              }`}
            >
              {p.cta}
            </button>
          </div>
        ))}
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
            <div className="flex items-center gap-3 py-3.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-xs font-extrabold text-blue-500">
                TG
              </span>
              <div>
                <div className="text-sm font-bold">Telegram ជំនួយ</div>
                <div className="text-xs text-slate-500">@TubeFlowSupport • ឆ្លើយតបលឿន</div>
              </div>
            </div>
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
