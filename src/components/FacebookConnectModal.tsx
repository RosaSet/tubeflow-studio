import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Facebook,
  LogOut,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { FacebookConnection } from '../types';
import {
  buildFacebookOAuthUrl,
  fetchRealFacebookConnection,
  getFacebookRedirectUri,
  getSavedMetaAppId,
  saveMetaAppId,
} from '../lib/facebookApi';

interface FacebookConnectModalProps {
  open: boolean;
  onClose: () => void;
  connection: FacebookConnection | null;
  onConnected: (conn: FacebookConnection) => void;
  onDisconnect: () => void;
  onNotify: (msg: string) => void;
}

export const FacebookConnectModal: React.FC<FacebookConnectModalProps> = ({
  open,
  onClose,
  connection,
  onConnected,
  onDisconnect,
  onNotify,
}) => {
  const envAppId = (import.meta.env.VITE_FACEBOOK_APP_ID as string | undefined)?.trim() || '';
  const [metaAppId, setMetaAppId] = useState<string>(getSavedMetaAppId);
  const [showAppConfig, setShowAppConfig] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [draftSelectedIds, setDraftSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (connection) {
      setDraftSelectedIds(connection.selectedPageIds ?? connection.pages.map((p) => p.id));
    } else {
      setDraftSelectedIds([]);
    }
    setError('');
  }, [connection, open]);

  if (!open) return null;

  const redirectUri = getFacebookRedirectUri();

  const toggleDraftPage = (pageId: string) => {
    setDraftSelectedIds((prev) =>
      prev.includes(pageId) ? prev.filter((id) => id !== pageId) : [...prev, pageId]
    );
  };

  const handleSaveSelectedPages = () => {
    if (!connection) return;
    if (draftSelectedIds.length === 0) {
      setError('សូមជ្រើសរើសយ៉ាងតិច ១ ផេក ដើម្បីប្រើសម្រាប់ផុស។');
      return;
    }
    setError('');
    onConnected({
      ...connection,
      selectedPageIds: draftSelectedIds,
    });
    onNotify(`បានរក្សាទុក ${draftSelectedIds.length} ផេកសម្រាប់ផុស!`);
    onClose();
  };

  const handleContinueWithFacebook = (authType: 'rerequest' | 'reauthenticate' = 'rerequest') => {
    setError('');
    const cleanId = metaAppId.trim();
    if (!cleanId || !/^\d{6,25}$/.test(cleanId)) {
      setShowAppConfig(true);
      setError('Please enter your Meta App ID once (or set VITE_FACEBOOK_APP_ID in .env) to open Facebook Login.');
      return;
    }
    saveMetaAppId(cleanId);
    window.location.href = buildFacebookOAuthUrl(cleanId, authType);
  };

  const handleRealSync = async () => {
    if (!connection) return;
    const accountList =
      connection.accounts && connection.accounts.length > 0
        ? connection.accounts
        : [
            {
              profileId: connection.profileId,
              profileName: connection.profileName,
              profilePicture: connection.profilePicture,
              userAccessToken: connection.userAccessToken,
              mode: connection.mode,
              connectedAt: connection.connectedAt,
              pages: connection.pages,
              adAccounts: connection.adAccounts,
            },
          ];

    setError('');
    setLoading(true);
    try {
      const refreshedAccounts = [];
      for (const acc of accountList) {
        if (!acc.userAccessToken) continue;
        try {
          const r = await fetchRealFacebookConnection(acc.userAccessToken, acc.mode);
          refreshedAccounts.push({
            profileId: r.profileId,
            profileName: r.profileName,
            profilePicture: r.profilePicture,
            userAccessToken: r.userAccessToken,
            mode: r.mode,
            connectedAt: r.connectedAt,
            adAccounts: r.adAccounts,
            pages: r.pages.map((p) => ({
              ...p,
              ownerProfileId: r.profileId,
              ownerProfileName: r.profileName,
              ownerUserAccessToken: r.userAccessToken,
              ownerAdAccountId: r.adAccounts?.[0]?.id || '',
            })),
          });
        } catch {
          refreshedAccounts.push(acc);
        }
      }
      if (refreshedAccounts.length === 0) {
        setError('No active Facebook Access Token found. Please reconnect Facebook.');
        return;
      }
      const pageMap = new Map<string, FacebookConnection['pages'][number]>();
      for (const acc of refreshedAccounts) {
        for (const p of acc.pages) {
          pageMap.set(p.id, p);
        }
      }
      const allPages = Array.from(pageMap.values());
      const preservedSelected = allPages.filter((p) => draftSelectedIds.includes(p.id)).map((p) => p.id);
      const first = refreshedAccounts[0];
      const nextConn: FacebookConnection = {
        ...connection,
        profileId: first.profileId,
        profileName:
          refreshedAccounts.length > 1
            ? `${first.profileName} + ${refreshedAccounts.length - 1} គណនីទៀត`
            : first.profileName,
        profilePicture: first.profilePicture,
        userAccessToken: first.userAccessToken,
        pages: allPages,
        adAccounts: first.adAccounts,
        accounts: refreshedAccounts,
        selectedPageIds: preservedSelected.length > 0 ? preservedSelected : allPages.map((p) => p.id),
      };
      onConnected(nextConn);
      onNotify(`បានទាញ ${allPages.length} ផេកពី ${refreshedAccounts.length} គណនី Facebook!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sync Facebook Pages.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveSingleAccount = (profileId: string) => {
    if (!connection) return;
    const list = connection.accounts && connection.accounts.length > 0 ? connection.accounts : [];
    const remaining = list.filter((a) => a.profileId !== profileId);
    if (remaining.length === 0) {
      onDisconnect();
      onNotify('បានផ្ដាច់គណនី Facebook ហើយ។');
      return;
    }
    const allPages = remaining.flatMap((a) => a.pages);
    const pageIds = new Set(allPages.map((p) => p.id));
    const nextSelected = (connection.selectedPageIds || []).filter((id) => pageIds.has(id));
    const first = remaining[0];
    onConnected({
      ...connection,
      profileId: first.profileId,
      profileName:
        remaining.length > 1 ? `${first.profileName} + ${remaining.length - 1} គណនីទៀត` : first.profileName,
      profilePicture: first.profilePicture,
      userAccessToken: first.userAccessToken,
      adAccounts: first.adAccounts,
      pages: allPages,
      accounts: remaining,
      selectedPageIds: nextSelected.length > 0 ? nextSelected : allPages.map((p) => p.id),
    });
    onNotify('បានដកគណនី Facebook ១ ចេញហើយ។');
  };

  return (
    <div
      className="tf-overlay fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tf-dialog tf-facebook animate-fade-up relative w-full max-w-[500px] overflow-hidden rounded-t-[28px] border border-slate-200/80 bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[26px] sm:p-6 dark:border-slate-700/70 dark:bg-[#111827]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-600" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10 bg-slate-100 text-slate-500 hover:text-slate-900 dark:border-slate-400/20 dark:bg-white/10 dark:text-slate-300 dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* CONNECTED VIEW: SELECT PAGES */}
        {connection ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4 pr-8 dark:border-white/10">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1877F2] to-[#0b5ed7] text-white shadow-md shadow-blue-600/25">
                <Facebook className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                  គណនី Facebook និងផេក
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ជ្រើសរើសផេកដែលអ្នកចង់ប្រើសម្រាប់ផុស Post PE
                </p>
              </div>
            </div>

            {/* Connected Facebook Accounts List (supports multiple FB accounts / shared friends) */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  គណនី Facebook (
                  {connection.accounts && connection.accounts.length > 0 ? connection.accounts.length : 1})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleContinueWithFacebook('rerequest')}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1877F2]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#1877F2] transition hover:bg-[#1877F2] hover:text-white dark:text-blue-300"
                  >
                    <Plus className="h-3 w-3" />
                    <span>បន្ថែមផេក / គណនីថ្មី</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleContinueWithFacebook('reauthenticate')}
                    title="ប្ដូរគណនី Facebook ផ្សេង"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-[#1877F2]/40 hover:text-[#1877F2] dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-300"
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                    <span>គណនីផ្សេង</span>
                  </button>
                </div>
              </div>
              <div className="max-h-32 space-y-1.5 overflow-y-auto pr-0.5">
                {(connection.accounts && connection.accounts.length > 0
                  ? connection.accounts
                  : [
                      {
                        profileId: connection.profileId,
                        profileName: connection.profileName,
                        profilePicture: connection.profilePicture,
                        connectedAt: connection.connectedAt,
                        pages: connection.pages,
                      },
                    ]
                ).map((acc) => (
                  <div
                    key={acc.profileId}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 dark:border-white/10 dark:bg-white/[0.04]"
                  >
                    <div className="flex items-center gap-2.5">
                      {acc.profilePicture ? (
                        <img
                          src={acc.profilePicture}
                          alt={acc.profileName}
                          className="h-8 w-8 rounded-full object-cover ring-2 ring-emerald-500/40"
                        />
                      ) : (
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1877F2]/10 text-[#1877F2]">
                          <CheckCircle2 className="h-4 w-4" />
                        </span>
                      )}
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                          <span>{acc.profileName}</span>
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        </div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          {acc.pages.length} ផេក • {acc.connectedAt}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSingleAccount(acc.profileId)}
                      className="rounded-lg border border-transparent px-2.5 py-1 text-[11px] font-semibold text-slate-400 transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      ដកចេញ
                    </button>
                  </div>
                ))}
              </div>
              <p className="rounded-xl bg-slate-100/70 px-3 py-2 text-[11px] text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">
                💡 ចង់យកផេកថ្មី? ចុច <b className="text-slate-700 dark:text-slate-200">«បន្ថែមផេក / គណនីថ្មី»</b> រួចចុច <b className="text-slate-700 dark:text-slate-200">Edit Access</b> ក្នុងផ្ទាំង Facebook ដើម្បីធីកផេកបន្ថែម។
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-white/10">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                ជ្រើសរើសផេក ({draftSelectedIds.length}/{connection.pages.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraftSelectedIds(
                    draftSelectedIds.length === connection.pages.length
                      ? []
                      : connection.pages.map((p) => p.id)
                  )
                }
                className="text-xs font-semibold text-[#1877F2] hover:underline"
              >
                {draftSelectedIds.length === connection.pages.length ? 'ដកចេញទាំងអស់' : 'ជ្រើសទាំងអស់'}
              </button>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="max-h-56 space-y-2 overflow-y-auto pr-0.5">
              {connection.pages.map((p) => {
                const isSelected = draftSelectedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleDraftPage(p.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? 'border-[#1877F2] bg-[#1877F2]/[0.06] shadow-2xs dark:bg-[#1877F2]/15'
                        : 'border-slate-200/80 bg-white hover:border-[#1877F2]/40 dark:border-slate-400/15 dark:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          isSelected
                            ? 'border-[#1877F2] bg-[#1877F2] text-white'
                            : 'border-slate-300 bg-white dark:border-slate-500 dark:bg-transparent'
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <img
                        src={
                          p.pictureUrl ||
                          `https://graph.facebook.com/v21.0/${p.id}/picture?type=normal`
                        }
                        alt={p.name}
                        className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-slate-900/10 dark:ring-white/15"
                      />
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">{p.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {p.followers} followers
                          {p.ownerProfileName ? ` • គណនី៖ ${p.ownerProfileName}` : ''}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                        isSelected
                          ? 'bg-[#1877F2]/12 text-[#1877F2] dark:bg-blue-500/20 dark:text-blue-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400'
                      }`}
                    >
                      {isSelected ? 'បានជ្រើស' : 'មិនប្រើ'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  onDisconnect();
                  onNotify('Disconnected Facebook account.');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-500 dark:text-slate-400"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>ផ្ដាច់ការភ្ជាប់</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleRealSync}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>ទាញផេកថ្មី</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveSelectedPages}
                  className="rounded-xl bg-[#1877F2] px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-[#166fe5]"
                >
                  រក្សាទុកផេក ({draftSelectedIds.length})
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* CLEAN SINGLE-CTA CONTINUE WITH FACEBOOK POPUP */
          <div className="space-y-5 text-center">
            {/* TubeFlow <-> Facebook Visual */}
            <div className="flex items-center justify-center gap-4 pt-2">
              <div className="h-14 w-14 overflow-hidden rounded-2xl bg-white p-1 shadow-lg ring-1 ring-slate-900/10 dark:ring-white/15">
                <img
                  src="/tubeflow-post.svg"
                  alt="TubeFlow Post"
                  className="h-full w-full rounded-xl object-contain"
                />
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10 bg-slate-100 text-slate-500 dark:border-slate-400/20 dark:bg-white/[0.06] dark:text-slate-300">
                <ArrowLeftRight className="h-4 w-4" />
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1877F2] text-white shadow-lg shadow-blue-600/35">
                <Facebook className="h-7 w-7" />
              </div>
            </div>

            <div>
              <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                ភ្ជាប់គណនី Facebook
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                ចូលគណនី Facebook ដើម្បីជ្រើសរើសផេក និងផុសវីដេអូ Carousel (Post PE) ដោយផ្ទាល់។
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-left text-xs font-medium text-rose-600 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Primary Real Facebook OAuth Button */}
            <button
              type="button"
              onClick={() => handleContinueWithFacebook('rerequest')}
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#1877F2] py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/35 transition hover:-translate-y-0.5 hover:bg-[#166fe5]"
            >
              <Facebook className="h-5 w-5" />
              <span>Continue with Facebook</span>
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Official Meta OAuth 2.0 • Redirects directly back to TubeFlow</span>
            </div>

            {/* Collapsible Meta App ID Configuration (Auto-hidden when VITE_FACEBOOK_APP_ID is set in .env) */}
            {!envAppId && (
            <div className="border-t border-slate-900/10 pt-3 text-left dark:border-slate-400/15">
              <button
                type="button"
                onClick={() => setShowAppConfig((p) => !p)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-500 dark:text-slate-400"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>{metaAppId ? `Meta App ID: ${metaAppId}` : 'Configure Meta App ID'}</span>
              </button>

              {showAppConfig && (
                <div className="animate-fade-up mt-3 space-y-2.5 rounded-xl border border-slate-900/10 bg-slate-50 p-3.5 dark:border-slate-400/15 dark:bg-[#090d19]">
                  <div className="flex items-center justify-between">
                    <label htmlFor="meta-app-id-input" className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      Meta App ID
                    </label>
                    <a
                      href="https://developers.facebook.com/apps/"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-500 hover:underline"
                    >
                      <span>Meta Developers</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <input
                    id="meta-app-id-input"
                    type="text"
                    value={metaAppId}
                    onChange={(e) => {
                      setMetaAppId(e.target.value);
                      saveMetaAppId(e.target.value);
                    }}
                    placeholder="Paste your numeric Meta App ID..."
                    className="w-full rounded-lg border border-slate-900/10 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-blue-500 dark:border-slate-400/15 dark:bg-[#111829]"
                  />
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <code className="truncate font-mono text-[10.5px] text-slate-500">
                      Redirect URI: {redirectUri}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(redirectUri).catch(() => {});
                        onNotify('Redirect URI copied!');
                      }}
                      className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-indigo-500 hover:underline"
                    >
                      <Copy className="h-3 w-3" />
                      Copy
                    </button>
                  </div>
                </div>
              )}
            </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
