import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { active } from './src/lib/subscription';
import { promisify } from 'node:util';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  addUserCardImage,
  addUserPostHistory,
  adminResetUserPassword,
  adminReviewPaymentRequest,
  adminUpdateUserSubscription,
  adminConsole, publicConfig, updateAvatar,
  approveIntentFromBakong,
  attachIntentKhqrMd5,
  createPaymentIntent,
  createUserAutoReplyRule,
  deleteUserAutoReplyRule,
  deleteUserCardImage,
  getAdminDashboardData,
  getAuthenticatedUser,
  getPaymentIntentStatus,
  getTelegramAlertChatId,
  getUserAutoReplyRules,
  getUserCardImages,
  getUserFbConnection,
  getUserPostHistory,
  isLinkProtected,
  loginAccount,
  processTelegramAbaMessage,
  recordActivity,
  registerAccount,
  requestPasswordReset,
  resetPasswordWithCode,
  runUserAutoReplyRuleNow,
  saveTelegramAlertChatId,
  saveUserFbConnection,
  startAutoReplyWorker,
  submitPaymentRequest,
  syncUserAutoReplyTokens,
  togglePostHistoryProtection,
  toggleUserAutoReplyRule,
  toPublicUser,
} from './server/adminStore';
import { checkBakongTransactionByMd5, generateDynamicBakongKhqr } from './server/khqr';
import { buildOtpEmail, buildReceiptEmail, isEmailConfigured, sendEmail } from './server/mailer';

const execFileAsync = promisify(execFile);
const localMergedVideos = new Map<string, string>();

