import type { FacebookConnection, FbPage } from '../types';

const GRAPH_VERSION = 'v21.0';
const APP_ID_STORAGE_KEY = 'pulsepost-meta-app-id';

export const FB_OAUTH_SCOPES = [
  'public_profile',
  'pages_show_list',
  'pages_read_engagement',
  'pages_read_user_content',
  'pages_manage_engagement',
  'pages_manage_posts',
  'ads_management',
  'ads_read',
].join(',');

// Public Meta App ID (safe to expose — it is not a secret). Used as a fallback so the
// "Connect Facebook" button redirects straight to Facebook on every device.
const DEFAULT_META_APP_ID = '1471316438487630';

export function getSavedMetaAppId(): string {
  const fromEnv = (import.meta.env.VITE_FACEBOOK_APP_ID as string | undefined)?.trim();
  if (fromEnv) return fromEnv;
  return localStorage.getItem(APP_ID_STORAGE_KEY)?.trim() || DEFAULT_META_APP_ID;
}

export function saveMetaAppId(appId: string) {
  localStorage.setItem(APP_ID_STORAGE_KEY, appId.trim());
}

export function getFacebookRedirectUri(): string {
  return `${window.location.origin}${window.location.pathname}`;
}

export function buildFacebookOAuthUrl(
  appId: string,
  authType: 'rerequest' | 'reauthenticate' = 'rerequest'
): string {
  const params = new URLSearchParams({
    client_id: appId.trim(),
    redirect_uri: getFacebookRedirectUri(),
    response_type: 'token',
    scope: FB_OAUTH_SCOPES,
    state: 'pulsepost_fb_oauth',
    auth_type: authType,
  });
  return `https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth?${params.toString()}`;
}

export function parseFacebookOAuthHash(): {
  accessToken: string | null;
  errorMessage: string | null;
} {
  const hash = window.location.hash;
  if (!hash || hash.length < 2) {
    // Also check query params for error_message from Facebook
    const searchParams = new URLSearchParams(window.location.search);
    const errDesc = searchParams.get('error_description') || searchParams.get('error_message');
    if (errDesc) {
      window.history.replaceState({}, document.title, window.location.pathname);
      return { accessToken: null, errorMessage: errDesc };
    }
    return { accessToken: null, errorMessage: null };
  }

  const params = new URLSearchParams(hash.slice(1));
  const state = params.get('state');
  const accessToken = params.get('access_token');
  const errorDesc = params.get('error_description') || params.get('error_message');

  if (state === 'pulsepost_fb_oauth' || accessToken || errorDesc) {
    window.history.replaceState({}, document.title, window.location.pathname);
    return {
      accessToken: accessToken || null,
      errorMessage: errorDesc || null,
    };
  }

  return { accessToken: null, errorMessage: null };
}

interface GraphAccountItem {
  id: string;
  name: string;
  fan_count?: number;
  access_token?: string;
  picture?: { data?: { url?: string } };
}

function formatFollowers(count?: number): string {
  if (typeof count !== 'number') return 'Page';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return String(count);
}

export async function fetchRealFacebookConnection(
  userAccessToken: string,
  mode: 'oauth' | 'graph-api'
): Promise<FacebookConnection> {
  let token = userAccessToken.trim();
  if (!token) {
    throw new Error('Missing Facebook Access Token.');
  }

  // Upgrade short-lived OAuth token to 60-day Long-Lived Token (+ Never-Expiring Page Tokens) if FACEBOOK_APP_SECRET is set
  try {
    const ex = await fetch('/api/fb/exchange-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken: token }),
    });
    if (ex.ok) {
      const exData = (await ex.json()) as { ok?: boolean; accessToken?: string };
      if (exData.ok && exData.accessToken) token = exData.accessToken;
    }
  } catch {
    // fallback to original token
  }

  const meRes = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/me?fields=id,name,picture.type(normal)&access_token=${encodeURIComponent(token)}`
  );
  const meData = (await meRes.json()) as {
    id?: string;
    name?: string;
    picture?: { data?: { url?: string } };
    error?: { message: string };
  };

  if (!meRes.ok || meData.error) {
    throw new Error(meData.error?.message || 'Facebook authentication failed. Please check your token or App ID.');
  }

  const allAccountItems: GraphAccountItem[] = [];
  let nextUrl: string | undefined =
    `https://graph.facebook.com/${GRAPH_VERSION}/me/accounts?fields=id,name,fan_count,access_token,picture.type(normal)&limit=100&access_token=${encodeURIComponent(token)}`;

  while (nextUrl) {
    const pagesRes = await fetch(nextUrl);
    const pagesData = (await pagesRes.json()) as {
      data?: GraphAccountItem[];
      paging?: { next?: string };
      error?: { message: string };
    };

    if (!pagesRes.ok || pagesData.error) {
      throw new Error(pagesData.error?.message || 'Could not fetch your Facebook Pages.');
    }

    if (Array.isArray(pagesData.data)) {
      allAccountItems.push(...pagesData.data);
    }
    nextUrl = pagesData.paging?.next;
  }

  const pages: FbPage[] = allAccountItems.map((p) => ({
    id: p.id,
    name: p.name,
    followers: formatFollowers(p.fan_count),
    status: 'Connected',
    accessToken: p.access_token,
    pictureUrl: p.picture?.data?.url || `https://graph.facebook.com/${GRAPH_VERSION}/${p.id}/picture?type=normal`,
  }));

  if (pages.length === 0) {
    throw new Error(
      'Connected to Facebook, but 0 Pages were returned. Make sure your Facebook account manages a Page and granted "pages_show_list" permission.'
    );
  }

  // Also fetch user's Ad Accounts for Marketing API Video Carousel (Post PE)
  let adAccounts: { id: string; name: string }[] = [];
  try {
    const adRes = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/me/adaccounts?fields=id,name,account_status&limit=20&access_token=${encodeURIComponent(token)}`
    );
    const adData = (await adRes.json()) as {
      data?: { id: string; name?: string; account_status?: number }[];
    };
    if (adRes.ok && Array.isArray(adData.data)) {
      adAccounts = adData.data
        .filter((a) => a.account_status === 1 || a.account_status === undefined)
        .map((a) => ({
          id: a.id,
          name: a.name || a.id,
        }));
    }
  } catch {
    // Non-fatal: organic fallback still works
  }

  // Check which permissions Facebook actually granted to this token
  let grantedPermissions: string[] = [];
  try {
    const permRes = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/me/permissions?access_token=${encodeURIComponent(token)}`
    );
    const permData = (await permRes.json()) as {
      data?: { permission?: string; status?: string }[];
    };
    if (permRes.ok && Array.isArray(permData.data)) {
      grantedPermissions = permData.data
        .filter((p) => p.status === 'granted' && typeof p.permission === 'string')
        .map((p) => p.permission as string);
    }
  } catch {
    // Non-fatal
  }

  return {
    profileName: meData.name || 'Facebook User',
    profileId: meData.id || '',
    profilePicture: meData.picture?.data?.url,
    userAccessToken: token,
    mode,
    connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    pages,
    selectedPageIds: pages.map((p) => p.id),
    adAccounts,
    grantedPermissions: grantedPermissions.length > 0 ? grantedPermissions : undefined,
  };
}
