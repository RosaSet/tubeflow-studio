import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  UserPlus,
  X,
} from 'lucide-react';
import type { AuthUser } from '../types';

interface StoredAccount {
  email: string;
  password: string;
  name: string;
}

interface AuthScreenProps {
  onClose: () => void;
  onAuthSuccess: (user: AuthUser, message: string) => void;
}

const STORAGE_USERS_KEY = 'pulsepost-users';

const DEFAULT_DEMO_ACCOUNT: StoredAccount = {
  email: 'sokha@pulsepost.io',
  password: 'password123',
  name: 'Sokha Vanna',
};

function loadStoredAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (!raw) return [DEFAULT_DEMO_ACCOUNT];
    const parsed = JSON.parse(raw) as StoredAccount[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [DEFAULT_DEMO_ACCOUNT];
  } catch {
    return [DEFAULT_DEMO_ACCOUNT];
  }
}

function saveStoredAccounts(accounts: StoredAccount[]) {
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(accounts));
}

function deriveUserFromEmail(email: string, customName?: string): AuthUser {
  const localPart = email.split('@')[0] || 'Creator';
  const name =
    customName ||
    localPart
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  const parts = name.trim().split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();

  return {
    name,
    email,
    initials,
    plan: 'Pro Plan • Active',
  };
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onClose,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [infoNotice, setInfoNotice] = useState('');

  const passwordStrength = useMemo(() => {
    if (!password) return { score: 0, label: '', color: '' };
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    if (score <= 1) return { score: 1, label: 'ខ្សោយ', color: 'bg-rose-500' };
    if (score === 2) return { score: 2, label: 'មធ្យម', color: 'bg-amber-500' };
    if (score === 3) return { score: 3, label: 'ល្អ', color: 'bg-cyan-500' };
    return { score: 4, label: 'រឹងមាំ', color: 'bg-emerald-500' };
  }, [password]);

  const switchMode = (nextMode: 'signin' | 'signup') => {
    setMode(nextMode);
    setError('');
    setInfoNotice('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirm(false);
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoNotice('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលឱ្យបានត្រឹមត្រូវ។');
      return;
    }
    if (password.length < 6) {
      setError('ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។');
      return;
    }

    const accounts = loadStoredAccounts();
    const existing = accounts.find((a) => a.email.toLowerCase() === cleanEmail);

    if (!existing) {
      setError('រកមិនឃើញគណនីនេះទេ។ សូមចុច "បង្កើតគណនីថ្មី" ខាងក្រោមដើម្បីចុះឈ្មោះ។');
      return;
    }

    if (existing.password !== password) {
      setError('ពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ។ សូមព្យាយាមម្ដងទៀត។');
      return;
    }

    const user = deriveUserFromEmail(existing.email, existing.name);
    onAuthSuccess(user, `សូមស្វាគមន៍ត្រឡប់មកវិញ ${user.name}!`);
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoNotice('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលឱ្យបានត្រឹមត្រូវ។');
      return;
    }
    if (password.length < 6) {
      setError('ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។');
      return;
    }
    if (password !== confirmPassword) {
      setError('ពាក្យសម្ងាត់ទាំង ២ មិនដូចគ្នាទេ។ សូមពិនិត្យម្ដងទៀត។');
      return;
    }

    const accounts = loadStoredAccounts();
    if (accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
      setError('អ៊ីមែលនេះមានគណនីរួចហើយ។ សូមចុចចូលគណនីវិញ។');
      return;
    }

    const user = deriveUserFromEmail(cleanEmail);
    const updated = [...accounts, { email: cleanEmail, password, name: user.name }];
    saveStoredAccounts(updated);
    onAuthSuccess(user, `បង្កើតគណនីជោគជ័យ! សូមស្វាគមន៍ ${user.name}`);
  };

  const fillDemo = () => {
    setEmail(DEFAULT_DEMO_ACCOUNT.email);
    setPassword(DEFAULT_DEMO_ACCOUNT.password);
    setError('');
    setInfoNotice('Demo credentials filled — click Sign In to continue.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-slate-950/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Clean Single-Card Auth Modal (Bottom Sheet on Phone) */}
      <div className="animate-fade-up relative mx-auto w-full max-w-[430px] overflow-hidden rounded-t-[28px] border border-slate-900/15 bg-white p-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] shadow-2xl shadow-black/40 sm:my-auto sm:rounded-[26px] sm:p-8 dark:border-slate-400/20 dark:bg-[#0d1424]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-600" />
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Login"
          className="absolute top-4 right-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10 bg-slate-100/90 text-slate-600 transition hover:bg-slate-200 hover:text-slate-950 dark:border-slate-400/20 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20 dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Compact Brand Header */}
        <div className="mb-6 flex items-center gap-2.5">
          <div className="h-10 w-10 overflow-hidden rounded-xl bg-white p-0.5 shadow-md shadow-blue-900/25 ring-1 ring-slate-900/10 dark:ring-white/15">
            <img
              src="/tubeflow-icon.png"
              alt="TubeFlow Logo"
              className="h-full w-full rounded-[9px] object-contain"
            />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-lg font-extrabold tracking-tight">
              <span className="text-[#0a2a9c] dark:text-blue-400">Tube</span>
              <span className="text-[#dc0e28] dark:text-rose-500">Flow</span>
            </span>
            <span className="rounded-md border border-indigo-500/25 bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-bold tracking-widest text-indigo-600 dark:text-indigo-300">
              STUDIO
            </span>
          </div>
        </div>

          {mode === 'signin' ? (
            /* ==================== SIGN IN FORM ==================== */
            <div className="animate-fade-up">
              <div className="mb-6">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  ចូលគណនីរបស់អ្នក
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  បញ្ចូលអ៊ីមែល និងពាក្យសម្ងាត់ ដើម្បីចូលប្រើផ្ទាំងគ្រប់គ្រងផេក។
                </p>
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {infoNotice && (
                <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2.5 text-xs font-medium text-indigo-600 dark:text-indigo-300">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{infoNotice}</span>
                </div>
              )}

              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label
                    htmlFor="signin-email"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    អាសយដ្ឋានអ៊ីមែល
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="signin-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-900/10 bg-slate-100/90 py-2.5 pr-4 pl-10 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-400/15 dark:bg-[#090d19] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="signin-password"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      ពាក្យសម្ងាត់
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setInfoNotice('បានផ្ញើលីងកំណត់ពាក្យសម្ងាត់ថ្មីទៅអ៊ីមែលរបស់អ្នក។')
                      }
                      className="text-xs font-semibold text-indigo-500 hover:text-indigo-400"
                    >
                      ភ្លេចពាក្យសម្ងាត់?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="signin-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-slate-900/10 bg-slate-100/90 py-2.5 pr-10 pl-10 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-400/15 dark:bg-[#090d19] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 select-none dark:text-slate-400">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded accent-indigo-500"
                    />
                    <span>ចងចាំការចូលគណនី</span>
                  </label>
                  <button
                    type="button"
                    onClick={fillDemo}
                    className="text-xs font-medium text-cyan-600 hover:underline dark:text-cyan-400"
                  >
                    ប្រើគណនីសាកល្បង
                  </button>
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563eb] via-[#4f46e5] to-[#f43f5e] py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:brightness-110"
                >
                  <span>ចូលគណនី</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                {/* Divider */}
                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-900/10 dark:border-slate-400/15" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-white px-3 text-slate-400 dark:bg-[#0d1424]">
                      មិនទាន់មានគណនី TubeFlow?
                    </span>
                  </div>
                </div>

                {/* Create Account Button right inside Sign In Form */}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-900/15 bg-slate-900/[0.03] py-2.5 text-sm font-semibold text-slate-800 transition hover:border-indigo-500/50 hover:bg-indigo-500/10 hover:text-indigo-600 dark:border-slate-400/20 dark:bg-white/[0.04] dark:text-slate-100 dark:hover:text-indigo-300"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>បង្កើតគណនីថ្មី</span>
                </button>
              </form>
            </div>
          ) : (
            /* ==================== CREATE ACCOUNT FORM ==================== */
            <div className="animate-fade-up">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-500 dark:text-slate-400"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>ត្រឡប់ទៅចូលគណនី</span>
              </button>

              <div className="mb-6">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  បង្កើតគណនីថ្មី
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  ចាប់ផ្ដើមផុស Post PE និងគ្រប់គ្រងផេក Facebook របស់អ្នកភ្លាមៗ។
                </p>
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSignUp} className="space-y-4">
                <div>
                  <label
                    htmlFor="signup-email"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    អាសយដ្ឋានអ៊ីមែល
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="signup-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-900/10 bg-slate-100/90 py-2.5 pr-4 pl-10 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-400/15 dark:bg-[#090d19] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="signup-password"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full rounded-xl border border-slate-900/10 bg-slate-100/90 py-2.5 pr-10 pl-10 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-400/15 dark:bg-[#090d19] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* Password Strength Meter */}
                  {password.length > 0 && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3, 4].map((lvl) => (
                          <div
                            key={lvl}
                            className={`h-1 flex-1 rounded-full transition-colors ${
                              lvl <= passwordStrength.score
                                ? passwordStrength.color
                                : 'bg-slate-200 dark:bg-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {passwordStrength.label}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="signup-confirm"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    បញ្ជាក់ពាក្យសម្ងាត់
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="signup-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="វាយបញ្ចូលពាក្យសម្ងាត់ម្ដងទៀត"
                      className={`w-full rounded-xl border bg-slate-100/90 py-2.5 pr-10 pl-10 text-sm text-slate-900 outline-none transition focus:ring-2 dark:bg-[#090d19] dark:text-white ${
                        confirmPassword && confirmPassword !== password
                          ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                          : 'border-slate-900/10 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-400/15'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((p) => !p)}
                      aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmPassword && confirmPassword !== password && (
                    <p className="mt-1 text-[11px] font-medium text-rose-500">
                      ពាក្យសម្ងាត់ទាំង ២ មិនដូចគ្នាទេ
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5 hover:brightness-110"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>បង្កើតគណនី</span>
                </button>

                <p className="pt-1 text-center text-xs text-slate-500 dark:text-slate-400">
                  មានគណនីរួចហើយ?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="font-semibold text-indigo-500 hover:text-indigo-400"
                  >
                    ចូលគណនី
                  </button>
                </p>
              </form>
            </div>
          )}
      </div>
    </div>
  );
};
