import {tr} from '../lib/language';
import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  UserPlus,
  X,
} from 'lucide-react';
import type { AuthUser } from '../types';

interface AuthScreenProps {
  onClose: () => void;
  onAuthSuccess: (user: AuthUser, message: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onClose,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot' | 'reset'>('signin');
  const [resetCode, setResetCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [referralCode, setReferralCode] = useState(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const fromUrl = sp.get('ref')?.trim();
      if (fromUrl) {
        sessionStorage.setItem('tubeflow-ref', fromUrl);
        return fromUrl.toUpperCase();
      }
      return (sessionStorage.getItem('tubeflow-ref') || '').toUpperCase();
    } catch {
      return '';
    }
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const switchMode = (nextMode: 'signin' | 'signup' | 'forgot' | 'reset') => {
    setMode(nextMode);
    setResetCode('');
    setError('');
    setInfoNotice('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirm(false);
  };

  const handleSignIn = async (e: React.FormEvent) => {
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

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = (await res.json()) as { ok?: boolean; user?: AuthUser; error?: string };
      if (!res.ok || !data.ok || !data.user) {
        setError(data.error || 'ចូលគណនីមិនជោគជ័យទេ។');
        return;
      }
      onAuthSuccess(data.user, `សូមស្វាគមន៍ត្រឡប់មកវិញ ${data.user.name}!`);
    } catch {
      setError('មានបញ្ហាការតភ្ជាប់ទៅ Server សូមព្យាយាមម្ដងទៀត។');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលឱ្យបានត្រឹមត្រូវ។');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = (await res.json()) as { ok?: boolean; via?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'មិនអាចស្នើសុំកូដបានទេ។');
        return;
      }
      setMode('reset');
      setInfoNotice(
        data.via === 'email'
          ? 'បានផ្ញើកូដ OTP ៦ ខ្ទង់ទៅអ៊ីមែលរបស់អ្នកហើយ។ សូមពិនិត្យ Inbox (និង Spam) កូដផុតកំណត់ក្នុង ៣០ នាទី។'
          : 'បានផ្ញើសំណើទៅ Admin ហើយ។ សូមទាក់ទង Admin ដើម្បីទទួលកូដ ៦ ខ្ទង់ (ផុតកំណត់ក្នុង ៣០ នាទី)។'
      );
    } catch {
      setError('មានបញ្ហាការតភ្ជាប់ទៅ Server សូមព្យាយាមម្ដងទៀត។');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(resetCode.trim())) {
      setError('កូដត្រូវមាន ៦ ខ្ទង់។');
      return;
    }
    if (password.length < 6) {
      setError('ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។');
      return;
    }
    if (password !== confirmPassword) {
      setError('ពាក្យសម្ងាត់ទាំង ២ មិនដូចគ្នាទេ។');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), code: resetCode.trim(), password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'មិនអាចកំណត់ពាក្យសម្ងាត់បានទេ។');
        return;
      }
      setMode('signin');
      setPassword('');
      setConfirmPassword('');
      setResetCode('');
      setInfoNotice('កំណត់ពាក្យសម្ងាត់ថ្មីជោគជ័យ! សូមចូលគណនីដោយពាក្យសម្ងាត់ថ្មី។');
    } catch {
      setError('មានបញ្ហាការតភ្ជាប់ទៅ Server សូមព្យាយាមម្ដងទៀត។');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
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

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          ...(referralCode.trim() ? { referralCode: referralCode.trim() } : {}),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; user?: AuthUser; error?: string };
      if (!res.ok || !data.ok || !data.user) {
        setError(data.error || 'មិនអាចបង្កើតគណនីបានទេ។');
        return;
      }
      onAuthSuccess(data.user, `បង្កើតគណនីជោគជ័យ! សូមស្វាគមន៍ ${data.user.name}`);
    } catch {
      setError('មានបញ្ហាការតភ្ជាប់ទៅ Server សូមព្យាយាមម្ដងទៀត។');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="tf-overlay fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-slate-950/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Clean Single-Card Auth Modal (Bottom Sheet on Phone) */}
      <div className="tf-dialog tf-account animate-fade-up relative mx-auto w-full max-w-[460px] overflow-hidden rounded-t-[28px] border border-slate-200/80 bg-white p-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] shadow-2xl shadow-black/40 sm:my-auto sm:rounded-[26px] sm:p-8 dark:border-slate-700/70 dark:bg-[#111827]">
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
          <div className="h-12 w-12 overflow-hidden rounded-xl shadow-md shadow-blue-900/25 ring-1 ring-slate-900/10 dark:ring-white/15">
            <img
              src="/tubeflow-post.svg"
              alt="TubeFlow Post"
              className="h-full w-full rounded-[9px] object-contain"
            />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-lg font-extrabold tracking-tight">
              <span className="text-slate-950 dark:text-white">TubeFlow</span>{' '}<span className="text-[#ed0026] dark:text-rose-500">Post</span>
            </span>
          </div>
        </div>

          {mode === 'forgot' || mode === 'reset' ? (
            /* ==================== FORGOT / RESET PASSWORD ==================== */
            <div className="animate-fade-up">
              <div className="mb-5">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {mode === 'forgot' ? tr("ភ្លេចពាក្យសម្ងាត់?", "Forgot password?") : tr("កំណត់ពាក្យសម្ងាត់ថ្មី", "Reset password")}
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {mode === 'forgot'
                    ? 'បញ្ចូលអ៊ីមែលរបស់អ្នក យើងនឹងផ្ញើកូដ OTP ៦ ខ្ទង់ទៅអ៊ីមែលនោះ។'
                    : 'បញ្ចូលកូដ OTP ៦ ខ្ទង់ រួចកំណត់ពាក្យសម្ងាត់ថ្មី។'}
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
              <form onSubmit={mode === 'forgot' ? handleForgot : handleReset} className="space-y-4">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-900/10 bg-slate-100/90 py-2.5 px-4 text-sm text-slate-900 outline-none transition dark:border-slate-400/15 dark:bg-[#090d19] dark:text-white"
                />
                {mode === 'reset' && (
                  <>
                    <input
                      inputMode="numeric"
                      maxLength={6}
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="កូដ ៦ ខ្ទង់"
                      className="w-full rounded-xl border border-slate-900/10 bg-slate-100/90 py-2.5 px-4 text-sm text-slate-900 outline-none transition dark:border-slate-400/15 dark:bg-[#090d19] dark:text-white text-center font-mono text-lg tracking-[0.5em]"
                    />
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="ពាក្យសម្ងាត់ថ្មី"
                      className="w-full rounded-xl border border-slate-900/10 bg-slate-100/90 py-2.5 px-4 text-sm text-slate-900 outline-none transition dark:border-slate-400/15 dark:bg-[#090d19] dark:text-white"
                    />
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="បញ្ជាក់ពាក្យសម្ងាត់ថ្មី"
                      className="w-full rounded-xl border border-slate-900/10 bg-slate-100/90 py-2.5 px-4 text-sm text-slate-900 outline-none transition dark:border-slate-400/15 dark:bg-[#090d19] dark:text-white"
                    />
                  </>
                )}
                <div>
                  <label
                    htmlFor="signup-ref"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    កូដណែនាំមិត្តភក្ដិ (ស្រេចចិត្ត)
                  </label>
                  <input
                    id="signup-ref"
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="ឧ. TF-A1B2C3"
                    className="w-full rounded-xl border border-slate-900/10 bg-slate-100/90 px-3.5 py-2.5 text-sm font-mono uppercase text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-400/15 dark:bg-[#090d19] dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-3d inline-flex w-full items-center justify-center gap-2 rounded-xl tf-primary py-3 text-sm font-bold text-white disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  <span>{mode === 'forgot' ? 'ផ្ញើកូដ OTP ទៅអ៊ីមែល' : tr("កំណត់ពាក្យសម្ងាត់ថ្មី", "Reset password")}</span>
                </button>
                {mode === 'forgot' && (
                  <button type="button" onClick={() => switchMode('reset')} className="w-full text-center text-xs font-semibold text-indigo-500">
                    មានកូដរួចហើយ?
                  </button>
                )}
                <button type="button" onClick={() => switchMode('signin')} className="w-full text-center text-xs font-semibold text-slate-500">
                  ← ត្រឡប់ទៅចូលគណនី
                </button>
              </form>
            </div>
          ) : mode === 'signin' ? (
            /* ==================== SIGN IN FORM ==================== */
            <div className="animate-fade-up">
              <div className="mb-6">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {tr("ចូលគណនីរបស់អ្នក", "Sign in to your account")}
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {tr("បញ្ចូលអ៊ីមែល និងពាក្យសម្ងាត់ ដើម្បីចូលប្រើផ្ទាំងគ្រប់គ្រងផេក។", "Enter your email and password to manage your Pages.")}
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
                    {tr("អាសយដ្ឋានអ៊ីមែល", "Email address")}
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
                      {tr("ពាក្យសម្ងាត់", "Password")}
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-semibold text-indigo-500 hover:text-indigo-400"
                    >
                      {tr("ភ្លេចពាក្យសម្ងាត់?", "Forgot password?")}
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
                    <span>{tr("ចងចាំការចូលគណនី", "Remember me")}</span>
                  </label>
                </div>

                <div>
                  <label
                    htmlFor="signup-ref"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    កូដណែនាំមិត្តភក្ដិ (ស្រេចចិត្ត)
                  </label>
                  <input
                    id="signup-ref"
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="ឧ. TF-A1B2C3"
                    className="w-full rounded-xl border border-slate-900/10 bg-slate-100/90 px-3.5 py-2.5 text-sm font-mono uppercase text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-400/15 dark:bg-[#090d19] dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-3d inline-flex w-full items-center justify-center gap-2 rounded-xl tf-primary py-3 text-sm font-bold text-white hover:brightness-110 disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  <span>{tr("ចូលគណនី", "Sign in")}</span>
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </button>

                {/* Divider */}
                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-900/10 dark:border-slate-400/15" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-white px-3 text-slate-400 dark:bg-[#0d1424]">
                      {tr("មិនទាន់មានគណនី TubeFlow?", "New to TubeFlow?")}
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
                  <span>{tr("បង្កើតគណនីថ្មី", "Create account")}</span>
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
                <span>{tr("ត្រឡប់ទៅចូលគណនី", "Back to sign in")}</span>
              </button>

              <div className="mb-6">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {tr("បង្កើតគណនីថ្មី", "Create account")}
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
                    {tr("អាសយដ្ឋានអ៊ីមែល", "Email address")}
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
                    {tr("ពាក្យសម្ងាត់", "Password")}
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
                    {tr("បញ្ជាក់ពាក្យសម្ងាត់", "Confirm password")}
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

                <div>
                  <label
                    htmlFor="signup-ref"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    កូដណែនាំមិត្តភក្ដិ (ស្រេចចិត្ត)
                  </label>
                  <input
                    id="signup-ref"
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="ឧ. TF-A1B2C3"
                    className="w-full rounded-xl border border-slate-900/10 bg-slate-100/90 px-3.5 py-2.5 text-sm font-mono uppercase text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-400/15 dark:bg-[#090d19] dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="btn-3d inline-flex w-full items-center justify-center gap-2 rounded-xl tf-primary py-3 text-sm font-bold text-white hover:brightness-110"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{tr("បង្កើតគណនី", "Register")}</span>
                </button>

                <p className="pt-1 text-center text-xs text-slate-500 dark:text-slate-400">
                  {tr("មានគណនីរួចហើយ?", "Already registered?")}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="font-semibold text-indigo-500 hover:text-indigo-400"
                  >
                    {tr("ចូលគណនី", "Sign in")}
                  </button>
                </p>
              </form>
            </div>
          )}
      </div>
    </div>
  );
};