async function downloadMergedMp4(targetUrl: string): Promise<string | null> {
  try {
    const id = `vid_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const outPath = path.join(os.tmpdir(), `${id}.mp4`);
    await execFileAsync(
      'yt-dlp',
      [
        '-f',
        'bv*[ext=mp4]+ba[ext=m4a]/bv*+ba/b[ext=mp4]/b',
        '--merge-output-format',
        'mp4',
        '--no-playlist',
        '--no-warnings',
        '--socket-timeout',
        '15',
        '-o',
        outPath,
        targetUrl,
      ],
      { maxBuffer: 10 * 1024 * 1024, timeout: 60_000 }
    );
    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 2000) {
      localMergedVideos.set(id, outPath);
      setTimeout(() => {
        localMergedVideos.delete(id);
        fs.unlink(outPath, () => {});
      }, 60 * 60 * 1000);
      return id;
    }
    return null;
  } catch {
    return null;
  }
}

interface YtDlpFormat {
  format_id?: string;
  url?: string;
  ext?: string;
  vcodec?: string | null;
  acodec?: string | null;
  height?: number;
  protocol?: string;
}

interface YtDlpInfo {
  title?: string;
  description?: string;
  thumbnail?: string;
  duration?: number;
  extractor_key?: string;
  url?: string;
  formats?: YtDlpFormat[];
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > 150 * 1024 * 1024) {
        reject(new Error('Payload too large (max 150MB)'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

function pickBestMp4Url(info: YtDlpInfo, allowLowRes = false): string | null {
  const formats = info.formats || [];
  const isHttp = (f: YtDlpFormat) =>
    Boolean(f.url && /^https?:\/\//i.test(f.url) && f.protocol !== 'm3u8_native' && f.protocol !== 'm3u8');

  // Progressive muxed formats (includes Facebook 'hd'/'sd' where vcodec/acodec are null/undefined, NOT 'none')
  const hasVideo = (f: YtDlpFormat) => f.vcodec !== 'none';
  const hasAudio = (f: YtDlpFormat) => f.acodec !== 'none';

  // Priority 1: Facebook progressive 'hd' (guaranteed muxed HD video + audio!)
  const fbHd = formats.find((f) => isHttp(f) && f.format_id === 'hd' && hasVideo(f) && hasAudio(f));
  if (fbHd?.url) return fbHd.url;

  // Priority 2: Combined MP4 with both video AND audio (prefer >= 720p HD unless allowLowRes)
  const combinedMp4 = formats
    .filter((f) => isHttp(f) && f.ext === 'mp4' && hasVideo(f) && hasAudio(f))
    .sort((a, b) => (b.height || 0) - (a.height || 0));

  if (combinedMp4[0]?.url && (allowLowRes || (combinedMp4[0].height || 0) >= 720)) {
    return combinedMp4[0].url;
  }

  // Priority 3: Any combined stream with both video AND audio (prefer >= 720p HD unless allowLowRes)
  const combinedAny = formats
    .filter((f) => isHttp(f) && hasVideo(f) && hasAudio(f))
    .sort((a, b) => (b.height || 0) - (a.height || 0));

  if (combinedAny[0]?.url && (allowLowRes || (combinedAny[0].height || 0) >= 720)) {
    return combinedAny[0].url;
  }

  if (allowLowRes) {
    const fbSd = formats.find((f) => isHttp(f) && f.format_id === 'sd' && hasVideo(f) && hasAudio(f));
    if (fbSd?.url) return fbSd.url;
    if (combinedMp4[0]?.url) return combinedMp4[0].url;
    if (combinedAny[0]?.url) return combinedAny[0].url;
  }

  // Never silently return a video-only stream without audio
  return null;
}

interface OgMetadata {
  finalUrl: string;
  ogUrl: string;
  title: string;
  description: string;
  image: string;
  video: string;
  directMedia?: { videoUrl: string; thumbUrl: string; photoUrl: string; videoId: string } | null;
}

function unwrapFacebookLoginUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('facebook.com') && parsed.pathname.startsWith('/login')) {
      const nextParam = parsed.searchParams.get('next');
      if (nextParam && /^https?:\/\//i.test(nextParam)) {
        return nextParam;
      }
    }
  } catch {
    // ignore malformed URL
  }
  return rawUrl;
}

async function resolveShareLinkMetadata(rawUrl: string): Promise<OgMetadata | null> {
  try {
    const resp = await fetch(rawUrl, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    const html = await resp.text();
    const matchMeta = (prop: string) => {
      const m =
        html.match(new RegExp(`property=["']${prop}["'][^>]*content=["']([^"']+)["']`, 'i')) ||
        html.match(new RegExp(`content=["']([^"']+)["'][^>]*property=["']${prop}["']`, 'i'));
      return m ? decodeHtmlEntities(m[1]) : '';
    };

    const canonicalMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
    const ogUrl = matchMeta('og:url') || (canonicalMatch ? decodeHtmlEntities(canonicalMatch[1]) : '');

    return {
      finalUrl: unwrapFacebookLoginUrl(resp.url || rawUrl),
      ogUrl: ogUrl ? unwrapFacebookLoginUrl(ogUrl) : '',
      title: matchMeta('og:title'),
      description: matchMeta('og:description'),
      image: matchMeta('og:image'),
      video: matchMeta('og:video:secure_url') || matchMeta('og:video:url') || matchMeta('og:video'),
      directMedia: parseFacebookMediaFromHtml(html),
    };
  } catch {
    return null;
  }
}

function getYtDlpExtraArgs(): string[] {
  const args: string[] = [];
  const proxy = (process.env.YTDLP_PROXY || '').trim();
  if (proxy) args.push('--proxy', proxy);

  const cookiesRaw = (process.env.FACEBOOK_COOKIES || process.env.YTDLP_COOKIES || '').trim();
  if (cookiesRaw) {
    try {
      const cookiePath = path.join(os.tmpdir(), 'tubeflow-ytdlp-cookies.txt');
      if (!fs.existsSync(cookiePath) || fs.readFileSync(cookiePath, 'utf8') !== cookiesRaw) {
        fs.writeFileSync(cookiePath, cookiesRaw, 'utf8');
      }
      args.push('--cookies', cookiePath);
    } catch {
      // ignore temp write error
    }
  }
  return args;
}

async function runYtDlp(targetUrl: string): Promise<YtDlpInfo> {
  const { stdout } = await execFileAsync(
    'yt-dlp',
    ['-J', '--no-playlist', '--no-warnings', '--socket-timeout', '8', ...getYtDlpExtraArgs(), targetUrl],
    { maxBuffer: 25 * 1024 * 1024, timeout: 14_000 }
  );
  return JSON.parse(stdout) as YtDlpInfo;
}

function unescapeFbJsonUrl(raw: string): string {
  return raw
    .replace(/\\\//g, '/')
    .replace(/\\u0025/gi, '%')
    .replace(/\\u0026/gi, '&')
    .replace(/&amp;/g, '&');
}

function parseFacebookMediaFromHtml(
  html: string
): { videoUrl: string; thumbUrl: string; photoUrl: string; videoId: string } | null {
  const patterns = [
    /"browser_native_hd_url":"(https?:[^"]+)"/i,
    /"browser_native_sd_url":"(https?:[^"]+)"/i,
    /"playable_url_quality_hd":"(https?:[^"]+)"/i,
    /"playable_url":"(https?:[^"]+)"/i,
    /"hd_src_no_ratelimit":"(https?:[^"]+)"/i,
    /"sd_src_no_ratelimit":"(https?:[^"]+)"/i,
    /"hd_src":"(https?:[^"]+)"/i,
    /"sd_src":"(https?:[^"]+)"/i,
    /"video_url":"(https?:[^"]+)"/i,
    /property="og:video(?::secure_url|:url)?"\s+content="(https?:[^"]+)"/i,
  ];
  let foundVideo = '';
  for (const pat of patterns) {
    const m = html.match(pat);
    if (m?.[1]) {
      foundVideo = unescapeFbJsonUrl(m[1]);
      break;
    }
  }
  if (!foundVideo) {
    const redirMatch = html.match(/\/video_redirect\/\?src=([^"'&]+)/i);
    if (redirMatch?.[1]) {
      try {
        foundVideo = decodeURIComponent(redirMatch[1]);
      } catch {
        // ignore malformed redirect URL
      }
    }
  }
  const vidIdMatch =
    html.match(/"video_id":"(\d{8,22})"/i) ||
    html.match(/\/videos\/(\d{8,22})/i) ||
    html.match(/\/reel\/(\d{8,22})/i);
  const videoId = vidIdMatch?.[1] || '';

  const thumbMatch =
    html.match(/"preferred_thumbnail":\{"image":\{"uri":"(https?:[^"]+)"/i) ||
    html.match(/"thumbnailImage":\{"uri":"(https?:[^"]+)"/i) ||
    html.match(/property="og:image"\s+content="(https?:[^"]+)"/i);
  const thumbUrl = thumbMatch?.[1] ? unescapeFbJsonUrl(thumbMatch[1]) : '';

  const photoMatch =
    html.match(/"viewer_image":\{"height":\d+,"width":\d+,"uri":"(https?:[^"]+)"/i) ||
    html.match(/"photo_image":\{"uri":"(https?:[^"]+)"/i) ||
    html.match(/"image":\{"uri":"(https?:\\\/\\\/scontent[^"]+)"/i);
  const photoUrl = photoMatch?.[1] ? unescapeFbJsonUrl(photoMatch[1]) : '';

  if (!foundVideo && !videoId && !photoUrl) return null;
  return { videoUrl: foundVideo, thumbUrl, photoUrl, videoId };
}

async function extractFacebookDirectMediaFromHtml(
  targetUrl: string
): Promise<{ videoUrl: string; thumbUrl: string; photoUrl: string; videoId: string } | null> {
  const cleanUrl = unwrapFacebookLoginUrl(targetUrl);
  const candidateUrls = [cleanUrl];
  try {
    const parsedUrl = new URL(cleanUrl);
    if (parsedUrl.hostname.includes('facebook.com')) {
      const mUrl = new URL(cleanUrl);
      mUrl.hostname = 'm.facebook.com';
      if (!candidateUrls.includes(mUrl.toString())) candidateUrls.push(mUrl.toString());
      const mbUrl = new URL(cleanUrl);
      mbUrl.hostname = 'mbasic.facebook.com';
      if (!candidateUrls.includes(mbUrl.toString())) candidateUrls.push(mbUrl.toString());
    }
  } catch {
    // ignore invalid URL
  }
  const userAgents = [
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  ];
  for (const candidate of candidateUrls) {
    for (const ua of userAgents) {
      try {
        const resp = await fetch(candidate, {
          redirect: 'follow',
          headers: {
            'User-Agent': ua,
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
          },
        });
        const html = await resp.text();
        const parsed = parseFacebookMediaFromHtml(html);
        if (parsed) return parsed;
      } catch {
        // try next UA
      }
    }
  }
  return null;
}

const mediaSessions = new Map<string,{token:string; until:number}>();
function grantMedia(req: IncomingMessage,res: ServerResponse,token:string) {
  const now = Date.now();
  for (const [id,session] of mediaSessions) if (session.until <= now) mediaSessions.delete(id);
  const handle = crypto.createHash('sha256').update(token).digest('hex');
  mediaSessions.set(handle,{token,until:now+3600000});
  const secure = req.headers['x-forwarded-proto'] === 'https' || 'encrypted' in req.socket;
  res.setHeader('Set-Cookie', 'tf_media='+handle+'; Path=/api/; HttpOnly; SameSite=Strict; Max-Age=3600'+(secure?'; Secure':''));
}

function extractBearerToken(req: IncomingMessage): string {
  const auth = req.headers.authorization || '';
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return '';
}

const authRateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(req: IncomingMessage, bucketPrefix: string, maxReq: number, windowMs: number): boolean {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = fwd || req.socket?.remoteAddress || 'unknown';
  const key = `${bucketPrefix}:${ip}`;
  const now = Date.now();
  const existing = authRateBuckets.get(key);
  if (!existing || now > existing.resetAt) {
    authRateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    if (authRateBuckets.size > 5000) authRateBuckets.clear();
    return true;
  }
  existing.count += 1;
  return existing.count <= maxReq;
}

function registerTubeFlowMiddlewares(middlewares: Connect.Server) {
      // Global Security Headers + Brute-Force Rate Limiting
      middlewares.use((req, res, next) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Frame-Options', 'SAMEORIGIN');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

        const urlPath = (req.url || '').split('?')[0];
        // Media elements cannot send a bearer header. Only admit their scoped media session.
        const media = /^\/api\/(?:proxy-media|local-video)(?:\/|$)/i.test(urlPath);
        const paidTool = /^\/api\/(?:publish-fb-page|resolve-video|auto-reply|fb\/page-posts|user\/card-images|posts\/(?:insights|toggle-protect)|subscription\/check)(?:\/|$)/i.test(urlPath);
        if (media || paidTool) {
          const handle = req.headers.cookie?.match(/(?:^|;\s*)tf_media=([a-f0-9]+)/)?.[1];
          const session = media && handle ? mediaSessions.get(handle) : undefined;
          const bearer = extractBearerToken(req) || (session && session.until > Date.now() ? session.token : '');
          const member = bearer && getAuthenticatedUser(bearer)?.user;
          if (!member) return sendJson(res,401,{ok:false,error:'Sign in required'});
          if (!active(member)) return sendJson(res,403,{ok:false,error:'Subscription expired. Please renew.',code:'SUBSCRIPTION_REQUIRED'});
          if (urlPath === '/api/subscription/check') {
            res.setHeader('Cache-Control','no-store');
            if(publicConfig().maintenance && member.role!=='admin') return sendJson(res,503,{ok:false,error:'Maintenance in progress'});
            return sendJson(res,200,{ok:true});
          }
          if (urlPath === '/api/resolve-video') grantMedia(req,res,bearer);
        }
        if (urlPath.startsWith('/api/') && !/^\/api\/(auth\/|admin\/|studio\/config$|telegram\/|payment\/(status|verify-bakong)$)/.test(urlPath)
          && publicConfig().maintenance && getAuthenticatedUser(extractBearerToken(req))?.user.role !== 'admin')
          return sendJson(res,503,{ok:false,error:'Maintenance in progress'});
        if (
          req.method === 'POST' &&
          (urlPath.startsWith('/api/auth/login') ||
            urlPath.startsWith('/api/auth/register') ||
            urlPath.startsWith('/api/auth/forgot') ||
            urlPath.startsWith('/api/auth/reset'))
        ) {
          if (!checkRateLimit(req, 'auth', 25, 5 * 60 * 1000)) {
            return sendJson(res, 429, {
              ok: false,
              error: 'សំណើច្រើនពេក — សូមរង់ចាំ ៥ នាទី មុនព្យាយាមម្ដងទៀត។',
            });
          }
        }
        return next();
      });

      // ================= AUTH, PAYMENT & ADMIN API =================
      middlewares.use('/api/media/logout',(req,res)=>{
        const key=req.headers.cookie?.match(/(?:^|;\s*)tf_media=([a-f0-9]+)/)?.[1];
        if(key)mediaSessions.delete(key);
        res.setHeader('Set-Cookie','tf_media=; Path=/api/; HttpOnly; Max-Age=0');
        return sendJson(res,200,{ok:true});
      });
      middlewares.use('/api/studio/config', (req,res) => sendJson(res,200, publicConfig()));
      middlewares.use('/api/admin/console', async (req,res) => {
        try {
          if (!['GET','POST'].includes(req.method || '')) return sendJson(res,405,{ok:false});
          const data=adminConsole(extractBearerToken(req),req.method==='POST'?await readJsonBody(req):undefined);
          return sendJson(res,data.ok?200:400,data);
        } catch { return sendJson(res,400,{ok:false,error:'Invalid settings'}); }
      });
      middlewares.use('/api/user/avatar', async (req,res) => {
        try {
          if(req.method!=='POST') return sendJson(res,405,{ok:false});
          const data=updateAvatar(extractBearerToken(req),(await readJsonBody(req)).avatar);
          return sendJson(res,data.ok?200:400,data);
        } catch { return sendJson(res,400,{ok:false}); }
      });

      middlewares.use('/api/auth/register', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const result = registerAccount(
            String(body.email || ''),
            String(body.password || ''),
            typeof body.name === 'string' ? body.name : undefined,
            typeof body.referralCode === 'string' ? body.referralCode : undefined
          );
          return sendJson(res, result.ok ? 200 : 400, result);
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Register failed' });
        }
      });

      middlewares.use('/api/auth/login', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const result = loginAccount(String(body.email || ''), String(body.password || ''));
          return sendJson(res, result.ok ? 200 : 401, result);
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Login failed' });
        }
      });

      middlewares.use('/api/auth/forgot', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const r = requestPasswordReset(String(body.email || ''));
          if (!r.ok) return sendJson(res, 429, r);
          const emailMode = isEmailConfigured();
          if (r.sent) {
            let emailed = false;
            if (emailMode) {
              const mail = buildOtpEmail(r.userName, r.code);
              const sent = await sendEmail({ to: r.userEmail, ...mail });
              emailed = sent.ok;
              if (!sent.ok) console.log('[TubeFlow Mail] OTP email failed:', sent.error);
            }
            const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
            const chatId = getTelegramAlertChatId();
            if (botToken && chatId) {
              // When the OTP was emailed, never leak the code to the group; only notify.
              const lines = emailed
                ? [
                    '🔐 <b>សំណើកំណត់ពាក្យសម្ងាត់ឡើងវិញ — TubeFlow</b>',
                    `📧 <code>${r.userEmail}</code>`,
                    '✅ បានផ្ញើកូដ OTP ទៅអ៊ីមែលរបស់អតិថិជនហើយ។',
                  ]
                : [
                    '🔐 <b>សំណើកំណត់ពាក្យសម្ងាត់ឡើងវិញ — TubeFlow</b>',
                    `👤 ${r.userName}`,
                    `📧 <code>${r.userEmail}</code>`,
                    `🔑 កូដ៖ <code>${r.code}</code> (ផុតកំណត់ក្នុង ៣០ នាទី)`,
                    'សូមផ្ញើកូដនេះទៅអតិថិជន បន្ទាប់ពីបញ្ជាក់អត្តសញ្ញាណ។',
                  ];
              fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: chatId, parse_mode: 'HTML', text: lines.join('\n') }),
              }).catch(() => {});
            }
            return sendJson(res, 200, { ok: true, via: emailed ? 'email' : 'admin' });
          }
          // Same shape whether or not the account exists (no account enumeration)
          return sendJson(res, 200, { ok: true, via: emailMode ? 'email' : 'admin' });
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Request failed' });
        }
      });

      middlewares.use('/api/auth/reset', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const r = resetPasswordWithCode(String(body.email || ''), String(body.code || ''), String(body.password || ''));
          return sendJson(res, r.ok ? 200 : 400, r);
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Reset failed' });
        }
      });

      middlewares.use('/api/auth/me', async (req, res, next) => {
        if (req.method !== 'GET') return next();
        const token = extractBearerToken(req);
        const auth = getAuthenticatedUser(token);
        if (!auth) return sendJson(res, 401, { ok: false, error: 'Not authenticated' });
        res.setHeader('Cache-Control','no-store');
        if(active(auth.user)) grantMedia(req,res,token);
        else res.setHeader('Set-Cookie','tf_media=; Path=/api/; HttpOnly; Max-Age=0');
        return sendJson(res, 200, { ok: true, serverNow:Date.now(), user: toPublicUser(auth.user, token) });
      });

      middlewares.use('/api/payment/create-intent', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const body = await readJsonBody(req);
          const result = createPaymentIntent(token, String(body.planId || 'standard'),String(body.promo||''));
          if (!result.ok) return sendJson(res, 401, result);

          const khqr = await generateDynamicBakongKhqr({
            amountUsd: result.intent.expectedAmount,
            billNumber: result.intent.refCode,
          });
          attachIntentKhqrMd5(result.intent.refCode, khqr.md5);
          return sendJson(res, 200, {
            ok: true,
            intent: { ...result.intent, khqrMd5: khqr.md5 },
            khqr,
          });
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Intent failed' });
        }
      });

      middlewares.use('/api/payment/verify-bakong', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const body = await readJsonBody(req);
          const refCode = String(body.refCode || '');
          const st = getPaymentIntentStatus(token, refCode);
          if (!st.ok) return sendJson(res, 404, st);
          if (st.status === 'approved') {
            return sendJson(res, 200, { ok: true, paid: true, user: st.user });
          }
          if (!st.intent.khqrMd5) {
            return sendJson(res, 400, { ok: false, error: 'Missing KHQR MD5' });
          }
          const check = await checkBakongTransactionByMd5(st.intent.khqrMd5);
          if (!check.ok) {
            return sendJson(res, 200, { ok: false, paid: false, error: check.error });
          }
          if (!check.paid) {
            return sendJson(res, 200, { ok: true, paid: false });
          }
          const unlocked = approveIntentFromBakong(token, refCode, check.amount || 0);
          if (!unlocked.ok) return sendJson(res, 400, unlocked);

          // Send formatted Khmer receipt alert to Telegram Group/Channel if configured
          const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
          const alertChatId = getTelegramAlertChatId();
          if (botToken && alertChatId && unlocked.receipt) {
            const rc = unlocked.receipt;
            const fmtDate = (iso: string) => {
              const d = new Date(iso);
              const pad = (n: number) => String(n).padStart(2, '0');
              return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
            };
            const fmtDayOnly = (iso: string) => {
              const d = new Date(iso);
              const pad = (n: number) => String(n).padStart(2, '0');
              return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
            };
            const alertText = [
              `🎉 <b>ទទួលបានការទូទាត់ជោគជ័យ — TubeFlow Studio</b>`,
              `━━━━━━━━━━━━━━━━━━`,
              `👤 <b>អតិថិជន៖</b> ${rc.userName}`,
              `📧 <b>គណនី៖</b> <code>${rc.userEmail}</code>`,
              `📦 <b>កញ្ចប់៖</b> <b>${rc.planName}</b> (${rc.durationDays} ថ្ងៃ)`,
              `💵 <b>ទឹកប្រាក់៖</b> <b>$${rc.amount} USD</b> (Bakong KHQR)`,
              `🔑 <b>កូដបញ្ជាក់៖</b> <code>${rc.refCode}</code>`,
              `━━━━━━━━━━━━━━━━━━`,
              `📅 <b>ថ្ងៃបើកសិទ្ធិ៖</b> ${fmtDate(rc.paidAt)}`,
              `⏳ <b>ថ្ងៃផុតកំណត់៖</b> <b>${fmtDayOnly(rc.paidUntil)}</b>`,
              `🔓 <b>ស្ថានភាព៖</b> បានដោះសោមុខងារស្វ័យប្រវត្តិ 100% ✅`,
            ].join('\n');

            fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: alertChatId,
                text: alertText,
                parse_mode: 'HTML',
              }),
            }).catch(() => {});
          }

          if (unlocked.receipt && isEmailConfigured()) {
            const mail = buildReceiptEmail({
              userName: unlocked.receipt.userName,
              planName: unlocked.receipt.planName,
              amount: unlocked.receipt.amount,
              method: 'Bakong KHQR',
              refCode: unlocked.receipt.refCode,
              paidUntil: unlocked.receipt.paidUntil,
            });
            sendEmail({ to: unlocked.receipt.userEmail, ...mail }).catch(() => {});
          }

          return sendJson(res, 200, { ok: true, paid: true, user: unlocked.user });
        } catch (err) {
          return sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Verify failed' });
        }
      });

      middlewares.use('/api/payment/status', async (req, res, next) => {
        if (req.method !== 'GET') return next();
        try {
          const token = extractBearerToken(req);
          const parsedUrl = new URL(req.url || '/', 'http://localhost');
          const refCode = parsedUrl.searchParams.get('ref') || '';
          const result = getPaymentIntentStatus(token, refCode);
          return sendJson(res, result.ok ? 200 : 404, result);
        } catch {
          return sendJson(res, 400, { ok: false, error: 'Status check failed' });
        }
      });

      // Telegram Webhook for ABA Bank Instant Auto-Unlock
      middlewares.use('/api/telegram/aba-webhook', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const update = await readJsonBody(req);
          const msgObj = (update.message || update.channel_post || update.edited_message) as
            | { text?: string; caption?: string; chat?: { id?: number | string } }
            | undefined;
          const text = msgObj?.text || msgObj?.caption || '';
          const chatId = msgObj?.chat?.id;
          if (chatId) {
            saveTelegramAlertChatId(chatId);
          }
          const result = processTelegramAbaMessage(text);
          console.log('[TubeFlow ABA Webhook]', result.matched ? 'UNLOCKED' : result.reason, text.slice(0, 100));

          const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
          if (botToken && chatId && /^\/(start|connect)/i.test(text.trim())) {
            fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: chatId,
                text: `✅ <b>ភ្ជាប់គ្រុបទទួលសារ TubeFlow Studio ជោគជ័យ!</b>\nរាល់ការទូទាត់តាម <b>Bakong KHQR</b> និង <b>ABA Pay</b> នឹងលោតសាររាយការណ៍ចូលទីនេះដោយស្វ័យប្រវត្តិ។\n<code>Chat ID: ${chatId}</code>`,
                parse_mode: 'HTML',
              }),
            }).catch(() => {});
          }
          if (result.matched && isEmailConfigured()) {
            const mail = buildReceiptEmail({
              userName: result.userName,
              planName: result.planName,
              amount: result.amount,
              method: 'ABA Pay',
              refCode: result.refCode,
              paidUntil: result.paidUntil,
            });
            sendEmail({ to: result.userEmail, ...mail }).catch(() => {});
          }
          if (result.matched && botToken && chatId) {
            const fmtDate = (iso: string) => {
              const d = new Date(iso);
              const pad = (n: number) => String(n).padStart(2, '0');
              return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
            };
            const fmtDayOnly = (iso: string) => {
              const d = new Date(iso);
              const pad = (n: number) => String(n).padStart(2, '0');
              return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
            };
            const alertText = [
              `🎉 <b>ទទួលបានការទូទាត់ជោគជ័យ — TubeFlow Studio</b>`,
              `━━━━━━━━━━━━━━━━━━`,
              `👤 <b>អតិថិជន៖</b> ${result.userName}`,
              `📧 <b>គណនី៖</b> <code>${result.userEmail}</code>`,
              `📦 <b>កញ្ចប់៖</b> <b>${result.planName}</b> (${result.durationDays} ថ្ងៃ)`,
              `💵 <b>ទឹកប្រាក់៖</b> <b>$${result.amount} USD</b> (ABA Pay)`,
              `🔑 <b>កូដបញ្ជាក់៖</b> <code>${result.refCode}</code>`,
              `━━━━━━━━━━━━━━━━━━`,
              `📅 <b>ថ្ងៃបើកសិទ្ធិ៖</b> ${fmtDate(result.paidAt)}`,
              `⏳ <b>ថ្ងៃផុតកំណត់៖</b> <b>${fmtDayOnly(result.paidUntil)}</b>`,
              `🔓 <b>ស្ថានភាព៖</b> បានដោះសោមុខងារស្វ័យប្រវត្តិ 100% ✅`,
            ].join('\n');

            fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: chatId,
                text: alertText,
                parse_mode: 'HTML',
              }),
            }).catch(() => {});
          } else if (!result.matched && 'underpaid' in result && result.underpaid && botToken && chatId) {
            const warnText = [
              `⚠️ <b>ទូទាត់មិនគ្រប់ចំនួន — មិនបានដោះសោទេ 🔒</b>`,
              `━━━━━━━━━━━━━━━━━━`,
              `👤 <b>អតិថិជន៖</b> ${result.userName}`,
              `📧 <b>គណនី៖</b> <code>${result.userEmail}</code>`,
              `📦 <b>កញ្ចប់៖</b> ${result.planName} ($${result.expectedAmount})`,
              `💵 <b>ទឹកប្រាក់បានបាញ់៖</b> $${result.paidAmount} USD`,
              `❌ <b>នៅខ្វះ៖</b> <b>$${result.missingAmount} USD</b>`,
              `🔑 <b>កូដ៖</b> <code>${result.refCode}</code>`,
            ].join('\n');

            fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: chatId,
                text: warnText,
                parse_mode: 'HTML',
              }),
            }).catch(() => {});
          }
          return sendJson(res, 200, { ok: true, ...result });
        } catch {
          return sendJson(res, 200, { ok: true });
        }
      });

      middlewares.use('/api/admin/telegram-setup', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const auth = getAuthenticatedUser(token);
          if (!auth || auth.user.role !== 'admin') {
            return sendJson(res, 403, { ok: false, error: 'Admin access required.' });
          }
          const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
          if (!botToken) {
            return sendJson(res, 400, {
              ok: false,
              error: 'មិនទាន់មាន TELEGRAM_BOT_TOKEN នៅក្នុង Render Environment Variables ទេ។',
            });
          }
          const host = req.headers.host || 'tubeflow.space';
          const proto = host.includes('localhost') ? 'http' : 'https';
          const webhookUrl = `${proto}://${host}/api/telegram/aba-webhook`;
          const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/setWebhook`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: webhookUrl }),
          });
          const tgData = (await tgRes.json()) as { ok?: boolean; description?: string };
          return sendJson(res, tgData.ok ? 200 : 400, {
            ok: Boolean(tgData.ok),
            webhookUrl,
            description: tgData.description || '',
          });
        } catch (err) {
          return sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Setup failed' });
        }
      });

      middlewares.use('/api/payment/submit', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const body = await readJsonBody(req);
          const result = submitPaymentRequest(token, {
            planName: String(body.planName || 'Pro Studio'),
            amount: String(body.amount || '$24'),
            durationDays: Number(body.durationDays || 30),
            note: String(body.note || ''),
            slipDataUrl: typeof body.slipDataUrl === 'string' ? body.slipDataUrl : undefined,
          });
          return sendJson(res, result.ok ? 200 : 401, result);
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Submit payment failed' });
        }
      });

      middlewares.use('/api/fb/exchange-token', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const shortToken = String(body.accessToken || '').trim();
          const appId = (process.env.VITE_FACEBOOK_APP_ID || '1471316438487630').trim();
          const appSecret = (process.env.FACEBOOK_APP_SECRET || '').trim();
          if (!shortToken) return sendJson(res, 400, { ok: false, error: 'Missing accessToken' });
          if (!appSecret) {
            console.log('[TubeFlow FB] FACEBOOK_APP_SECRET not set in env — token stays short-lived (~2h)');
            return sendJson(res, 200, { ok: true, accessToken: shortToken, longLived: false });
          }
          const url =
            `https://graph.facebook.com/v21.0/oauth/access_token` +
            `?grant_type=fb_exchange_token` +
            `&client_id=${encodeURIComponent(appId)}` +
            `&client_secret=${encodeURIComponent(appSecret)}` +
            `&fb_exchange_token=${encodeURIComponent(shortToken)}`;
          const r = await fetch(url);
          const d = (await r.json()) as { access_token?: string; error?: { message?: string } };
          if (r.ok && d.access_token) {
            console.log('[TubeFlow FB] Upgraded token to 60-day Long-Lived + Permanent Page Tokens');
            return sendJson(res, 200, { ok: true, accessToken: d.access_token, longLived: true });
          }
          console.log('[TubeFlow FB] Token exchange failed:', d.error?.message || r.status);
          return sendJson(res, 200, { ok: true, accessToken: shortToken, longLived: false });
        } catch {
          return sendJson(res, 200, { ok: false });
        }
      });

      middlewares.use('/api/user/card-images', async (req, res, next) => {
        const token = extractBearerToken(req);
        if (req.method === 'GET') {
          const result = getUserCardImages(token);
          return sendJson(res, result.ok ? 200 : 401, result);
        }
        if (req.method === 'POST') {
          try {
            const body = await readJsonBody(req);
            const result = addUserCardImage(token, {
              dataUrl: String(body.dataUrl || ''),
              label: typeof body.label === 'string' ? body.label : undefined,
            });
            return sendJson(res, result.ok ? 200 : 400, result);
          } catch (err) {
            return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Save image failed' });
          }
        }
        if (req.method === 'DELETE') {
          const parsed = new URL(req.url || '/', 'http://localhost');
          const id = parsed.searchParams.get('id') || '';
          const result = deleteUserCardImage(token, id);
          return sendJson(res, result.ok ? 200 : 401, result);
        }
        return next();
      });

      middlewares.use('/api/fb/connection', async (req, res, next) => {
        const token = extractBearerToken(req);
        if (req.method === 'GET') {
          const result = getUserFbConnection(token);
          return sendJson(res, result.ok ? 200 : 401, result);
        }
        if (req.method === 'POST') {
          try {
            const body = await readJsonBody(req);
            const result = saveUserFbConnection(token, body.fbConnection ?? null);
            return sendJson(res, result.ok ? 200 : 401, result);
          } catch (err) {
            return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Save FB failed' });
          }
        }
        return next();
      });

      startAutoReplyWorker();

      middlewares.use('/api/fb/page-posts', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const pageId = String(body.pageId || '').trim();
          const pageAccessToken = String(body.pageAccessToken || '').trim();
          if (!pageId || !pageAccessToken) {
            return sendJson(res, 400, { ok: false, error: 'Missing pageId or pageAccessToken' });
          }
          const url =
            `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/posts` +
            `?fields=id,message,created_time,full_picture,permalink_url&limit=20` +
            `&access_token=${encodeURIComponent(pageAccessToken)}`;
          const r = await fetch(url);
          const data = (await r.json()) as {
            data?: { id: string; message?: string; created_time?: string; full_picture?: string; permalink_url?: string }[];
            error?: { message?: string };
          };
          if (!r.ok || !Array.isArray(data.data)) {
            return sendJson(res, 400, { ok: false, error: data.error?.message || 'មិនអាចទាញផុសពីផេកបានទេ។' });
          }
          return sendJson(res, 200, { ok: true, posts: data.data });
        } catch (err) {
          return sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Fetch posts failed' });
        }
      });

      middlewares.use('/api/auto-reply/rules', async (req, res, next) => {
        const token = extractBearerToken(req);
        if (req.method === 'GET') {
          const result = getUserAutoReplyRules(token);
          return sendJson(res, result.ok ? 200 : 401, result);
        }
        if (req.method === 'POST') {
          try {
            const body = await readJsonBody(req);
            const result = await createUserAutoReplyRule(token, {
              pageId: String(body.pageId || ''),
              pageName: String(body.pageName || ''),
              pageAccessToken: String(body.pageAccessToken || ''),
              postId: String(body.postId || ''),
              postPreview: String(body.postPreview || ''),
              replyMessage: String(body.replyMessage || ''),
              delaySeconds: Number(body.delaySeconds || 0),
              replyAll: body.replyAll !== false,
              keywords: typeof body.keywords === 'string' ? body.keywords : '',
              autoLike: Boolean(body.autoLike),
              autoInbox: Boolean(body.autoInbox),
              inboxMessage: typeof body.inboxMessage === 'string' ? body.inboxMessage : '',
            });
            return sendJson(res, result.ok ? 200 : 400, result);
          } catch (err) {
            return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Create rule failed' });
          }
        }
        return next();
      });

      middlewares.use('/api/auto-reply/toggle', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const body = await readJsonBody(req);
          const result = toggleUserAutoReplyRule(token, String(body.id || ''));
          return sendJson(res, result.ok ? 200 : 400, result);
        } catch {
          return sendJson(res, 400, { ok: false, error: 'Toggle failed' });
        }
      });

      middlewares.use('/api/auto-reply/delete', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const body = await readJsonBody(req);
          const result = deleteUserAutoReplyRule(token, String(body.id || ''));
          return sendJson(res, result.ok ? 200 : 400, result);
        } catch {
          return sendJson(res, 400, { ok: false, error: 'Delete failed' });
        }
      });

      middlewares.use('/api/auto-reply/run-now', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const body = await readJsonBody(req);
          const freshToken = typeof body.pageAccessToken === 'string' ? body.pageAccessToken : undefined;
          const result = await runUserAutoReplyRuleNow(token, String(body.id || ''), freshToken);
          return sendJson(res, result.ok ? 200 : 400, result);
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Run failed' });
        }
      });

      middlewares.use('/api/auto-reply/sync-tokens', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const body = await readJsonBody(req);
          const pageTokens =
            body.pageTokens && typeof body.pageTokens === 'object' ? (body.pageTokens as Record<string, string>) : {};
          const result = syncUserAutoReplyTokens(token, pageTokens);
          return sendJson(res, result.ok ? 200 : 400, result);
        } catch {
          return sendJson(res, 400, { ok: false, error: 'Sync failed' });
        }
      });

      middlewares.use('/api/posts/history', async (req, res, next) => {
        const token = extractBearerToken(req);
        if (req.method === 'GET') {
          const result = getUserPostHistory(token);
          return sendJson(res, result.ok ? 200 : 401, result);
        }
        if (req.method === 'POST') {
          try {
            const body = await readJsonBody(req);
            const result = addUserPostHistory(token, {
              pageName: String(body.pageName || ''),
              mode: String(body.mode || 'Post'),
              caption: String(body.caption || ''),
              postId: typeof body.postId === 'string' ? body.postId : undefined,
              postUrl: typeof body.postUrl === 'string' ? body.postUrl : undefined,
              scheduledAt: typeof body.scheduledAt === 'string' ? body.scheduledAt : undefined,
              status: body.status === 'scheduled' ? 'scheduled' : 'published',
              isProtected: Boolean(body.isProtected),
            });
            return sendJson(res, result.ok ? 200 : 401, result);
          } catch (err) {
            return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Save history failed' });
          }
        }
        return next();
      });

      middlewares.use('/api/posts/toggle-protect', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const body = await readJsonBody(req);
          const result = togglePostHistoryProtection(token, String(body.id || ''));
          return sendJson(res, result.ok ? 200 : 400, result);
        } catch {
          return sendJson(res, 400, { ok: false, error: 'Toggle protect failed' });
        }
      });

      middlewares.use('/api/posts/insights', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const posts = Array.isArray(body.posts)
            ? (body.posts as { id: string; pageName?: string; postId?: string }[]).slice(0, 20)
            : [];
          const fbPages = Array.isArray(body.fbPages)
            ? (body.fbPages as { id: string; name?: string; accessToken?: string }[])
            : [];

          const insights: Record<string, { views: number; likes: number; comments: number; shares: number }> = {};

          await Promise.all(
            posts.map(async (post) => {
              const pid = String(post.postId || '').trim();
              if (!pid) return;
              const pagePrefix = pid.includes('_') ? pid.split('_')[0] : '';
              const matchedPage =
                fbPages.find((p) => p.accessToken && pagePrefix && p.id === pagePrefix) ||
                fbPages.find(
                  (p) =>
                    p.accessToken &&
                    post.pageName &&
                    p.name &&
                    p.name.toLowerCase() === post.pageName.toLowerCase()
                ) ||
                fbPages.find((p) => p.accessToken);
              const pageToken = matchedPage?.accessToken;
              if (!pageToken) return;

              let likes = 0;
              let comments = 0;
              let shares = 0;
              let views = 0;

              try {
                const engRes = await fetch(
                  `https://graph.facebook.com/v21.0/${encodeURIComponent(pid)}?fields=likes.summary(true).limit(0),comments.summary(true).limit(0),shares&access_token=${encodeURIComponent(pageToken)}`
                );
                const engData = (await engRes.json()) as {
                  likes?: { summary?: { total_count?: number } };
                  comments?: { summary?: { total_count?: number } };
                  shares?: { count?: number };
                };
                likes = Number(engData.likes?.summary?.total_count || 0);
                comments = Number(engData.comments?.summary?.total_count || 0);
                shares = Number(engData.shares?.count || 0);
              } catch {
                // ignore engagement fetch error
              }

              try {
                const insRes = await fetch(
                  `https://graph.facebook.com/v21.0/${encodeURIComponent(pid)}/insights?metric=post_video_views,post_impressions_unique,post_impressions&access_token=${encodeURIComponent(pageToken)}`
                );
                const insData = (await insRes.json()) as {
                  data?: { name: string; values?: { value?: number }[] }[];
                };
                if (Array.isArray(insData.data)) {
                  const getVal = (name: string) =>
                    Number(insData.data?.find((m) => m.name === name)?.values?.[0]?.value || 0);
                  views = getVal('post_video_views') || getVal('post_impressions') || getVal('post_impressions_unique') || 0;
                }
              } catch {
                // ignore insights fetch error
              }

              insights[post.id] = { views, likes, comments, shares };
            })
          );

          return sendJson(res, 200, { ok: true, insights });
        } catch {
          return sendJson(res, 200, { ok: true, insights: {} });
        }
      });

      middlewares.use('/api/activity/log', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const body = await readJsonBody(req);
          recordActivity(token, String(body.action || 'Activity'), String(body.detail || ''), {
            incrementPosts: typeof body.incrementPosts === 'number' ? body.incrementPosts : undefined,
            connectedPagesCount:
              typeof body.connectedPagesCount === 'number' ? body.connectedPagesCount : undefined,
          });
          return sendJson(res, 200, { ok: true });
        } catch {
          return sendJson(res, 200, { ok: false });
        }
      });

      middlewares.use('/api/admin/overview', async (req, res, next) => {
        if (req.method !== 'GET') return next();
        const token = extractBearerToken(req);
        const result = getAdminDashboardData(token);
        return sendJson(res, result.ok ? 200 : 403, result);
      });

      middlewares.use('/api/admin/user-access', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const body = await readJsonBody(req);
          const result = adminUpdateUserSubscription(token, String(body.userId || ''), {
            paid: Boolean(body.paid),
            plan: typeof body.plan === 'string' ? body.plan : undefined,
            durationDays: typeof body.durationDays === 'number' ? body.durationDays : undefined,
          });
          return sendJson(res, result.ok ? 200 : 403, result);
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Update failed' });
        }
      });

      middlewares.use('/api/admin/payment-review', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const body = await readJsonBody(req);
          const decision = body.decision === 'approved' ? 'approved' : 'rejected';
          const result = adminReviewPaymentRequest(token, String(body.paymentId || ''), decision);
          return sendJson(res, result.ok ? 200 : 403, result);
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Review failed' });
        }
      });

      middlewares.use('/api/admin/reset-password', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const token = extractBearerToken(req);
          const body = await readJsonBody(req);
          const result = adminResetUserPassword(
            token,
            String(body.userId || ''),
            String(body.newPassword || '')
          );
          return sendJson(res, result.ok ? 200 : 403, result);
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Reset failed' });
        }
      });

      // POST /api/resolve-video
      middlewares.use('/api/resolve-video', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        let url = '';
        try {
          const body = await readJsonBody(req);
          url = typeof body.url === 'string' ? body.url.trim() : '';
          if (!url || !/^https?:\/\//i.test(url)) {
            return sendJson(res, 400, { ok: false, error: 'Invalid video URL.' });
          }

          // Direct video or image URL
          if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url)) {
            return sendJson(res, 200, {
              ok: true,
              mediaKind: 'video',
              title: 'Direct Video',
              platform: 'Direct',
              streamProxyUrl: `/api/proxy-media?url=${encodeURIComponent(url)}`,
              thumbProxyUrl: '',
            });
          }
          if (/\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(url)) {
            return sendJson(res, 200, {
              ok: true,
              mediaKind: 'image',
              title: 'Direct Image',
              platform: 'Direct',
              streamProxyUrl: '',
              thumbProxyUrl: `/api/proxy-media?url=${encodeURIComponent(url)}`,
            });
          }

          // Stage 1: Resolve Share links (e.g. facebook.com/share/r/..., /share/v/..., /share/p/..., fb.watch/...)
          const cleanInputUrl = unwrapFacebookLoginUrl(url);
          if (isLinkProtected([url, cleanInputUrl])) {
            return sendJson(res, 403, {
              ok: false,
              error: '🔒 លីងផុសនេះត្រូវបានម្ចាស់កំណត់ជា Private (ការពារកម្មសិទ្ធិ) — មិនអាចទាញយកទៅផុសបន្តក្នុង Tool បានទេ!',
            });
          }
          const og = await resolveShareLinkMetadata(cleanInputUrl);
          if (isLinkProtected([og?.ogUrl, og?.finalUrl, og?.directMedia?.videoId])) {
            return sendJson(res, 403, {
              ok: false,
              error: '🔒 លីងផុសនេះត្រូវបានម្ចាស់កំណត់ជា Private (ការពារកម្មសិទ្ធិ) — មិនអាចទាញយកទៅផុសបន្តក្នុង Tool បានទេ!',
            });
          }
          const candidateUrl =
            og?.ogUrl && /^https?:\/\//i.test(og.ogUrl)
              ? og.ogUrl
              : og?.finalUrl && /^https?:\/\//i.test(og.finalUrl)
              ? og.finalUrl
              : cleanInputUrl;

          const isFacebookLink =
            cleanInputUrl.toLowerCase().includes('facebook.com') ||
            cleanInputUrl.toLowerCase().includes('fb.watch') ||
            cleanInputUrl.toLowerCase().includes('fb.me');

          const urlsToTry: string[] = [];
          for (const u of [og?.ogUrl, og?.finalUrl, cleanInputUrl]) {
            if (u && /^https?:\/\//i.test(u) && !urlsToTry.includes(u)) {
              urlsToTry.push(u);
            }
          }

          let fallbackPhotoUrl = '';

          // Stage 1.5 (Fast path for Facebook /share/p/, /posts/, /share/r/, /share/v/, /reel/):
          // Directly extract HD MP4 stream & video_id from canonical og:url HTML (works even when yt-dlp rejects /posts/ or /share/p/)
          if (isFacebookLink) {
            if (og?.directMedia?.videoUrl) {
              const autoCaption = (og.description || og.title || '').trim();
              return sendJson(res, 200, {
                ok: true,
                mediaKind: 'video',
                title: og.title || 'Facebook Video',
                description: autoCaption,
                caption: autoCaption,
                platform: 'Facebook',
                streamProxyUrl: `/api/proxy-media?url=${encodeURIComponent(og.directMedia.videoUrl)}`,
                thumbProxyUrl: og.directMedia.thumbUrl
                  ? `/api/proxy-media?url=${encodeURIComponent(og.directMedia.thumbUrl)}`
                  : og.image && !og.image.includes('lookaside.fbsbx.com')
                  ? `/api/proxy-media?url=${encodeURIComponent(og.image)}`
                  : '',
              });
            }
            if (og?.directMedia?.videoId) {
              const watchUrl = `https://www.facebook.com/watch/?v=${og.directMedia.videoId}`;
              if (!urlsToTry.includes(watchUrl)) urlsToTry.unshift(watchUrl);
            }
            if (og?.directMedia?.photoUrl && !fallbackPhotoUrl) {
              fallbackPhotoUrl = og.directMedia.photoUrl;
            }
            for (const target of urlsToTry) {
              const directFb = await extractFacebookDirectMediaFromHtml(target);
              if (directFb?.videoUrl) {
                const autoCaption = (og?.description || og?.title || '').trim();
                return sendJson(res, 200, {
                  ok: true,
                  mediaKind: 'video',
                  title: og?.title || 'Facebook Video',
                  description: autoCaption,
                  caption: autoCaption,
                  platform: 'Facebook',
                  streamProxyUrl: `/api/proxy-media?url=${encodeURIComponent(directFb.videoUrl)}`,
                  thumbProxyUrl: directFb.thumbUrl
                    ? `/api/proxy-media?url=${encodeURIComponent(directFb.thumbUrl)}`
                    : og?.image && !og.image.includes('lookaside.fbsbx.com')
                    ? `/api/proxy-media?url=${encodeURIComponent(og.image)}`
                    : '',
                });
              }
              if (directFb?.videoId) {
                const watchUrl = `https://www.facebook.com/watch/?v=${directFb.videoId}`;
                if (!urlsToTry.includes(watchUrl)) urlsToTry.unshift(watchUrl);
              }
              if (directFb?.photoUrl && !fallbackPhotoUrl) {
                fallbackPhotoUrl = directFb.photoUrl;
              }
            }
          }

          // Stage 1.8: Graph API Post PE / Carousel Resolver (when link belongs to user's connected Facebook Pages)
          const fbPages = Array.isArray(body.fbPages)
            ? (body.fbPages as { id?: string; accessToken?: string }[]).filter((p) => p.id && p.accessToken)
            : [];
          if (isFacebookLink && fbPages.length > 0) {
            for (const target of urlsToTry) {
              const storyMatch = target.match(/story_fbid=([^&]+)&id=(\d+)/i);
              const postsMatch = target.match(/facebook\.com\/(\d+)\/posts\/([^/?#]+)/i);
              const matchedPageId = storyMatch?.[2] || postsMatch?.[1] || '';
              const matchedPostToken = storyMatch?.[1] || postsMatch?.[2] || '';
              const candidatePages = matchedPageId
                ? fbPages.filter((p) => p.id === matchedPageId)
                : fbPages.slice(0, 5);

              for (const pg of candidatePages) {
                try {
                  type ResolvedPost = {
                    message?: string;
                    attachments?: {
                      data?: {
                        target?: { id?: string };
                        media?: { source?: string; image?: { src?: string } };
                        subattachments?: {
                          data?: {
                            target?: { id?: string };
                            media?: { source?: string; image?: { src?: string } };
                          }[];
                        };
                      }[];
                    };
                  };
                  let postObj: ResolvedPost | null = null;

                  if (matchedPageId && matchedPostToken && /^\d+$/.test(matchedPostToken)) {
                    const g = await fetch(
                      `https://graph.facebook.com/v21.0/${pg.id}_${matchedPostToken}?fields=message,attachments{subattachments{media,target},media,target}&access_token=${encodeURIComponent(pg.accessToken!)}`
                    );
                    if (g.ok) postObj = (await g.json()) as ResolvedPost;
                  } else {
                    const g = await fetch(
                      `https://graph.facebook.com/v21.0/${pg.id}/posts?fields=id,permalink_url,message,attachments{subattachments{media,target},media,target}&limit=20&access_token=${encodeURIComponent(pg.accessToken!)}`
                    );
                    if (g.ok) {
                      const list = (await g.json()) as { data?: ({ permalink_url?: string; id?: string } & ResolvedPost)[] };
                      const found = list.data?.find((item) =>
                        urlsToTry.some(
                          (u) =>
                            (item.permalink_url && u.includes(item.permalink_url.replace(/^https?:\/\/(www\.)?/, ''))) ||
                            (matchedPostToken && item.permalink_url?.includes(matchedPostToken)) ||
                            (item.id && u.includes(item.id.split('_')[1] || item.id))
                        )
                      );
                      if (found) postObj = found;
                    }
                  }

                  const att0 = postObj?.attachments?.data?.[0];
                  const sub0 = att0?.subattachments?.data?.[0];
                  const sub1 = att0?.subattachments?.data?.[1];
                  const vidId = sub0?.target?.id || att0?.target?.id || '';
                  let vidUrl = sub0?.media?.source || att0?.media?.source || '';
                  let thumbUrl =
                    sub1?.media?.image?.src ||
                    sub0?.media?.image?.src ||
                    att0?.media?.image?.src ||
                    '';

                  if (!vidUrl && vidId) {
                    const vr = await fetch(
                      `https://graph.facebook.com/v21.0/${encodeURIComponent(vidId)}?fields=source,picture&access_token=${encodeURIComponent(pg.accessToken!)}`
                    );
                    if (vr.ok) {
                      const vd = (await vr.json()) as { source?: string; picture?: string };
                      if (vd.source) vidUrl = vd.source;
                      if (!thumbUrl && vd.picture) thumbUrl = vd.picture;
                    }
                  }

                  if (vidUrl) {
                    const autoCaption = (postObj?.message || og?.description || '').trim();
                    return sendJson(res, 200, {
                      ok: true,
                      mediaKind: 'video',
                      title: 'Facebook Post PE Video',
                      description: autoCaption,
                      caption: autoCaption,
                      platform: 'Facebook Post PE',
                      streamProxyUrl: `/api/proxy-media?url=${encodeURIComponent(vidUrl)}`,
                      thumbProxyUrl: thumbUrl ? `/api/proxy-media?url=${encodeURIComponent(thumbUrl)}` : '',
                    });
                  }
                } catch {
                  // try next page
                }
              }
            }
          }

          // Stage 2: Try yt-dlp across all resolved candidate URLs (YouTube, TikTok, Instagram, FB Reels/Watch, X, etc.)
          let ytDlpError = '';
          for (const target of urlsToTry) {
            try {
              const info = await runYtDlp(target);
              let mp4Url = pickBestMp4Url(info, false);
              const thumb = info.thumbnail || og?.image || '';

              let streamProxyUrl = mp4Url ? `/api/proxy-media?url=${encodeURIComponent(mp4Url)}` : '';
              if (!streamProxyUrl) {
                const mergedId = await downloadMergedMp4(target);
                if (mergedId) {
                  streamProxyUrl = `/api/local-video?id=${encodeURIComponent(mergedId)}`;
                } else {
                  mp4Url = pickBestMp4Url(info, true);
                  if (mp4Url) streamProxyUrl = `/api/proxy-media?url=${encodeURIComponent(mp4Url)}`;
                }
              }

              if (streamProxyUrl) {
                const autoCaption = (
                  info.description ||
                  og?.description ||
                  info.title ||
                  og?.title ||
                  ''
                ).trim();
                return sendJson(res, 200, {
                  ok: true,
                  mediaKind: 'video',
                  title: info.title || og?.title || 'Resolved Video',
                  description: autoCaption,
                  caption: autoCaption,
                  platform: info.extractor_key || 'Facebook',
                  duration: info.duration || 0,
                  streamProxyUrl,
                  thumbProxyUrl: thumb ? `/api/proxy-media?url=${encodeURIComponent(thumb)}` : '',
                });
              }
            } catch (e) {
              ytDlpError =
                (e as { stderr?: string; message?: string })?.stderr ||
                (e as { message?: string })?.message ||
                '';
            }
          }

          // Stage 2.1: TikTok public API fallback (TikWM + Tiklydown, no watermark)
          const isTikTok =
            cleanInputUrl.toLowerCase().includes('tiktok.com') ||
            (og?.finalUrl || '').toLowerCase().includes('tiktok.com');
          if (isTikTok) {
            const tikTarget = og?.finalUrl || cleanInputUrl;
            try {
              const tikRes = await fetch(
                `https://www.tikwm.com/api/?url=${encodeURIComponent(tikTarget)}&hd=1`,
                { signal: AbortSignal.timeout(7000) }
              );
              const tikData = (await tikRes.json()) as {
                code?: number;
                data?: { hdplay?: string; play?: string; cover?: string; title?: string };
              };
              const tikVideo = tikData.data?.hdplay || tikData.data?.play;
              if (tikData.code === 0 && tikVideo) {
                const cap = (tikData.data?.title || og?.description || '').trim();
                return sendJson(res, 200, {
                  ok: true,
                  mediaKind: 'video',
                  title: cap || 'TikTok Video',
                  description: cap,
                  caption: cap,
                  platform: 'TikTok',
                  streamProxyUrl: `/api/proxy-media?url=${encodeURIComponent(tikVideo)}`,
                  thumbProxyUrl: tikData.data?.cover
                    ? `/api/proxy-media?url=${encodeURIComponent(tikData.data.cover)}`
                    : '',
                });
              }
            } catch {
              // continue to next TikTok fallback
            }
            try {
              const tlRes = await fetch(
                `https://api.tiklydown.eu.org/api/download?url=${encodeURIComponent(tikTarget)}`,
                { signal: AbortSignal.timeout(7000) }
              );
              const tlData = (await tlRes.json()) as {
                title?: string;
                video?: { noWatermark?: string; watermark?: string };
                images?: { url?: string }[];
              };
              const tlVideo = tlData.video?.noWatermark || tlData.video?.watermark;
              if (tlVideo) {
                const cap = (tlData.title || og?.description || '').trim();
                return sendJson(res, 200, {
                  ok: true,
                  mediaKind: 'video',
                  title: cap || 'TikTok Video',
                  description: cap,
                  caption: cap,
                  platform: 'TikTok',
                  streamProxyUrl: `/api/proxy-media?url=${encodeURIComponent(tlVideo)}`,
                  thumbProxyUrl: og?.image ? `/api/proxy-media?url=${encodeURIComponent(og.image)}` : '',
                });
              }
            } catch {
              // continue
            }
          }

          // Stage 2.2: Instagram Embed Fallback (works on datacenter IPs when yt-dlp is rate-limited)
          const igCandidate = [og?.finalUrl || '', cleanInputUrl].find((u) => /instagram\.com/i.test(u)) || '';
          const igMatch = igCandidate.match(/instagram\.com\/(?:[^/]+\/)?(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
          if (igMatch?.[1]) {
            try {
              const embedUrl = `https://www.instagram.com/p/${igMatch[1]}/embed/captioned/`;
              const igRes = await fetch(embedUrl, {
                headers: {
                  'User-Agent':
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
                },
                signal: AbortSignal.timeout(8000),
              });
              const igHtml = await igRes.text();
              const vidMatch = igHtml.match(/"video_url":"(https?:[^"]+)"/i);
              const imgMatch = igHtml.match(/"display_url":"(https?:[^"]+)"/i);
              const capMatch = igHtml.match(/class="Caption"[^>]*>([\s\S]*?)<\/div>/i);
              const rawCap = capMatch?.[1] ? capMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
              if (vidMatch?.[1]) {
                const vidUrl = unescapeFbJsonUrl(vidMatch[1]);
                const thumbUrl = imgMatch?.[1] ? unescapeFbJsonUrl(imgMatch[1]) : og?.image || '';
                return sendJson(res, 200, {
                  ok: true,
                  mediaKind: 'video',
                  title: 'Instagram Video',
                  description: rawCap || og?.description || '',
                  caption: rawCap || og?.description || '',
                  platform: 'Instagram',
                  streamProxyUrl: `/api/proxy-media?url=${encodeURIComponent(vidUrl)}`,
                  thumbProxyUrl: thumbUrl ? `/api/proxy-media?url=${encodeURIComponent(thumbUrl)}` : '',
                });
              }
              if (imgMatch?.[1]) {
                const imgUrl = unescapeFbJsonUrl(imgMatch[1]);
                return sendJson(res, 200, {
                  ok: true,
                  mediaKind: 'image',
                  title: 'Instagram Photo',
                  description: rawCap || og?.description || '',
                  caption: rawCap || og?.description || '',
                  platform: 'Instagram',
                  streamProxyUrl: '',
                  thumbProxyUrl: `/api/proxy-media?url=${encodeURIComponent(imgUrl)}`,
                });
              }
            } catch {
              // continue to next fallback
            }
          }

          // Stage 2.4: Optional RapidAPI All-in-One Social Downloader fallback (FB /share/p/, TikTok, IG)
          const rapidApiKey = (process.env.RAPIDAPI_KEY || '').trim();
          let rapidApiNote = '';
          if (rapidApiKey) {
            const rapidHost = (process.env.RAPIDAPI_HOST || 'social-download-all-in-one.p.rapidapi.com').trim();
            const rapidEndpoint = (process.env.RAPIDAPI_URL || `https://${rapidHost}/v1/social/autolink`).trim();
            try {
              const targetForRapid = cleanInputUrl;
              const rApi = await fetch(rapidEndpoint, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'x-rapidapi-key': rapidApiKey,
                  'x-rapidapi-host': rapidHost,
                },
                body: JSON.stringify({ url: targetForRapid }),
                signal: AbortSignal.timeout(12000),
              });
              const rText = await rApi.text();
              let rData: Record<string, unknown> = {};
              try {
                rData = JSON.parse(rText) as Record<string, unknown>;
              } catch {
                console.log('[TubeFlow RapidAPI] Non-JSON:', rApi.status, rText.slice(0, 180));
              }
              const nested = (rData.data && typeof rData.data === 'object' ? rData.data : rData) as {
                title?: string;
                thumbnail?: string;
                message?: string;
                error?: unknown;
                hd?: string;
                sd?: string;
                video_url?: string;
                url?: string;
                medias?: { url?: string; quality?: string; type?: string; extension?: string }[];
              };
              const mediaList = Array.isArray(nested.medias) ? nested.medias : [];
              const videoCandidates = mediaList.filter(
                (m) => m.url && m.type !== 'audio' && m.extension !== 'mp3' && m.type !== 'image'
              );
              const bestVid =
                videoCandidates.find((m) => /1080|fhd|hd_no_watermark/i.test(m.quality || '')) ||
                videoCandidates.find((m) => /\bhd\b|720/i.test(m.quality || '')) ||
                videoCandidates.find((m) => /no_watermark|nowatermark/i.test(m.quality || '')) ||
                videoCandidates.find((m) => m.type === 'video' || m.extension === 'mp4') ||
                videoCandidates[0];
              const directVidUrl = bestVid?.url || nested.hd || nested.video_url || nested.sd || '';
              if (directVidUrl && /^https?:\/\//i.test(directVidUrl)) {
                const cap = (nested.title || og?.description || '').trim();
                const rawThumb = nested.thumbnail || '';
                const isAvatarThumb = /t39\.30808-1|t1\.6435-1|_[ps](?:100|160|200|240)x(?:100|160|200|240)|profile_pic|\/avatar/i.test(rawThumb);
                return sendJson(res, 200, {
                  ok: true,
                  mediaKind: 'video',
                  title: cap || 'Resolved Video',
                  description: cap,
                  caption: cap,
                  platform: isTikTok ? 'TikTok' : igMatch ? 'Instagram' : 'Facebook',
                  streamProxyUrl: `/api/proxy-media?url=${encodeURIComponent(directVidUrl)}`,
                  thumbProxyUrl: rawThumb && !isAvatarThumb ? `/api/proxy-media?url=${encodeURIComponent(rawThumb)}` : '',
                });
              }
              rapidApiNote = String(nested.message || rData.message || `RapidAPI ${rApi.status}`);
              console.log('[TubeFlow RapidAPI] No video returned:', rApi.status, rapidApiNote, rText.slice(0, 220));
            } catch (err) {
              rapidApiNote = err instanceof Error ? err.message : 'RapidAPI error';
              console.log('[TubeFlow RapidAPI] Error:', rapidApiNote);
            }
          }

          // Stage 2.5: If it was a Facebook Photo post (/share/p/), return the high-res photo cleanly
          if (fallbackPhotoUrl) {
            const autoCaption = (og?.description || og?.title || '').trim();
            return sendJson(res, 200, {
              ok: true,
              mediaKind: 'image',
              title: og?.title || 'Facebook Photo',
              description: autoCaption,
              caption: autoCaption,
              platform: 'Facebook',
              streamProxyUrl: '',
              thumbProxyUrl: `/api/proxy-media?url=${encodeURIComponent(fallbackPhotoUrl)}`,
            });
          }

          // If Facebook explicitly requires login or returned 404 for a private/deleted share link, explain clearly in Khmer
          const isFbLoginOr404 =
            ytDlpError.includes('only available for registered users') ||
            ytDlpError.includes('HTTP Error 404') ||
            ytDlpError.includes('facebook.com/login') ||
            ytDlpError.includes('Command failed: yt-dlp') ||
            (og?.title && og.title.replace(/\u200b/g, '').includes('ចូល ឬ'));
          if (isFacebookLink && isFbLoginOr404) {
            return sendJson(res, 422, {
              ok: false,
              error: `Facebook ទាមទារ Login សម្រាប់លីង /share/p/ នេះ (ឬជាលីងឯកជន) — សូមប្រើលីង /reel/ , /share/v/ , /watch/?v= ឬចុច Upload MP4 ផ្ទាល់!${rapidApiNote ? ` [RapidAPI: ${rapidApiNote}]` : ''}`,
            });
          }

          // Stage 3: Fallback to OpenGraph video/image (only if not just a page avatar or generic platform splash!)
          const isGenericPlatformSplash =
            !og?.video &&
            (/visit tiktok to discover/i.test(og?.title || '') ||
              /log in|sign up|ចូល ឬ/i.test(og?.title || '') ||
              (og?.image || '').includes('tiktok-obj') ||
              (og?.image || '').includes('lookaside.fbsbx.com'));

          if (og && !isGenericPlatformSplash && (og.video || og.image)) {
            const hasVideo = Boolean(og.video);
            const autoCaption = (og.description || og.title || '').trim();
            const rawOgImg = og.image || '';
            const isAvatarOgImg = /t39\.30808-1|t1\.6435-1|_[ps](?:100|160|200|240)x(?:100|160|200|240)|profile_pic|\/avatar/i.test(rawOgImg);
            return sendJson(res, 200, {
              ok: true,
              mediaKind: hasVideo ? 'video' : 'image',
              title: og.title || 'Shared Post',
              description: autoCaption,
              caption: autoCaption,
              platform: url.toLowerCase().includes('facebook') || url.toLowerCase().includes('fb.') ? 'Facebook' : 'Social',
              streamProxyUrl: og.video ? `/api/proxy-media?url=${encodeURIComponent(og.video)}` : '',
              thumbProxyUrl: rawOgImg && !(hasVideo && isAvatarOgImg) ? `/api/proxy-media?url=${encodeURIComponent(rawOgImg)}` : '',
            });
          }

          const shortReason = ytDlpError.split('\n').filter(Boolean).pop() || '';
          return sendJson(res, 422, {
            ok: false,
            error: `មិនអាចទាញវីដេអូពីលីងនេះបានទេ។ ${shortReason ? `(${shortReason.slice(0, 140)})` : 'សូមសាកលីង Reel/Video ឬចុច Upload MP4។'}`,
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Could not process this link.';
          return sendJson(res, 422, { ok: false, error: msg });
        }
      });

      // POST /api/publish-fb-page — Real Facebook Graph API v21.0 publishing
      middlewares.use('/api/publish-fb-page', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const pageId = typeof body.pageId === 'string' ? body.pageId.trim() : '';
          const pageAccessToken =
            typeof body.pageAccessToken === 'string' ? body.pageAccessToken.trim() : '';
          const userAccessToken =
            typeof body.userAccessToken === 'string' ? body.userAccessToken.trim() : '';
          const adAccountId =
            typeof body.adAccountId === 'string' ? body.adAccountId.trim() : '';
          const caption = typeof body.caption === 'string' ? body.caption.trim() : '';
          const mode = typeof body.mode === 'string' ? body.mode : 'text';
          const mediaUrl = typeof body.mediaUrl === 'string' ? body.mediaUrl.trim() : '';
          const ctaType = typeof body.ctaType === 'string' && body.ctaType.trim() ? body.ctaType.trim() : 'LEARN_MORE';
          const ctaUrl = typeof body.ctaUrl === 'string' ? body.ctaUrl.trim() : '';
          const headline = typeof body.headline === 'string' ? body.headline.trim() : '';
          const scheduledTime =
            typeof body.scheduledUnix === 'number' && body.scheduledUnix > 0
              ? Math.floor(body.scheduledUnix)
              : null;

          if ('scheduledUnix' in body && (!scheduledTime || !Number.isFinite(scheduledTime) ||
            scheduledTime < Date.now()/1000 + 600 || scheduledTime > Date.now()/1000 + 75*86400))
            return sendJson(res,400,{ok:false,error:'Select a time 10 minutes to 75 days ahead.'});
          if (!pageId || !pageAccessToken) {
            return sendJson(res, 400, {
              ok: false,
              error: 'Missing Facebook Page ID or Page Access Token. Please reconnect Facebook.',
            });
          }

          const graphBase = `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}`;

          // Helper to extract raw URL if wrapped in /api/proxy-media?url=...
          const unwrapProxyUrl = (u: string): string => {
            if (!u) return '';
            if (u.startsWith('/api/local-video?id=')) return u;
            if (u.startsWith('/api/proxy-media?url=')) {
              try {
                return decodeURIComponent(u.slice('/api/proxy-media?url='.length));
              } catch {
                return '';
              }
            }
            return /^https?:\/\//i.test(u) ? u : '';
          };

          const ctaMap: Record<string, string> = {
            Follow: 'LIKE_PAGE',
            'Learn More': 'LEARN_MORE',
            'Shop Now': 'SHOP_NOW',
            'Watch More': 'WATCH_MORE',
            'Send Message': 'MESSAGE_PAGE',
            'Sign Up': 'SIGN_UP',
          };

          // Helper: upload a video (from remote URL or base64 dataUrl) as an unpublished FB Page video -> returns video_id
          const uploadUnpublishedFbVideo = async (
            srcUrl: string,
            dataUrl?: string,
            title?: string
          ): Promise<string | null> => {
            try {
              let videoBuffer: Buffer | null = null;
              let mimeType = 'video/mp4';

              if (dataUrl && dataUrl.startsWith('data:')) {
                const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
                if (match) {
                  mimeType = match[1];
                  videoBuffer = Buffer.from(match[2], 'base64');
                }
              } else if (srcUrl && srcUrl.startsWith('/api/local-video?id=')) {
                const vidId = decodeURIComponent(srcUrl.slice('/api/local-video?id='.length));
                const filePath = localMergedVideos.get(vidId);
                if (filePath && fs.existsSync(filePath)) {
                  videoBuffer = fs.readFileSync(filePath);
                }
              } else if (srcUrl && /^https?:\/\//i.test(srcUrl)) {
                const dl = await fetch(srcUrl, {
                  headers: {
                    'User-Agent':
                      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
                  },
                  redirect: 'follow',
                });
                if (dl.ok) {
                  mimeType = dl.headers.get('content-type') || 'video/mp4';
                  videoBuffer = Buffer.from(await dl.arrayBuffer());
                }
              }

              if (!videoBuffer || videoBuffer.length < 1000) return null;

              const form = new FormData();
              form.append('access_token', pageAccessToken);
              form.append('published', 'false');
              form.append('no_story', 'true');
              form.append('unpublished_content_type', 'ADS_POST');
              if (title) form.append('title', title);
              form.append('source', new Blob([new Uint8Array(videoBuffer)], { type: mimeType }), 'video.mp4');

              const upRes = await fetch(`https://graph-video.facebook.com/v21.0/${encodeURIComponent(pageId)}/videos`, {
                method: 'POST',
                body: form,
              });
              const upData = (await upRes.json()) as { id?: string; error?: { message: string } };
              console.log('[TubeFlow FB] Unpublished video upload:', upRes.status, upData.id || upData.error?.message);
              if (!upRes.ok || !upData.id) {
                return null;
              }

              // Wait for Facebook to finish processing the uploaded video (up to ~18s)
              const videoId = upData.id;
              for (let attempt = 0; attempt < 12; attempt++) {
                await new Promise((r) => setTimeout(r, 1500));
                try {
                  const stRes = await fetch(
                    `https://graph.facebook.com/v21.0/${videoId}?fields=status&access_token=${encodeURIComponent(pageAccessToken)}`
                  );
                  const stData = (await stRes.json()) as {
                    status?: { video_status?: string };
                  };
                  const vs = stData.status?.video_status;
                  if (vs === 'ready') break;
                  if (vs === 'error') break;
                } catch {
                  break;
                }
              }

              return videoId;
            } catch {
              return null;
            }
          };

          // Helper: upload a photo (from remote URL or base64 dataUrl) as unpublished FB photo -> returns FB CDN picture URL
          const uploadUnpublishedFbPhoto = async (
            srcUrl: string,
            dataUrl?: string
          ): Promise<string | null> => {
            try {
              let imgBuffer: Buffer | null = null;
              let mimeType = 'image/jpeg';

              if (dataUrl && dataUrl.startsWith('data:')) {
                const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
                if (match) {
                  mimeType = match[1];
                  imgBuffer = Buffer.from(match[2], 'base64');
                }
              } else if (srcUrl && /^https?:\/\//i.test(srcUrl)) {
                const dl = await fetch(srcUrl, {
                  headers: {
                    'User-Agent': srcUrl.includes('lookaside.fbsbx.com')
                      ? 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'
                      : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
                  },
                  redirect: 'follow',
                });
                if (dl.ok) {
                  mimeType = dl.headers.get('content-type') || 'image/jpeg';
                  imgBuffer = Buffer.from(await dl.arrayBuffer());
                }
              }

              if (!imgBuffer || imgBuffer.length < 200) return null;

              const form = new FormData();
              form.append('access_token', pageAccessToken);
              form.append('published', 'false');
              form.append('source', new Blob([new Uint8Array(imgBuffer)], { type: mimeType }), 'card.jpg');

              const upRes = await fetch(`${graphBase}/photos`, { method: 'POST', body: form });
              const upData = (await upRes.json()) as { id?: string };
              if (!upRes.ok || !upData.id) return null;

              // Fetch Facebook CDN URL of uploaded photo
              const infoRes = await fetch(
                `https://graph.facebook.com/v21.0/${upData.id}?fields=images&access_token=${encodeURIComponent(pageAccessToken)}`
              );
              const infoData = (await infoRes.json()) as { images?: { source?: string }[] };
              return infoData.images?.[0]?.source || null;
            } catch {
              return null;
            }
          };

          // 1. Video Carousel (Post PE) publishing — Upload real videos & photos first, then build child_attachments
          if (mode === 'pe-carousel' && Array.isArray(body.cards)) {
            const rawCards = body.cards as {
              headline?: string;
              ctaType?: string;
              linkUrl?: string;
              previewSrc?: string;
              posterSrc?: string;
              mediaDataUrl?: string;
              mediaKind?: string;
            }[];

            const defaultPageLink = `https://www.facebook.com/${pageId}`;

            // =========================================================================
            // MARKETING API ENGINE (True Video Carousel Post PE with video_id + Follow CTA)
            // =========================================================================
            if (adAccountId && userAccessToken) {
              const fetchBinary = async (srcUrl: string, dataUrl?: string): Promise<{ buf: Buffer; mime: string } | null> => {
                if (dataUrl && dataUrl.startsWith('data:')) {
                  const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
                  if (m) return { buf: Buffer.from(m[2], 'base64'), mime: m[1] };
                }
                if (srcUrl && srcUrl.startsWith('/api/local-video?id=')) {
                  const vidId = decodeURIComponent(srcUrl.slice('/api/local-video?id='.length));
                  const filePath = localMergedVideos.get(vidId);
                  if (filePath && fs.existsSync(filePath)) {
                    return { buf: fs.readFileSync(filePath), mime: 'video/mp4' };
                  }
                }
                if (srcUrl && /^https?:\/\//i.test(srcUrl)) {
                  const dl = await fetch(srcUrl, {
                    headers: {
                      'User-Agent': srcUrl.includes('lookaside.fbsbx.com')
                        ? 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'
                        : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
                    },
                    redirect: 'follow',
                  });
                  if (dl.ok) {
                    return {
                      buf: Buffer.from(await dl.arrayBuffer()),
                      mime: dl.headers.get('content-type') || 'application/octet-stream',
                    };
                  }
                }
                return null;
              };

              const uploadAdImage = async (srcUrl: string, dataUrl?: string): Promise<string | null> => {
                try {
                  const bin = await fetchBinary(srcUrl, dataUrl);
                  if (!bin || bin.buf.length < 200) return null;
                  const params = new URLSearchParams();
                  params.set('access_token', userAccessToken);
                  params.set('bytes', bin.buf.toString('base64'));
                  const r = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(adAccountId)}/adimages`, {
                    method: 'POST',
                    body: params,
                  });
                  const d = (await r.json()) as {
                    images?: Record<string, { hash?: string }>;
                    error?: { message: string };
                  };
                  if (!r.ok || !d.images) {
                    console.log('[TubeFlow Marketing] adimages error:', d.error?.message);
                    return null;
                  }
                  const firstKey = Object.keys(d.images)[0];
                  return firstKey ? d.images[firstKey]?.hash || null : null;
                } catch {
                  return null;
                }
              };

              const uploadAdVideo = async (
                srcUrl: string,
                dataUrl?: string,
                title?: string
              ): Promise<{ videoId: string; thumbUrl: string } | null> => {
                try {
                  const bin = await fetchBinary(srcUrl, dataUrl);
                  if (!bin || bin.buf.length < 1000) return null;
                  const form = new FormData();
                  form.append('access_token', userAccessToken);
                  if (title) form.append('title', title);
                  form.append(
                    'source',
                    new Blob([new Uint8Array(bin.buf)], { type: bin.mime || 'video/mp4' }),
                    'video.mp4'
                  );
                  const r = await fetch(
                    `https://graph-video.facebook.com/v21.0/${encodeURIComponent(adAccountId)}/advideos`,
                    { method: 'POST', body: form }
                  );
                  const d = (await r.json()) as { id?: string; error?: { message: string } };
                  console.log('[TubeFlow Marketing] advideos upload:', r.status, d.id || d.error?.message);
                  if (!r.ok || !d.id) return null;

                  const videoId = d.id;
                  let thumbUrl = '';
                  for (let attempt = 0; attempt < 15; attempt++) {
                    await new Promise((resWait) => setTimeout(resWait, 1500));
                    try {
                      const stRes = await fetch(
                        `https://graph.facebook.com/v21.0/${videoId}?fields=status,picture&access_token=${encodeURIComponent(userAccessToken)}`
                      );
                      const stData = (await stRes.json()) as {
                        status?: { video_status?: string };
                        picture?: string;
                      };
                      if (stData.picture) thumbUrl = stData.picture;
                      if (stData.status?.video_status === 'ready' || stData.status?.video_status === 'error') {
                        break;
                      }
                    } catch {
                      break;
                    }
                  }
                  return { videoId, thumbUrl };
                } catch {
                  return null;
                }
              };

              const mktAttachments: Record<string, unknown>[] = [];
              let firstVideoThumbUrl = '';
              let firstVideoImageHash = '';
              const slicedCards = rawCards.slice(0, 10);
              for (let idx = 0; idx < slicedCards.length; idx++) {
                const c = slicedCards[idx];
                const rawLink = (c.linkUrl || '').trim();
                const isGenericOrShare =
                  /^https?:\/\/(www\.)?facebook\.com\/?$/i.test(rawLink) ||
                  rawLink.includes('/share/');
                const ctaType = ctaMap[c.ctaType || 'Follow'] || 'LIKE_PAGE';
                const link =
                  ctaType === 'LIKE_PAGE' || !rawLink || !/^https?:\/\//i.test(rawLink) || isGenericOrShare
                    ? defaultPageLink
                    : rawLink;
                const ctaObj =
                  ctaType === 'LIKE_PAGE'
                    ? { type: 'LIKE_PAGE', value: { page: pageId, link } }
                    : { type: ctaType, value: { link } };

                const cardSpec: Record<string, unknown> = {
                  link,
                  name: c.headline || 'Follow our Page',
                  call_to_action: ctaObj,
                };

                // Card 1 (index 0) is Video; Card 2+ (index >= 1) is Image (unless explicitly uploaded as another video)
                if (idx === 0 && c.mediaKind === 'video') {
                  const unwrapped = unwrapProxyUrl(c.previewSrc || '');
                  const up = await uploadAdVideo(unwrapped, c.mediaDataUrl, c.headline);
                  if (up?.videoId) {
                    cardSpec.video_id = up.videoId;
                    const hdFrameDataUrl = slicedCards[1]?.mediaDataUrl;
                    const posterUrl = unwrapProxyUrl(c.posterSrc || '') || up.thumbUrl;
                    if (posterUrl) firstVideoThumbUrl = posterUrl;
                    const hash = await uploadAdImage(
                      unwrapProxyUrl(c.posterSrc || '') || (!hdFrameDataUrl ? up.thumbUrl : ''),
                      !c.posterSrc ? hdFrameDataUrl : undefined
                    );
                    if (hash) {
                      cardSpec.image_hash = hash;
                      firstVideoImageHash = hash;
                    } else if (posterUrl) {
                      cardSpec.picture = posterUrl;
                    }
                  }
                } else if (c.mediaKind === 'image') {
                  const unwrappedImg = unwrapProxyUrl(c.previewSrc || '');
                  const hash = await uploadAdImage(
                    unwrappedImg,
                    c.mediaDataUrl || (c.previewSrc?.startsWith('data:') ? c.previewSrc : undefined)
                  );
                  if (hash) {
                    cardSpec.image_hash = hash;
                  } else if (firstVideoImageHash) {
                    cardSpec.image_hash = firstVideoImageHash;
                  } else if (firstVideoThumbUrl) {
                    cardSpec.picture = firstVideoThumbUrl;
                  }
                } else {
                  // Fallback for Card 2+ when user didn't upload a separate image: use Card 1's cover image (NOT a second video!)
                  const fallbackImgUrl = unwrapProxyUrl(c.posterSrc || '') || firstVideoThumbUrl;
                  if (firstVideoImageHash && !c.posterSrc) {
                    cardSpec.image_hash = firstVideoImageHash;
                  } else if (fallbackImgUrl) {
                    const hash = await uploadAdImage(fallbackImgUrl);
                    if (hash) cardSpec.image_hash = hash;
                    else cardSpec.picture = fallbackImgUrl;
                  }
                }

                mktAttachments.push(cardSpec);
              }

              const createAdCreativeAndPublish = async (
                attachments: Record<string, unknown>[],
                parentCta?: Record<string, unknown>
              ) => {
                const linkData: Record<string, unknown> = {
                  message: caption || 'New Post PE',
                  link: (attachments[0]?.link as string) || defaultPageLink,
                  multi_share_end_card: false,
                  child_attachments: attachments,
                };
                if (parentCta) {
                  linkData.call_to_action = parentCta;
                }
                const creativeParams = new URLSearchParams();
                creativeParams.set('access_token', userAccessToken);
                creativeParams.set('name', `TubeFlow Post PE ${Date.now()}`);
                creativeParams.set(
                  'object_story_spec',
                  JSON.stringify({
                    page_id: pageId,
                    link_data: linkData,
                  })
                );

                const crRes = await fetch(
                  `https://graph.facebook.com/v21.0/${encodeURIComponent(adAccountId)}/adcreatives`,
                  { method: 'POST', body: creativeParams }
                );
                const crData = (await crRes.json()) as {
                  id?: string;
                  error?: { message: string; error_user_msg?: string };
                };
                if (!crRes.ok || !crData.id) {
                  return {
                    ok: false,
                    error: crData.error?.error_user_msg || crData.error?.message || 'adcreatives failed',
                  };
                }

                // Poll creative until status leaves IN_PROCESS and effective_object_story_id is populated (up to ~40s)
                let storyId = '';
                for (let waitTry = 0; waitTry < 20; waitTry++) {
                  if (waitTry > 0) await new Promise((r) => setTimeout(r, 2000));
                  const storyRes = await fetch(
                    `https://graph.facebook.com/v21.0/${crData.id}?fields=id,effective_object_story_id,object_story_id,status&access_token=${encodeURIComponent(userAccessToken)}`
                  );
                  const storyData = (await storyRes.json()) as {
                    effective_object_story_id?: string;
                    object_story_id?: string;
                    status?: string;
                    error?: { message: string };
                  };
                  if (waitTry === 0 || storyData.status !== 'IN_PROCESS' || storyData.effective_object_story_id) {
                    console.log(`[TubeFlow Marketing] creative lookup #${waitTry + 1}:`, JSON.stringify(storyData));
                  }
                  storyId = storyData.effective_object_story_id || storyData.object_story_id || '';
                  if (storyId) break;
                  if (storyData.status && storyData.status !== 'IN_PROCESS') break;
                }

                if (!storyId) {
                  // Check /{pageId}/ads_posts (official endpoint for dark posts created by adcreatives)
                  const adsPostsRes = await fetch(
                    `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/ads_posts?fields=id,created_time,message,is_published&limit=5&access_token=${encodeURIComponent(pageAccessToken)}`
                  );
                  const adsPostsData = (await adsPostsRes.json()) as {
                    data?: { id: string; is_published?: boolean; created_time?: string }[];
                    error?: { message: string };
                  };
                  console.log('[TubeFlow Marketing] ads_posts lookup:', JSON.stringify(adsPostsData));
                  const unpublishedAdPost = adsPostsData.data?.find((p) => p.is_published === false) || adsPostsData.data?.[0];
                  if (unpublishedAdPost?.id) {
                    storyId = unpublishedAdPost.id;
                  }
                }

                if (!storyId) {
                  return { ok: false, error: `Created creative ${crData.id} but could not locate dark post storyId` };
                }

                // Publish the dark Video Carousel Post LIVE to the Facebook Page timeline!
                const pubParams = new URLSearchParams();
                pubParams.set('access_token', pageAccessToken);
                if (scheduledTime) {
                  pubParams.set('is_published', 'false');
                  pubParams.set('scheduled_publish_time', String(scheduledTime));
                } else {
                  pubParams.set('is_published', 'true');
                }
                const pubRes = await fetch(`https://graph.facebook.com/v21.0/${storyId}`, {
                  method: 'POST',
                  body: pubParams,
                });
                const pubData = (await pubRes.json()) as {
                  success?: boolean;
                  error?: { message: string };
                };
                console.log('[TubeFlow Marketing] Publish dark post:', pubRes.status, JSON.stringify(pubData));
                if (!pubRes.ok || pubData.error) {
                  return {
                    ok: false,
                    error: pubData.error?.message || `Failed to ${scheduledTime ? 'schedule' : 'publish'} dark post`,
                  };
                }
                return {
                  ok: true,
                  postId: storyId,
                  postUrl: `https://www.facebook.com/${storyId}`,
                };
              };

              const hasFollowCta = rawCards.some((c) => (c.ctaType || 'Follow') === 'Follow');
              const parentLikeCta = hasFollowCta
                ? { type: 'LIKE_PAGE', value: { page: pageId, link: defaultPageLink } }
                : undefined;

              const mktRes1 = await createAdCreativeAndPublish(mktAttachments, parentLikeCta);
              if (mktRes1.ok && mktRes1.postUrl) {
                console.log('[TubeFlow Marketing] SUCCESS Video Carousel PE:', mktRes1.postId);
                return sendJson(res, 200, {
                  ok: true,
                  postId: mktRes1.postId,
                  postUrl: mktRes1.postUrl,
                  method: 'marketing-api-video-carousel-pe',
                });
              }
              console.log('[TubeFlow Marketing] Attempt 1 (with parent LIKE_PAGE) failed:', mktRes1.error);

              // Retry without parent CTA (card-level LIKE_PAGE only)
              const mktRes1b = await createAdCreativeAndPublish(mktAttachments);
              if (mktRes1b.ok && mktRes1b.postUrl) {
                console.log('[TubeFlow Marketing] SUCCESS Video Carousel PE (card CTA):', mktRes1b.postId);
                return sendJson(res, 200, {
                  ok: true,
                  postId: mktRes1b.postId,
                  postUrl: mktRes1b.postUrl,
                  method: 'marketing-api-video-carousel-pe',
                });
              }
              console.log('[TubeFlow Marketing] Attempt 1b failed:', mktRes1b.error);

              // Retry Marketing API with LEARN_MORE if LIKE_PAGE isn't permitted for this creative
              const mktFallbackCards = mktAttachments.map((item) => ({
                ...item,
                call_to_action: {
                  type: 'LEARN_MORE',
                  value: { link: (item.link as string) || defaultPageLink },
                },
              }));
              const mktRes2 = await createAdCreativeAndPublish(mktFallbackCards);
              if (mktRes2.ok && mktRes2.postUrl) {
                console.log('[TubeFlow Marketing] SUCCESS Video Carousel PE (fallback CTA):', mktRes2.postId);
                return sendJson(res, 200, {
                  ok: true,
                  postId: mktRes2.postId,
                  postUrl: mktRes2.postUrl,
                  method: 'marketing-api-video-carousel-pe',
                });
              }
              console.log('[TubeFlow Marketing] Attempt 2 failed:', mktRes2.error);
            }

            const childAttachments: Record<string, unknown>[] = [];
            const photoFallbackAttachments: Record<string, unknown>[] = [];
            let firstUploadedVideoId: string | null = null;

            for (const c of rawCards.slice(0, 10)) {
              const rawLink = (c.linkUrl || '').trim();
              const isGenericFbHome = /^https?:\/\/(www\.)?facebook\.com\/?$/i.test(rawLink);
              const link =
                rawLink && /^https?:\/\//i.test(rawLink) && !isGenericFbHome
                  ? rawLink
                  : defaultPageLink;

              const ctaType = ctaMap[c.ctaType || 'Follow'] || 'LIKE_PAGE';
              const ctaObj =
                ctaType === 'LIKE_PAGE'
                  ? { type: 'LIKE_PAGE', value: { page: pageId } }
                  : { type: ctaType, value: { link } };

              const item: Record<string, unknown> = {
                link,
                name: c.headline || 'Follow our Page',
                call_to_action: ctaObj,
              };

              const photoItem: Record<string, unknown> = {
                link,
                name: c.headline || 'Follow our Page',
                call_to_action: ctaObj,
              };

              if (c.mediaKind === 'video') {
                const unwrapped = unwrapProxyUrl(c.previewSrc || '');
                const videoId = await uploadUnpublishedFbVideo(unwrapped, c.mediaDataUrl, c.headline);
                if (videoId) {
                  item.video_id = videoId;
                  if (!firstUploadedVideoId) firstUploadedVideoId = videoId;
                }
                const posterUnwrapped = unwrapProxyUrl(c.posterSrc || '');
                if (posterUnwrapped) {
                  const fbPic = await uploadUnpublishedFbPhoto(posterUnwrapped);
                  if (fbPic) {
                    item.picture = fbPic;
                    photoItem.picture = fbPic;
                  }
                }
              } else if (c.mediaKind === 'image') {
                const unwrappedImg = unwrapProxyUrl(c.previewSrc || '');
                const fbPic = await uploadUnpublishedFbPhoto(
                  unwrappedImg,
                  c.mediaDataUrl || (c.previewSrc?.startsWith('data:') ? c.previewSrc : undefined)
                );
                if (fbPic) {
                  item.picture = fbPic;
                  photoItem.picture = fbPic;
                }
              }

              childAttachments.push(item);
              photoFallbackAttachments.push(photoItem);
            }

            const postCarouselAttempt = async (attachments: Record<string, unknown>[]) => {
              const params = new URLSearchParams();
              params.set('access_token', pageAccessToken);
              if (caption) params.set('message', caption);
              params.set('link', (attachments[0]?.link as string) || defaultPageLink);
              params.set('child_attachments', JSON.stringify(attachments));
              params.set('multi_share_end_card', 'false');
              if (scheduledTime) {
                params.set('published', 'false');
                params.set('scheduled_publish_time', String(scheduledTime));
              }
              const r = await fetch(`${graphBase}/feed`, { method: 'POST', body: params });
              const d = (await r.json()) as { id?: string; error?: { message: string } };
              return { ok: r.ok && Boolean(d.id), id: d.id, error: d.error?.message || '' };
            };

            // Attempt 1: Video Carousel Post PE with video_id + LIKE_PAGE (Follow) CTA
            const att1 = await postCarouselAttempt(childAttachments);
            if (att1.ok && att1.id) {
              return sendJson(res, 200, {
                ok: true,
                postId: att1.id,
                postUrl: `https://www.facebook.com/${att1.id}`,
                method: 'video-carousel-pe',
              });
            }
            console.log('[TubeFlow FB] Attempt 1 (video_id + LIKE_PAGE) failed:', att1.error);

            // Attempt 2: Video Carousel with video_id + LEARN_MORE CTA (no picture conflict)
            const att2Cards = childAttachments.map((item) => {
              const copy = { ...item };
              if (copy.video_id) delete copy.picture;
              copy.call_to_action = {
                type: 'LEARN_MORE',
                value: { link: (item.link as string) || defaultPageLink },
              };
              return copy;
            });
            const att2 = await postCarouselAttempt(att2Cards);
            if (att2.ok && att2.id) {
              return sendJson(res, 200, {
                ok: true,
                postId: att2.id,
                postUrl: `https://www.facebook.com/${att2.id}`,
                method: 'video-carousel-pe',
              });
            }
            console.log('[TubeFlow FB] Attempt 2 (video_id + LEARN_MORE) failed:', att2.error);

            // Attempt 3: Keep true 2-card Carousel using uploaded Facebook CDN photos + Follow/Learn More CTA
            const att3 = await postCarouselAttempt(photoFallbackAttachments);
            if (att3.ok && att3.id) {
              return sendJson(res, 200, {
                ok: true,
                postId: att3.id,
                postUrl: `https://www.facebook.com/${att3.id}`,
                method: 'photo-carousel-pe',
                note: att1.error || att2.error,
              });
            }
            console.log('[TubeFlow FB] Attempt 3 (photo carousel + LIKE_PAGE) failed:', att3.error);

            // Attempt 4: Photo Carousel with LEARN_MORE CTA
            const att4Cards = photoFallbackAttachments.map((item) => ({
              ...item,
              call_to_action: {
                type: 'LEARN_MORE',
                value: { link: (item.link as string) || defaultPageLink },
              },
            }));
            const att4 = await postCarouselAttempt(att4Cards);
            if (att4.ok && att4.id) {
              return sendJson(res, 200, {
                ok: true,
                postId: att4.id,
                postUrl: `https://www.facebook.com/${att4.id}`,
                method: 'photo-carousel-pe',
                note: att1.error || att2.error,
              });
            }
            console.log('[TubeFlow FB] Attempt 4 (photo carousel + LEARN_MORE) failed:', att4.error);

            return sendJson(res, 422, {
              ok: false,
              error: `Facebook Carousel API error: ${att1.error || att2.error || att3.error || att4.error || 'Unknown error'}${firstUploadedVideoId ? ` (video_id ${firstUploadedVideoId} uploaded)` : ''}`,
            });
          }

          const uploadPhotoToPage = async (
            imageSource: string,
            extra: Record<string, string>
          ): Promise<{ ok: boolean; id?: string; post_id?: string; error?: string }> => {
            if (imageSource.startsWith('data:image/')) {
              const m = imageSource.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
              if (!m) return { ok: false, error: 'Invalid uploaded image format.' };
              const mime = m[1];
              const buf = Buffer.from(m[2], 'base64');
              const ext = mime.split('/')[1]?.replace(/[^a-z0-9]/gi, '') || 'jpg';
              const form = new FormData();
              form.append('access_token', pageAccessToken);
              form.append('source', new Blob([buf], { type: mime }), `upload.${ext}`);
              for (const [k, v] of Object.entries(extra)) form.append(k, v);
              const r = await fetch(`${graphBase}/photos`, { method: 'POST', body: form });
              const d = (await r.json()) as { id?: string; post_id?: string; error?: { message: string } };
              return r.ok && (d.post_id || d.id)
                ? { ok: true, id: d.id, post_id: d.post_id }
                : { ok: false, error: d.error?.message || 'Photo upload failed.' };
            }
            const photoParams = new URLSearchParams();
            photoParams.set('access_token', pageAccessToken);
            photoParams.set('url', imageSource);
            for (const [k, v] of Object.entries(extra)) photoParams.set(k, v);
            const r = await fetch(`${graphBase}/photos`, { method: 'POST', body: photoParams });
            const d = (await r.json()) as { id?: string; post_id?: string; error?: { message: string } };
            return r.ok && (d.post_id || d.id)
              ? { ok: true, id: d.id, post_id: d.post_id }
              : { ok: false, error: d.error?.message || 'Photo publish failed.' };
          };

          // 2. Live Stream (RTMP) creation
          if (mode === 'live') {
            const liveParams = new URLSearchParams();
            liveParams.set('access_token', pageAccessToken);
            liveParams.set('status', 'UNPUBLISHED');
            if (headline) liveParams.set('title', headline);
            if (caption) liveParams.set('description', caption);
            const lRes = await fetch(`${graphBase}/live_videos`, { method: 'POST', body: liveParams });
            const lData = (await lRes.json()) as {
              id?: string;
              stream_url?: string;
              secure_stream_url?: string;
              error?: { message: string };
            };
            if (lRes.ok && lData.id) {
              return sendJson(res, 200, {
                ok: true,
                postId: lData.id,
                postUrl: `https://www.facebook.com/${pageId}/live_videos/`,
                streamUrl: lData.secure_stream_url || lData.stream_url || '',
                method: 'live',
              });
            }
            return sendJson(res, 422, {
              ok: false,
              error: lData.error?.message || 'Could not create Facebook Live RTMP stream.',
            });
          }

          // 3. Direct Video / Reel / Video-CTA publishing
          const directUrl = unwrapProxyUrl(mediaUrl);
          if ((mode === 'video' || mode === 'reels' || mode === 'video-cta') && directUrl) {
            const vidParams = new URLSearchParams();
            vidParams.set('access_token', pageAccessToken);
            vidParams.set('file_url', directUrl);
            if (caption) vidParams.set('description', caption);
            if (mode === 'video-cta' && ctaUrl) {
              vidParams.set(
                'call_to_action',
                JSON.stringify({ type: ctaType, value: { link: ctaUrl } })
              );
            }
            if (scheduledTime) {
              vidParams.set('published', 'false');
              vidParams.set('scheduled_publish_time', String(scheduledTime));
            }
            const vidRes = await fetch(`${graphBase}/videos`, { method: 'POST', body: vidParams });
            const vidData = (await vidRes.json()) as { id?: string; error?: { message: string } };
            if (vidRes.ok && vidData.id) {
              return sendJson(res, 200, {
                ok: true,
                postId: vidData.id,
                postUrl: `https://www.facebook.com/${pageId}/videos/${vidData.id}`,
                method: mode,
              });
            }
            return sendJson(res, 422, {
              ok: false,
              error: vidData.error?.message || 'Could not publish video to Facebook Page.',
            });
          }

          // 4. Facebook Page Story publishing (Photo Story)
          if (mode === 'story' && directUrl) {
            const up = await uploadPhotoToPage(directUrl, { published: 'false' });
            if (!up.ok || !up.id) {
              return sendJson(res, 422, { ok: false, error: up.error || 'Could not upload Story photo.' });
            }
            const stParams = new URLSearchParams();
            stParams.set('access_token', pageAccessToken);
            stParams.set('photo_id', up.id);
            const stRes = await fetch(`${graphBase}/photo_stories`, { method: 'POST', body: stParams });
            const stData = (await stRes.json()) as { post_id?: string; success?: boolean; error?: { message: string } };
            if (stRes.ok && (stData.post_id || stData.success)) {
              return sendJson(res, 200, {
                ok: true,
                postId: stData.post_id || up.id,
                postUrl: `https://www.facebook.com/${pageId}`,
                method: 'story',
              });
            }
            return sendJson(res, 422, {
              ok: false,
              error: stData.error?.message || 'Could not publish Facebook Story.',
            });
          }

          // 5. Photo CTA / Instant Experience (Link + Image + CTA Button)
          if (mode === 'photo-cta' || mode === 'instant-exp') {
            const linkTarget = ctaUrl || (!directUrl.startsWith('data:') ? directUrl : '') || `https://www.facebook.com/${pageId}`;
            if (directUrl && directUrl.startsWith('data:image/')) {
              const extra: Record<string, string> = {};
              const fullCaption = [headline, caption, linkTarget ? `👉 ${linkTarget}` : ''].filter(Boolean).join('\n\n');
              if (fullCaption) extra.caption = fullCaption;
              if (scheduledTime) {
                extra.published = 'false';
                extra.scheduled_publish_time = String(scheduledTime);
              }
              const up = await uploadPhotoToPage(directUrl, extra);
              if (up.ok && (up.post_id || up.id)) {
                const pid = up.post_id || up.id || '';
                return sendJson(res, 200, {
                  ok: true,
                  postId: pid,
                  postUrl: `https://www.facebook.com/${pid}`,
                  method: mode,
                });
              }
              return sendJson(res, 422, { ok: false, error: up.error || 'Could not publish CTA photo.' });
            }
            const ctaParams = new URLSearchParams();
            ctaParams.set('access_token', pageAccessToken);
            ctaParams.set('link', linkTarget);
            if (caption) ctaParams.set('message', caption);
            if (headline) ctaParams.set('name', headline);
            if (directUrl && /^https?:\/\//i.test(directUrl)) ctaParams.set('picture', directUrl);
            ctaParams.set('call_to_action', JSON.stringify({ type: ctaType, value: { link: linkTarget } }));
            if (scheduledTime) {
              ctaParams.set('published', 'false');
              ctaParams.set('scheduled_publish_time', String(scheduledTime));
            }
            const cRes = await fetch(`${graphBase}/feed`, { method: 'POST', body: ctaParams });
            const cData = (await cRes.json()) as { id?: string; error?: { message: string } };
            if (cRes.ok && cData.id) {
              return sendJson(res, 200, {
                ok: true,
                postId: cData.id,
                postUrl: `https://www.facebook.com/${cData.id}`,
                method: mode,
              });
            }
            return sendJson(res, 422, {
              ok: false,
              error: cData.error?.message || 'Could not publish CTA post.',
            });
          }

          // 6. Photo publishing (supports both http(s) URL and uploaded data:image/... base64)
          if (mode === 'photo' && directUrl) {
            const extra: Record<string, string> = {};
            if (caption) extra.caption = caption;
            if (scheduledTime) {
              extra.published = 'false';
              extra.scheduled_publish_time = String(scheduledTime);
            }
            const up = await uploadPhotoToPage(directUrl, extra);
            if (up.ok && (up.post_id || up.id)) {
              const pid = up.post_id || up.id || '';
              return sendJson(res, 200, {
                ok: true,
                postId: pid,
                postUrl: `https://www.facebook.com/${pid}`,
                method: 'photo',
              });
            }
            return sendJson(res, 422, {
              ok: false,
              error: up.error || 'Could not publish photo to Facebook Page.',
            });
          }

          // 4. Text & Link publishing
          const textParams = new URLSearchParams();
          textParams.set('access_token', pageAccessToken);
          textParams.set('message', caption || 'Published via TubeFlow Studio');
          if (directUrl) textParams.set('link', directUrl);
          if (scheduledTime) {
            textParams.set('published', 'false');
            textParams.set('scheduled_publish_time', String(scheduledTime));
          }
          const tRes = await fetch(`${graphBase}/feed`, { method: 'POST', body: textParams });
          const tData = (await tRes.json()) as { id?: string; error?: { message: string } };
          if (tRes.ok && tData.id) {
            return sendJson(res, 200, {
              ok: true,
              postId: tData.id,
              postUrl: `https://www.facebook.com/${tData.id}`,
              method: 'feed',
            });
          }

          return sendJson(res, 422, {
            ok: false,
            error: tData.error?.message || 'Facebook Graph API rejected the post.',
          });
        } catch (err) {
          return sendJson(res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : 'Publishing error.',
          });
        }
      });

      middlewares.use('/api/local-video', (req, res, next) => {
        if (req.method !== 'GET') return next();
        const parsed = new URL(req.url || '/', 'http://localhost');
        const id = parsed.searchParams.get('id') || '';
        const filePath = localMergedVideos.get(id);
        if (!filePath || !fs.existsSync(filePath)) {
          res.statusCode = 404;
          res.end('Video expired');
          return;
        }
        const stat = fs.statSync(filePath);
        const range = req.headers.range;
        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Accept-Ranges', 'bytes');
        if (parsed.searchParams.get('download') === '1') {
          res.setHeader('Content-Disposition', 'attachment; filename="tubeflow-video.mp4"');
        }
        if (range) {
          const m = range.match(/bytes=(\d+)-(\d*)/);
          const start = m ? Number(m[1]) : 0;
          const end = m && m[2] ? Math.min(Number(m[2]), stat.size - 1) : stat.size - 1;
          res.statusCode = 206;
          res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
          res.setHeader('Content-Length', String(end - start + 1));
          fs.createReadStream(filePath, { start, end }).pipe(res);
          return;
        }
        res.statusCode = 200;
        res.setHeader('Content-Length', String(stat.size));
        fs.createReadStream(filePath).pipe(res);
      });

      // GET /api/proxy-media?url=...
      middlewares.use('/api/proxy-media', async (req, res, next) => {
        if (req.method !== 'GET') return next();
        try {
          const parsed = new URL(req.url || '', 'http://localhost');
          const target = parsed.searchParams.get('url');
          if (!target || !/^https?:\/\//i.test(target)) {
            res.statusCode = 400;
            res.end('Missing url');
            return;
          }

          const isLookaside = target.includes('lookaside.fbsbx.com');
          const headers: Record<string, string> = {
            'User-Agent': isLookaside
              ? 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'
              : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
          };
          if (req.headers.range) {
            headers['Range'] = req.headers.range;
          }

          const upstream = await fetch(target, { headers, redirect: 'follow' });
          res.statusCode = upstream.status;

          const passthroughHeaders = [
            'content-type',
            'content-length',
            'content-range',
            'accept-ranges',
            'cache-control',
          ];
          passthroughHeaders.forEach((h) => {
            const val = upstream.headers.get(h);
            if (val) res.setHeader(h, val);
          });
          res.setHeader('Access-Control-Allow-Origin', '*');
          if (parsed.searchParams.get('download') === '1') {
            const ct = (upstream.headers.get('content-type') || '').toLowerCase();
            const ext = ct.includes('image/png')
              ? 'png'
              : ct.includes('image/')
              ? 'jpg'
              : 'mp4';
            res.setHeader('Content-Disposition', `attachment; filename="tubeflow-${Date.now()}.${ext}"`);
          }

          if (!upstream.body) {
            res.end();
            return;
          }

          const reader = upstream.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (!res.writableEnded) res.write(Buffer.from(value));
          }
          if (!res.writableEnded) res.end();
        } catch {
          if (!res.headersSent) {
            res.statusCode = 502;
            res.end('Media proxy failed');
          }
        }
      });
}

function videoResolverPlugin(): Plugin {
  return {
    name: 'tubeflow-video-resolver',
    configureServer(server) {
      registerTubeFlowMiddlewares(server.middlewares);
    },
    configurePreviewServer(server) {
      registerTubeFlowMiddlewares(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), videoResolverPlugin()],
  server: {
    port: 5173,
    open: false,
    allowedHosts: true,
  },
  preview: {
    port: Number(process.env.PORT) || 5173,
    host: true,
    open: false,
    allowedHosts: true,
  },
});