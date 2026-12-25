import {tr} from '../lib/language';
import { PLAN_TIERS } from '../data/plansData';
import {Controls} from './Console';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Unlock,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ActivityLogRecord,
  AdminUserRecord,
  AuthUser,
  PaymentRequestRecord,
} from '../types';

interface AdminDashboardProps {
  user: AuthUser;
  onNotify: (msg: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ user, onNotify }) => {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRequestRecord[]>([]);
  const [activities, setActivities] = useState<ActivityLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');
  const [zoomSlip, setZoomSlip] = useState<string | null>(null);
  const [resetTarget, setResetTarget] = useState<AdminUserRecord | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [telegramConfigured, setTelegramConfigured] = useState(false);
  const [settingUpTg, setSettingUpTg] = useState(false);
  const [revenueSummary, setRevenueSummary] = useState({
    totalRevenueUsd: 0,
    revenueThisMonthUsd: 0,
    approvedOrdersCount: 0,
  });

  const handleExportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['ID', 'Name', 'Email', 'Role', 'Paid', 'Plan', 'Paid Until', 'Posts Today', 'Posts 7d', 'Total Posts', 'Created At', 'Last Active'];
    const rows = users.map((u) => [
      esc(u.id),
      esc(u.name),
      esc(u.email),
      esc(u.role),
      esc(u.paid ? 'YES' : 'NO'),
      esc(u.plan),
      esc(u.paidUntil || ''),
      esc(u.postsToday || 0),
      esc(u.posts7d || 0),
      esc(u.postsCount || 0),
      esc(u.createdAt),
      esc(u.lastActiveAt),
    ].join(','));
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tubeflow-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('បានទាញយកបញ្ជី User ជា CSV (Excel) រួចរាល់! ✅');
  };

  const loadData = useCallback(async () => {
    if (!user.token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        users?: AdminUserRecord[];
        payments?: PaymentRequestRecord[];
        activities?: ActivityLogRecord[];
        telegramConfigured?: boolean;
        revenueSummary?: { totalRevenueUsd: number; revenueThisMonthUsd: number; approvedOrdersCount: number };
        error?: string;
      };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'មិនអាចទាញទិន្នន័យ Admin បានទេ។');
        return;
      }
      setUsers(data.users || []);
      setPayments(data.payments || []);
      setActivities(data.activities || []);
      setTelegramConfigured(Boolean(data.telegramConfigured));
      if (data.revenueSummary) setRevenueSummary(data.revenueSummary);
    } catch {
      onNotify('មានបញ្ហាការតភ្ជាប់ទៅ Server Admin។');
    } finally {
      setLoading(false);
    }
  }, [user.token, onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSetAccess = async (
    target: AdminUserRecord,
    paid: boolean,
    durationDays = 30,
    plan = 'Pro Studio'
  ) => {
    if (!user.token) return;
    setBusyId(target.id);
    try {
      const res = await fetch('/api/admin/user-access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ userId: target.id, paid, durationDays, plan }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'មិនអាចកែសិទ្ធិបានទេ។');
        return;
      }
      onNotify(
        paid
          ? `បានបើកសិទ្ធិ ${durationDays} ថ្ងៃជូន ${target.email} ជោគជ័យ!`
          : `បានចាក់សោគណនី ${target.email} រួចរាល់!`
      );
      await loadData();
    } finally {
      setBusyId('');
    }
  };

  const handleReviewPayment = async (paymentId: string, decision: 'approved' | 'rejected') => {
    if (!user.token) return;
    setBusyId(paymentId);
    try {
      const res = await fetch('/api/admin/payment-review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ paymentId, decision }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'ប្រតិបត្តិការបរាជ័យ។');
        return;
      }
      onNotify(
        decision === 'approved'
          ? 'បានអនុម័តការទូទាត់ និងបើកសិទ្ធិជូន User ភ្លាម!'
          : 'បានបដិសេធសំណើទូទាត់នេះ។'
      );
      await loadData();
    } finally {
      setBusyId('');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user.token || !resetTarget) return;
    if (newPassword.length < 6) {
      onNotify('ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។');
      return;
    }
    setBusyId(resetTarget.id);
    try {
      const res = await fetch('/api/admin/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ userId: resetTarget.id, newPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'មិនអាចប្ដូរពាក្យសម្ងាត់បានទេ។');
        return;
      }
      onNotify(`បានប្ដូរពាក្យសម្ងាត់ថ្មីជូន ${resetTarget.email} ជោគជ័យ!`);
      setResetTarget(null);
      setNewPassword('');
    } finally {
      setBusyId('');
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return u.email.toLowerCase().includes(q) || u.name.toLowerCase().includes(q);
  });

  const pendingPayments = payments.filter((p) => p.status === 'pending');
  const paidCount = users.filter((u) => u.paid && u.role !== 'admin').length;
  const lockedCount = users.filter((u) => !u.paid && u.role !== 'admin').length;
  const totalPosts = users.reduce((sum, u) => sum + (u.postsCount || 0), 0);
  const postsTodayTotal = users.reduce((sum, u) => sum + (u.postsToday || 0), 0);

  // Monthly signups (last 6 months) computed from persisted createdAt
  const monthlySignups = (() => {
    const now = new Date();
    const rows: { key: string; label: string; count: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      rows.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: `ខែ ${d.getMonth() + 1}/${d.getFullYear()}`,
        count: 0,
      });
    }
    for (const u of users) {
      if (u.role === 'admin') continue;
      const c = new Date(u.createdAt);
      const key = `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, '0')}`;
      const row = rows.find((r) => r.key === key);
      if (row) row.count += 1;
    }
    return rows;
  })();
  const maxSignup = Math.max(1, ...monthlySignups.map((r) => r.count));
  const newThisMonth = monthlySignups[monthlySignups.length - 1]?.count || 0;
  const activeThisMonth = users.filter((u) => {
    if (u.role === 'admin') return false;
    const d = new Date(u.lastActiveAt);
    const n = new Date();
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth();
  }).length;

  return (
    <div className="tf-page animate-fade-up space-y-6">
      {/* Top Admin Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-bold text-blue-600 dark:text-blue-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>ផ្ទាំងគ្រប់គ្រង Admin ({user.email})</span>
          </span>
          <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight">
            {tr("តាមដានអ្នកប្រើប្រាស់ និងការទូទាត់", "Users and payments")}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={loading || users.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-600 shadow-sm hover:bg-emerald-500/20 disabled:opacity-50 dark:text-emerald-300"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{tr("ទាញ CSV (Excel)", "Export CSV")}</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-4 py-2 text-xs font-bold shadow-sm hover:border-blue-500 dark:border-white/15 dark:bg-[#0d1221]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{tr("ផ្ទុកទិន្នន័យថ្មី", "Refresh")}</span>
          </button>
        </div>
      </div>

      {loading && <div role="status" className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[1,2,3,4].map(n=><div key={n} className="h-24 animate-pulse rounded-2xl bg-slate-400/20"/>)}</div>}
      <Controls token={user.token || ''}/>
      {/* KPI Cards */}
      <div className="tf-metrics grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: tr("អ្នកប្រើសរុប", "Users"), value: users.length, icon: Users, tone: 'text-blue-500 bg-blue-500/15' },
          { label: tr("បានទូទាត់ (បើកសិទ្ធិ)", "Paid users"), value: paidCount, icon: Unlock, tone: 'text-emerald-500 bg-emerald-500/15' },
          { label: tr("មិនទាន់ទូទាត់ (ចាក់សោ)", "Unpaid users"), value: lockedCount, icon: Lock, tone: 'text-rose-500 bg-rose-500/15' },
          { label: tr("ផុសសរុបទាំងអស់", "Total posts"), value: totalPosts, icon: Activity, tone: 'text-violet-500 bg-violet-500/15' },
          { label: 'ផុសថ្ងៃនេះ (គ្រប់ User)', value: postsTodayTotal, icon: Activity, tone: 'text-amber-500 bg-amber-500/15' },
          { label: 'User ថ្មីខែនេះ', value: newThisMonth, icon: Users, tone: 'text-sky-500 bg-sky-500/15' },
          { label: 'User ប្រើប្រាស់ខែនេះ', value: activeThisMonth, icon: Users, tone: 'text-teal-500 bg-teal-500/15' },
          { label: tr("ចំណូលខែនេះ", "Revenue this month"), value: `$${revenueSummary.revenueThisMonthUsd.toFixed(2)}`, icon: DollarSign, tone: 'text-emerald-500 bg-emerald-500/15' },
          { label: tr("ចំណូលសរុប", "Total revenue"), value: `$${revenueSummary.totalRevenueUsd.toFixed(2)}`, icon: DollarSign, tone: 'text-pink-500 bg-pink-500/15' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="flex items-center justify-between rounded-2xl border border-slate-900/[0.08] bg-white/90 p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#0d1221]/90"
          >
            <div>
              <div className="text-[11px] font-bold text-slate-500">{kpi.label}</div>
              <div className="font-display mt-1 text-2xl font-extrabold">{kpi.value}</div>
            </div>
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${kpi.tone}`}>
              <kpi.icon className="h-5 w-5" />
            </span>
          </div>
        ))}
      </div>

      {/* Monthly signups chart (persisted in server DB — survives refresh) */}
      <section className="rounded-2xl border border-slate-900/[0.08] bg-white/90 p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#0d1221]/90">
        <div className="mb-3 text-xs font-extrabold">📈 User ចុះឈ្មោះថ្មីក្នុងមួយខែ (៦ ខែចុងក្រោយ)</div>
        <div className="space-y-2">
          {monthlySignups.map((r) => (
            <div key={r.key} className="flex items-center gap-3 text-[11px]">
              <span className="w-24 shrink-0 font-bold text-slate-500">{r.label}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-500/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-rose-500"
                  style={{ width: `${(r.count / maxSignup) * 100}%` }}
                />
              </div>
              <span className="w-8 shrink-0 text-right font-extrabold">{r.count}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Auto-Unlock Telegram Bot Status Card */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-500/25 bg-blue-500/[0.06] p-4 dark:bg-blue-500/10">
        <div className="space-y-0.5 text-xs">
          <div className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-white">
            <span>⚡ ប្រព័ន្ធ Auto-Unlock ស្វ័យប្រវត្តិ (ABA Telegram Bot)</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                telegramConfigured
                  ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                  : 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
              }`}
            >
              {telegramConfigured ? 'Bot Token + Chat ID ✓' : 'ត្រូវការ TELEGRAM_BOT_TOKEN និង TELEGRAM_CHAT_ID'}
            </span>
          </div>
          <p className="text-slate-500 dark:text-slate-300">
            កំណត់ TELEGRAM_BOT_TOKEN និង TELEGRAM_CHAT_ID របស់ក្រុមឯកជនក្នុង Render។ សម្រាប់ការដោះសោតាម ABA ត្រូវកំណត់ TELEGRAM_ABA_SENDER_ID របស់អ្នកផ្ញើដែលទុកចិត្ត រួចភ្ជាប់ Webhook ឡើងវិញ។ Bot នឹងបង្ហាញការចុះឈ្មោះ ការទូទាត់ ការបន្តកញ្ចប់ សារមុន និងក្រោយផុតសិទ្ធិ និងរបាយការណ៍ម៉ោង ០០:០០។
          </p>
        </div>
        <button
          type="button"
          disabled={settingUpTg}
          onClick={async () => {
            if (!user.token) return;
            setSettingUpTg(true);
            try {
              const res = await fetch('/api/admin/telegram-setup', {
                method: 'POST',
                headers: { Authorization: `Bearer ${user.token}` },
              });
              const d = (await res.json()) as { ok?: boolean; webhookUrl?: string; descriptionUpdated?: boolean; error?: string; description?: string };
              if (res.ok && d.ok) {
                if(!d.descriptionUpdated) onNotify("Webhook connected · Bot description unchanged");
                else onNotify(`✅ ភ្ជាប់ Telegram Webhook ជោគជ័យ! (${d.webhookUrl})`);
              } else {
                onNotify(d.error || d.description || 'មិនអាចភ្ជាប់ Webhook បានទេ។');
              }
            } finally {
              setSettingUpTg(false);
            }
          }}
          className="rounded-xl bg-gradient-to-r from-[#2563eb] to-[#f43f5e] px-4 py-2 text-xs font-bold text-white shadow-md hover:brightness-110 disabled:opacity-60"
        >
          {settingUpTg ? 'កំពុងភ្ជាប់...' : 'ភ្ជាប់ Telegram Webhook ឥឡូវ'}
        </button>
      </section>

      {/* Pending Payment Slips */}
      <section className="rounded-2xl border border-amber-500/30 bg-white/90 p-5 shadow-sm dark:bg-[#0d1221]/90">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display flex items-center gap-2 text-base font-extrabold">
            <Clock className="h-4 w-4 text-amber-500" />
            <span>សំណើទូទាត់ KHQR រង់ចាំអនុម័ត ({pendingPayments.length})</span>
          </h2>
        </div>

        {pendingPayments.length === 0 ? (
          <p className="text-xs text-slate-500">មិនមានសំណើទូទាត់ថ្មីកំពុងរង់ចាំទេ។</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {pendingPayments.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-900/10 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <div className="flex items-start gap-3">
                  {p.slipDataUrl && (
                    <button
                      type="button"
                      onClick={() => setZoomSlip(p.slipDataUrl!)}
                      className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-blue-500/30 bg-white"
                      title="ចុចមើលរូបធំ"
                    >
                      <img src={p.slipDataUrl} alt="Slip" className="h-full w-full object-cover" />
                    </button>
                  )}
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="truncate font-bold text-slate-900 dark:text-white">{p.userEmail}</div>
                    <div className="mt-0.5 font-semibold text-blue-600 dark:text-blue-300">
                      {p.planName} • {p.amount} ({p.durationDays} ថ្ងៃ)
                    </div>
                    {p.note && <div className="mt-1 text-slate-500">ទំនាក់ទំនង៖ {p.note}</div>}
                    <div className="mt-1 text-[10.5px] text-slate-400">
                      {new Date(p.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => handleReviewPayment(p.id, 'approved')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>អនុម័ត &amp; បើកសិទ្ធិ</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => handleReviewPayment(p.id, 'rejected')}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-500/35 px-3 py-2 text-xs font-bold text-rose-500 hover:bg-rose-500/10"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>បដិសេធ</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Users Management List */}
      <section className="rounded-2xl border border-slate-900/[0.08] bg-white/90 p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#0d1221]/90">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-extrabold">
            បញ្ជីគណនីអ្នកប្រើប្រាស់ ({filteredUsers.length})
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr("ស្វែងរកតាមអ៊ីមែល ឬឈ្មោះ...", "Find by email or name")}
              className="w-full rounded-xl border border-slate-900/10 bg-slate-100 py-2 pr-3 pl-9 text-xs outline-none focus:border-blue-500 dark:border-white/10 dark:bg-[#070913]"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredUsers.map((u) => (
            <div
              key={u.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-900/[0.08] bg-slate-50/80 p-3.5 sm:flex-row sm:items-center dark:border-white/[0.08] dark:bg-white/[0.03]"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-bold text-slate-900 dark:text-white">{u.email}</span>
                  {u.role === 'admin' ? (
                    <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-[10px] font-extrabold text-blue-600 dark:text-blue-300">
                      ADMIN
                    </span>
                  ) : u.paid ? (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
                      បានទូទាត់ ✓
                    </span>
                  ) : (
                    <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-extrabold text-rose-500">
                      ចាក់សោ 🔒
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {u.name} • {u.plan}
                  {u.paidUntil ? ` • ផុតកំណត់ ${new Date(u.paidUntil).toLocaleDateString()}` : ''}
                </div>
                <div className="text-[11px] text-slate-400">
                  ផេកភ្ជាប់៖ {u.connectedPagesCount} • ផុសថ្ងៃនេះ៖ <b className="text-amber-500">{u.postsToday || 0}</b> • ៧ថ្ងៃ៖ {u.posts7d || 0} • សរុប៖ {u.postsCount} • សកម្មចុងក្រោយ៖{' '}
                  {new Date(u.lastActiveAt).toLocaleString()}
                </div>
              </div>

              {u.role !== 'admin' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => handleSetAccess(u, true, 30, 'Standard ('+PLAN_TIERS[0].priceLabel+')')}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-500"
                  >
                    <Unlock className="h-3 w-3" />
                    <span>Standard ${PLAN_TIERS[0].priceMonthly}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => handleSetAccess(u, true, 30, 'Advance ('+PLAN_TIERS[1].priceLabel+')')}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#58b917] px-2.5 py-1.5 text-[11px] font-bold text-white hover:brightness-110"
                  >
                    <Unlock className="h-3 w-3" />
                    <span>Advance ${PLAN_TIERS[1].priceMonthly}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => handleSetAccess(u, true, 30, 'Professional ('+PLAN_TIERS[2].priceLabel+')')}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#00a6d6] px-2.5 py-1.5 text-[11px] font-bold text-white hover:brightness-110"
                  >
                    <Unlock className="h-3 w-3" />
                    <span>Pro ${PLAN_TIERS[2].priceMonthly}</span>
                  </button>
                  {u.paid && (
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => handleSetAccess(u, false)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 px-2.5 py-1.5 text-[11px] font-bold text-rose-500 hover:bg-rose-500/10"
                    >
                      <Lock className="h-3 w-3" />
                      <span>ចាក់សោ</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setResetTarget(u);
                      setNewPassword('');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-400/30 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:border-blue-500 dark:text-slate-300"
                  >
                    <KeyRound className="h-3 w-3" />
                    <span>ប្ដូរ Pass</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Recent Activity Log */}
      <section className="rounded-2xl border border-slate-900/[0.08] bg-white/90 p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#0d1221]/90">
        <h2 className="font-display mb-3 text-base font-extrabold">
          {tr("ប្រវត្តិសកម្មភាពថ្មីៗ (", "Recent activity (")}{activities.length})
        </h2>
        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {activities.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-900/[0.06] bg-slate-50/70 px-3 py-2 text-xs dark:border-white/[0.06] dark:bg-white/[0.02]"
            >
              <div className="min-w-0">
                <strong className="font-bold text-slate-800 dark:text-slate-100">{a.userEmail}</strong>{' '}
                <span className="text-blue-600 dark:text-blue-400">• {a.action}</span>
                {a.detail && <span className="text-slate-500"> ({a.detail})</span>}
              </div>
              <span className="shrink-0 text-[10.5px] text-slate-400">
                {new Date(a.createdAt).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Slip Zoom Lightbox */}
      {zoomSlip && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setZoomSlip(null)}
        >
          <div className="relative max-h-[90vh] max-w-lg overflow-hidden rounded-2xl bg-white p-2">
            <button
              type="button"
              onClick={() => setZoomSlip(null)}
              className="absolute top-3 right-3 rounded-full bg-black/70 p-1.5 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img src={zoomSlip} alt="Payment Slip Full" className="max-h-[85vh] rounded-xl object-contain" />
          </div>
        </div>
      )}

      {/* Admin Reset Password Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setResetTarget(null);
          }}
        >
          <form
            onSubmit={handleResetPassword}
            className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-900/15 bg-white p-5 shadow-2xl dark:border-white/15 dark:bg-[#0d1221]"
          >
            <h3 className="font-display text-base font-extrabold">
              ប្ដូរពាក្យសម្ងាត់ថ្មីសម្រាប់ {resetTarget.email}
            </h3>
            <input
              type="text"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="បញ្ចូលពាក្យសម្ងាត់ថ្មី (យ៉ាងតិច ៦ តួអក្សរ)"
              className="w-full rounded-xl border border-slate-900/15 bg-slate-100 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#070913]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-xl border border-slate-400/30 px-4 py-2 text-xs font-semibold"
              >
                បោះបង់
              </button>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-[#2563eb] to-[#f43f5e] px-4 py-2 text-xs font-bold text-white"
              >
                រក្សាទុកពាក្យសម្ងាត់ថ្មី
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
