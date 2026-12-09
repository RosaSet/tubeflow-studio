import React, { useState } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import type { ScheduledPost } from '../types';

interface SchedulerViewProps {
  posts: ScheduledPost[];
  onRemove: (id: number) => void;
  onNewPost: () => void;
}

export const SchedulerView: React.FC<SchedulerViewProps> = ({ posts, onRemove, onNewPost }) => (
  <div className="animate-fade-up space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <span className="inline-block rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-500 dark:text-indigo-300">
          Publishing Queue
        </span>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight">Scheduled Posts</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your upcoming cross-platform posts, edit publish times, or add new content to the queue.
        </p>
      </div>
      <button
        type="button"
        onClick={onNewPost}
        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5"
      >
        <Plus className="h-4 w-4" />
        <span>Schedule New Post</span>
      </button>
    </div>

    {posts.length === 0 ? (
      <div className="rounded-2xl border border-slate-900/10 bg-white/80 p-8 text-center text-sm text-slate-500 dark:border-slate-400/15 dark:bg-[#111829]/70">
        No scheduled posts yet. Click &ldquo;Schedule New Post&rdquo; to add one.
      </div>
    ) : (
      <div className="space-y-3">
        {posts.map((post) => (
          <div
            key={post.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-900/10 bg-white/80 p-5 shadow-sm backdrop-blur-xl dark:border-slate-400/15 dark:bg-[#111829]/70"
          >
            <div className="flex flex-wrap items-center gap-3.5">
              <span className="rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-300">
                {post.platform} • {post.tool}
              </span>
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">{post.title}</div>
                <div className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                  Target: {post.target} • Scheduled: {post.time}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onRemove(post.id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 px-3.5 py-1.5 text-xs font-semibold text-rose-500 transition hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove</span>
            </button>
          </div>
        ))}
      </div>
    )}
  </div>
);

interface AffiliateHubViewProps {
  onNotify: (msg: string) => void;
}

export const AffiliateHubView: React.FC<AffiliateHubViewProps> = ({ onNotify }) => {
  const copyVal = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    onNotify(label);
  };

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            Partner Program • Up to 20% Recurring
          </span>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight">Affiliate Hub</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Invite creators, agencies, and page admins to TubeFlow and earn lifetime recurring commissions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNotify('Payout request submitted! Processing via ABA / KHQR.')}
          className="rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25"
        >
          Request Payout
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4 rounded-2xl border border-slate-900/10 bg-white/80 p-6 backdrop-blur-xl dark:border-slate-400/15 dark:bg-[#111829]/70">
          <div>
            <h3 className="font-display text-lg font-bold">Your Referral Assets</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Share your personal referral URL or custom discount coupon.
            </p>
          </div>
          <div>
            <span className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Referral URL
            </span>
            <div className="flex gap-2">
              <input
                readOnly
                value="https://aff.tubeflow.io/ref-pk82m"
                className="flex-1 rounded-xl border border-slate-900/10 bg-slate-100 px-3 py-2.5 font-mono text-xs dark:border-slate-400/15 dark:bg-[#090d19]"
              />
              <button
                type="button"
                onClick={() => copyVal('https://aff.tubeflow.io/ref-pk82m', 'Affiliate URL copied!')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
            </div>
          </div>
          <div>
            <span className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Custom Coupon Code (10% Off)
            </span>
            <div className="flex gap-2">
              <input
                readOnly
                value="SOKHA20"
                className="flex-1 rounded-xl border border-slate-900/10 bg-slate-100 px-3 py-2.5 font-mono text-xs dark:border-slate-400/15 dark:bg-[#090d19]"
              />
              <button
                type="button"
                onClick={() => copyVal('SOKHA20', 'Coupon code SOKHA20 copied!')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-900/10 bg-white/80 p-6 backdrop-blur-xl dark:border-slate-400/15 dark:bg-[#111829]/70">
          <h3 className="font-display mb-4 text-lg font-bold">Commission Tiers</h3>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-xl border border-slate-900/10 bg-slate-900/[0.03] px-4 py-3 dark:border-slate-400/15 dark:bg-white/[0.03]">
              <div>
                <div className="text-sm font-bold">Starter Partner</div>
                <div className="text-xs text-slate-500">1–15 active referrals</div>
              </div>
              <span className="font-display text-xl font-extrabold text-emerald-500">15%</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3">
              <div>
                <div className="text-sm font-bold">Pro Ambassador</div>
                <div className="text-xs text-slate-500 dark:text-slate-300">16+ active referrals</div>
              </div>
              <span className="font-display text-xl font-extrabold text-emerald-500">20%</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-900/10 bg-slate-900/[0.03] px-4 py-3 dark:border-slate-400/15 dark:bg-white/[0.03]">
              <div>
                <div className="text-sm font-bold">Minimum Payout</div>
                <div className="text-xs text-slate-500">ABA Pay, KHQR, Visa, USDT</div>
              </div>
              <span className="font-display text-xl font-extrabold text-emerald-500">$25</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PricingViewProps {
  onNotify: (msg: string) => void;
}

export const PricingView: React.FC<PricingViewProps> = ({ onNotify }) => {
  const [yearly, setYearly] = useState(false);

  const plans = [
    {
      name: 'Starter',
      desc: 'For solo creators managing a few pages.',
      monthly: '$9',
      yearly: '$7',
      featured: false,
      cta: 'Choose Starter',
      features: [
        'Up to 5 Facebook Pages',
        'YouTube, TikTok, Instagram & X',
        '50 Scheduled Posts / month',
        'Basic Video Cloning',
      ],
    },
    {
      name: 'Pro Studio',
      desc: 'For growing media brands & active marketers.',
      monthly: '$24',
      yearly: '$18',
      featured: true,
      cta: 'Current Active Plan',
      features: [
        'Up to 30 Facebook Pages',
        'Unlimited Scheduled Posts & Reels',
        'Pre-recorded Live Stream (RTMP)',
        'Auto Reply Comments (Unlimited Rules)',
        'Priority HD Video Processing',
      ],
    },
    {
      name: 'Agency Max',
      desc: 'For teams managing large page networks.',
      monthly: '$59',
      yearly: '$44',
      featured: false,
      cta: 'Upgrade to Agency',
      features: [
        'Unlimited Facebook Pages & Socials',
        '5 Team Member Seats',
        'Bulk Delete & Mass Cloning API',
        'Dedicated Telegram Support',
      ],
    },
  ];

  return (
    <div className="animate-fade-up space-y-8">
      <div className="text-center">
        <span className="inline-block rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-500 dark:text-indigo-300">
          Simple, Transparent Plans
        </span>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight">Scale Your Social Publishing</h1>
        <p className="mx-auto mt-1 max-w-lg text-sm text-slate-500 dark:text-slate-400">
          Choose the plan that fits your pages, channels, and automation workflow.
        </p>

        <div className="mt-5 inline-flex gap-1 rounded-full border border-slate-900/10 bg-slate-900/[0.04] p-1 dark:border-slate-400/15 dark:bg-white/[0.04]">
          <button
            type="button"
            onClick={() => setYearly(false)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              !yearly ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white' : 'text-slate-500'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setYearly(true)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              yearly ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white' : 'text-slate-500'
            }`}
          >
            <span>Yearly</span>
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
                Most Popular
              </span>
            )}
            <div>
              <h3 className="font-display text-xl font-bold">{p.name}</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{p.desc}</p>
              <div className="my-5 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-extrabold">{yearly ? p.yearly : p.monthly}</span>
                <span className="text-sm text-slate-500">/ month</span>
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
          24/7 Creator Support
        </span>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight">Contact Support</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Have a question about page connections, video cloning, or custom agency plans? Reach out anytime.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onNotify('Message sent! Our support team will reply shortly.');
            setName('');
            setEmail('');
            setMessage('');
          }}
          className="space-y-4 rounded-2xl border border-slate-900/10 bg-white/80 p-6 backdrop-blur-xl dark:border-slate-400/15 dark:bg-[#111829]/70"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Your Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sokha Vanna"
                className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-400/15 dark:bg-[#090d19]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Email</label>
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
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Message</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us how we can help..."
              className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-400/15 dark:bg-[#090d19]"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30"
          >
            Send Message
          </button>
        </form>

        <div className="space-y-4 rounded-2xl border border-slate-900/10 bg-white/80 p-6 backdrop-blur-xl dark:border-slate-400/15 dark:bg-[#111829]/70">
          <h3 className="font-display text-lg font-bold">Direct Channels</h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-700/60">
            <div className="flex items-center gap-3 py-3.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-xs font-extrabold text-blue-500">
                TG
              </span>
              <div>
                <div className="text-sm font-bold">Telegram Support</div>
                <div className="text-xs text-slate-500">@TubeFlowSupport • Avg reply 5 min</div>
              </div>
            </div>
            <div className="flex items-center gap-3 py-3.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-xs font-extrabold text-violet-500">
                EM
              </span>
              <div>
                <div className="text-sm font-bold">Email Desk</div>
                <div className="text-xs text-slate-500">support@tubeflow.io</div>
              </div>
            </div>
            <div className="flex items-center gap-3 py-3.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-xs font-extrabold text-emerald-500">
                ST
              </span>
              <div>
                <div className="text-sm font-bold">System Status</div>
                <div className="text-xs text-slate-500">99.98% Uptime • All APIs Healthy</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
