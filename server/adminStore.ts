import {collect, deliver, receipt, registration, type AlertState} from './telegramAlerts';
import { active, expiresAfter } from '../src/lib/subscription';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import pg from 'pg';
import { processSingleAutoReplyRule, type StoredAutoReplyRule } from './autoReplyEngine';

export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'setrosa35@gmail.com').trim().toLowerCase();
const DEFAULT_ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || 'admin123456').trim();
const TOKEN_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(`tubeflow-secret-${ADMIN_EMAIL}-v1`).digest('hex');

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'tubeflow-db.json');

// ---------- Optional Supabase / Postgres persistence (set DATABASE_URL) ----------
const DATABASE_URL = (process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || '').trim();
let pgPool: pg.Pool | null = null;
let pgChain: Promise<unknown> = Promise.resolve();

function persistToPostgres(db: TubeFlowDb) {
  if (!pgPool) return;
  const pool = pgPool;
  const json = JSON.stringify(db);
  pgChain = pgChain
    .then(() =>
      pool.query(
        'INSERT INTO tubeflow_state (id, data, updated_at) VALUES (1, $1::jsonb, now()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()',
        [json]
      )
    )
    .catch((err) => console.log('[TubeFlow DB] Postgres save failed:', err instanceof Error ? err.message : err));
}

async function initPostgres() {
  if (!DATABASE_URL) return;
  try {
    pgPool = new pg.Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 3 });
    await pgPool.query('CREATE TABLE IF NOT EXISTS tubeflow_state (id int PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz DEFAULT now())');
    const r = await pgPool.query('SELECT data FROM tubeflow_state WHERE id = 1');
    if (r.rows[0]?.data) {
      const parsed = r.rows[0].data as Partial<TubeFlowDb>;
      dbCache = {
        users: parsed.users || [],
        payments: parsed.payments || [],
        intents: parsed.intents || [],
        activities: parsed.activities || [],
        consoleConfig: parsed.consoleConfig,
        autoReplyRules: parsed.autoReplyRules || [],
        postHistory: parsed.postHistory || [],
        savedCardImages: parsed.savedCardImages || [],
        protectedLinks: parsed.protectedLinks || [],
        telegramAlerts: parsed.telegramAlerts,
      };
      console.log('[TubeFlow DB] Loaded from Postgres:', dbCache.users.length, 'users');
    } else {
      console.log('[TubeFlow DB] Postgres empty - seeding from local state');
      persistToPostgres(ensureDb());
    }
  } catch (err) {
    console.log('[TubeFlow DB] Postgres init failed, using local file:', err instanceof Error ? err.message : err);
    pgPool = null;
  }
}

export type PlanTierKey = 'free' | 'standard' | 'advance' | 'professional';

export interface StoredUser {
  avatar?: string;
  id: string;
  name: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  role: 'admin' | 'user';
  paid: boolean;
  plan: string;
  planTier?: PlanTierKey;
  paidUntil: string | null;
  paymentStatus: 'none' | 'pending' | 'approved' | 'rejected';
  postsCount: number;
  postsByDay?: Record<string, number>;
  resetCodeHash?: string;
  resetExpiresAt?: number;
  resetAttempts?: number;
  resetRequestedAt?: number;
  connectedPagesCount: number;
  fbConnection?: unknown;
  referralCode?: string;
  referredByUserId?: string;
  referralRewarded?: boolean;
  referralCount?: number;
  referralBonusDays?: number;
  createdAt: string;
  lastActiveAt: string;
}

export interface StoredPaymentRequest {
  approvedAt?: string;
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  planName: string;
  amount: string;
  durationDays: number;
  note: string;
  slipDataUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface StoredActivityLog {
  id: string;
  userEmail: string;
  userName: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface StoredPaymentIntent {
  promoCode?: string;
  paidAmount?: number;
  refCode: string;
  userId: string;
  userEmail: string;
  userName: string;
  planId: 'standard' | 'advance' | 'professional';
  planName: string;
  expectedAmount: number;
  durationDays: number;
  khqrMd5?: string;
  status: 'waiting' | 'approved' | 'expired';
  createdAt: string;
  expiresAt: string;
  approvedAt?: string;
  matchedMessage?: string;
}

export interface StoredPostHistoryItem {
  id: string;
  userId: string;
  pageName: string;
  mode: string;
  caption: string;
  postId?: string;
  postUrl?: string;
  scheduledAt?: string;
  status: 'published' | 'scheduled';
  isProtected?: boolean;
  createdAt: string;
}

export interface StoredCardImage {
  id: string;
  userId: string;
  dataUrl: string;
  label: string;
  createdAt: string;
}

interface TubeFlowDb {
  consoleConfig?: ConsoleConfig;
  users: StoredUser[];
  payments: StoredPaymentRequest[];
  intents: StoredPaymentIntent[];
  activities: StoredActivityLog[];
  autoReplyRules?: StoredAutoReplyRule[];
  postHistory?: StoredPostHistoryItem[];
  savedCardImages?: StoredCardImage[];
  protectedLinks?: string[];
  telegramAlerts?: AlertState;
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const h = crypto.scryptSync(password, s, 64).toString('hex');
  return { salt: s, hash: h };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function createSessionToken(userId: string, email: string, role: 'admin' | 'user'): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, email, role, iat: Date.now() }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string
): { uid: string; email: string; role: 'admin' | 'user' } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      email?: string;
      role?: 'admin' | 'user';
    };
    if (!parsed.uid || !parsed.email || !parsed.role) return null;
    return { uid: parsed.uid, email: parsed.email, role: parsed.role };
  } catch {
    return null;
  }
}

function deriveNameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'User';
  return local.replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

let dbCache: TubeFlowDb | null = null;

function ensureDb(): TubeFlowDb {
  if (dbCache) return dbCache;
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  let db: TubeFlowDb = { users: [], payments: [], intents: [], activities: [] };
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<TubeFlowDb>;
      db = {
        ...parsed,
        users: Array.isArray(parsed.users) ? parsed.users : [],
        payments: Array.isArray(parsed.payments) ? parsed.payments : [],
        intents: Array.isArray(parsed.intents) ? parsed.intents : [],
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      };
    } catch {
      db = { users: [], payments: [], intents: [], activities: [] };
    }
  }

  dbCache = db;

  // Ensure Admin account (setrosa35@gmail.com) always exists & has admin role
  const existingAdmin = db.users.find((u) => u.email.toLowerCase() === ADMIN_EMAIL);
  if (!existingAdmin) {
    const { salt, hash } = hashPassword(DEFAULT_ADMIN_PASSWORD);
    const now = new Date().toISOString();
    db.users.unshift({
      id: `usr_admin_${crypto.randomBytes(4).toString('hex')}`,
      name: 'Set Rosa (Admin)',
      email: ADMIN_EMAIL,
      passwordSalt: salt,
      passwordHash: hash,
      role: 'admin',
      paid: true,
      plan: 'Admin • គ្មានដែនកំណត់',
      paidUntil: null,
      paymentStatus: 'approved',
      postsCount: 0,
      connectedPagesCount: 0,
      createdAt: now,
      lastActiveAt: now,
    });
    saveDb(db);
  } else {
    let changed = false;
    if (existingAdmin.role !== 'admin' || !existingAdmin.paid) {
      existingAdmin.role = 'admin';
      existingAdmin.paid = true;
      existingAdmin.plan = 'Admin • គ្មានដែនកំណត់';
      changed = true;
    }
    // If ADMIN_PASSWORD env var is set, it is the source of truth for the admin password
    if (process.env.ADMIN_PASSWORD?.trim() && !verifyPassword(DEFAULT_ADMIN_PASSWORD, existingAdmin.passwordSalt, existingAdmin.passwordHash)) {
      const { salt, hash } = hashPassword(DEFAULT_ADMIN_PASSWORD);
      existingAdmin.passwordSalt = salt;
      existingAdmin.passwordHash = hash;
      changed = true;
    }
    if (changed) saveDb(db);
  }

  return db;
}

function saveDb(db: TubeFlowDb) {
  dbCache = db;
  try {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    /* read-only FS is fine when Postgres is configured */
  }
  persistToPostgres(db);
}

function normalizeUserAccess(u: StoredUser): boolean {
  if (u.role === 'admin') {
    u.paid = true;
    return false;
  }
  if (u.paid && !active(u)) {
    u.planTier = 'free';
    if (u.paymentStatus === 'approved') u.paymentStatus = 'none';
    u.paid = false;
    u.plan = 'ផុតកំណត់ (សូមបន្តកញ្ចប់)';
    return true;
  }
  return false;
}

function inferTierFromPlanName(planName?: string): PlanTierKey {
  const lower = (planName || '').toLowerCase();
  if(lower.startsWith('standard'))return 'standard';
  if(lower.startsWith('advance'))return 'advance';
  if (lower.includes('professional') || lower.includes('$5')) return 'professional';
  if (lower.includes('advance') || lower.includes('$4')) return 'advance';
  if (lower.includes('standard') || lower.includes('$3')) return 'standard';
  return 'standard';
}

function ensureReferralCode(u: StoredUser): string {
  if (!u.referralCode) {
    u.referralCode = `TF-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }
  return u.referralCode;
}

function applyReferralReward(db: TubeFlowDb, buyer: StoredUser) {
  if (!buyer.referredByUserId || buyer.referralRewarded) return;
  const referrer = db.users.find((u) => u.id === buyer.referredByUserId);
  if (!referrer) return;
  buyer.referralRewarded = true;
  const bonusDays = 7;
  const bonusMs = bonusDays * 24 * 60 * 60 * 1000;
  const nowMs = Date.now();
  const baseMs =
    referrer.paidUntil && new Date(referrer.paidUntil).getTime() > nowMs
      ? new Date(referrer.paidUntil).getTime()
      : nowMs;
  if (referrer.role !== 'admin') {
    referrer.paid = true;
    referrer.paidUntil = new Date(baseMs + bonusMs).toISOString();
    if (!referrer.planTier || referrer.planTier === 'free') {
      referrer.planTier = 'standard';
      referrer.plan = 'Standard (រង្វាន់ណែនាំ +7 ថ្ងៃ)';
    }
    referrer.paymentStatus = 'approved';
  }
  referrer.referralCount = (referrer.referralCount || 0) + 1;
  referrer.referralBonusDays = (referrer.referralBonusDays || 0) + bonusDays;
  pushActivity(
    db,
    referrer.email,
    referrer.name,
    `រង្វាន់ណែនាំមិត្តភក្ដិ (+${bonusDays} ថ្ងៃ)`,
    `${buyer.email} បានទិញកញ្ចប់`
  );
}

export function toPublicUser(u: StoredUser, token?: string) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    initials: deriveInitials(u.name),
    avatar: u.avatar,
    plan: u.plan,
    planTier: u.role === 'admin' ? 'professional' : u.paid ? u.planTier || inferTierFromPlanName(u.plan) : 'free',
    role: u.role,
    paid: u.role === 'admin' ? true : u.paid,
    paidUntil: u.paidUntil,
    paymentStatus: u.paymentStatus,
    referralCode: ensureReferralCode(u),
    referralCount: u.referralCount || 0,
    referralBonusDays: u.referralBonusDays || 0,
    ...(token ? { token } : {}),
  };
}

// Phnom Penh (UTC+7) calendar day key: YYYY-MM-DD
function dayKey(ms = Date.now()): string {
  return new Date(ms + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function toAdminUserRow(u: StoredUser) {
  const byDay = u.postsByDay || {};
  const todayKey = dayKey();
  let posts7d = 0;
  for (let i = 0; i < 7; i++) posts7d += byDay[dayKey(Date.now() - i * 86400000)] || 0;
  return {
    postsToday: byDay[todayKey] || 0,
    posts7d,
    postsByDay: byDay,
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    paid: u.role === 'admin' ? true : u.paid,
    plan: u.plan,
    planTier: u.role === 'admin' ? 'professional' : u.paid ? u.planTier || inferTierFromPlanName(u.plan) : 'free',
    paidUntil: u.paidUntil,
    paymentStatus: u.paymentStatus,
    postsCount: u.postsCount || 0,
    connectedPagesCount: u.connectedPagesCount || 0,
    createdAt: u.createdAt,
    lastActiveAt: u.lastActiveAt,
  };
}

function pushActivity(db: TubeFlowDb, userEmail: string, userName: string, action: string, detail: string) {
  db.activities.unshift({
    id: `act_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    userEmail,
    userName,
    action,
    detail,
    createdAt: new Date().toISOString(),
  });
  if (db.activities.length > 120) {
    db.activities = db.activities.slice(0, 120);
  }
}

export function registerAccount(
  emailRaw: string,
  password: string,
  customName?: string,
  referralCodeRaw?: string
) {
  const email = emailRaw.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false as const, error: 'សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលឱ្យបានត្រឹមត្រូវ។' };
  }
  if (!password || password.length < 6) {
    return { ok: false as const, error: 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។' };
  }

  const db = ensureDb();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    return { ok: false as const, error: 'អ៊ីមែលនេះមានគណនីរួចហើយ។ សូមចុចចូលគណនីវិញ។' };
  }

  const isAdmin = email === ADMIN_EMAIL;
  const { salt, hash } = hashPassword(password);
  const now = new Date().toISOString();
  const name = customName?.trim() || deriveNameFromEmail(email);
  const cleanRef = (referralCodeRaw || '').trim().toUpperCase();
  const referrer = cleanRef
    ? db.users.find((u) => (u.referralCode || '').toUpperCase() === cleanRef)
    : undefined;

  const newUser: StoredUser = {
    id: `usr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    name,
    email,
    passwordSalt: salt,
    passwordHash: hash,
    role: isAdmin ? 'admin' : 'user',
    paid: isAdmin,
    plan: isAdmin ? 'Admin • គ្មានដែនកំណត់' : 'មិនទាន់ទូទាត់ (ត្រូវការបើកសិទ្ធិ)',
    paidUntil: null,
    paymentStatus: isAdmin ? 'approved' : 'none',
    postsCount: 0,
    connectedPagesCount: 0,
    referralCode: `TF-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    ...(referrer ? { referredByUserId: referrer.id } : {}),
    createdAt: now,
    lastActiveAt: now,
  };

  db.users.unshift(newUser);
  if(alertsEnabled() && !isAdmin) registration(db,newUser);
  pushActivity(db, newUser.email, newUser.name, 'ចុះឈ្មោះគណនីថ្មី', `Role: ${newUser.role}`);
  saveDb(db);

  const token = createSessionToken(newUser.id, newUser.email, newUser.role);
  return { ok: true as const, user: toPublicUser(newUser, token) };
}

export function loginAccount(emailRaw: string, password: string) {
  const email = emailRaw.trim().toLowerCase();
  const db = ensureDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user) {
    return {
      ok: false as const,
      error: 'រកមិនឃើញគណនីនេះទេ។ សូមចុច "បង្កើតគណនីថ្មី" ខាងក្រោមដើម្បីចុះឈ្មោះ។',
    };
  }
  if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    return { ok: false as const, error: 'ពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ។ សូមព្យាយាមម្ដងទៀត។' };
  }

  normalizeUserAccess(user);
  user.lastActiveAt = new Date().toISOString();
  pushActivity(db, user.email, user.name, 'ចូលគណនី', user.role === 'admin' ? 'Admin Login' : 'User Login');
  saveDb(db);

  const token = createSessionToken(user.id, user.email, user.role);
  return { ok: true as const, user: toPublicUser(user, token) };
}

export function requestPasswordReset(emailRaw: string) {
  const email = emailRaw.trim().toLowerCase();
  const db = ensureDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user) return { ok: true as const, sent: false as const };
  const now = Date.now();
  if (user.resetRequestedAt && now - user.resetRequestedAt < 60 * 1000) {
    return { ok: false as const, error: 'សូមរង់ចាំ ១ នាទី មុនស្នើសុំកូដម្ដងទៀត។' };
  }
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  user.resetCodeHash = crypto.createHash('sha256').update(`${user.id}:${code}`).digest('hex');
  user.resetExpiresAt = now + 30 * 60 * 1000;
  user.resetAttempts = 0;
  user.resetRequestedAt = now;
  pushActivity(db, user.email, user.name, 'ស្នើសុំកំណត់ពាក្យសម្ងាត់ឡើងវិញ', 'កូដត្រូវបានផ្ញើទៅ Admin');
  saveDb(db);
  return { ok: true as const, sent: true as const, code, userName: user.name, userEmail: user.email };
}

export function resetPasswordWithCode(emailRaw: string, codeRaw: string, newPassword: string) {
  const email = emailRaw.trim().toLowerCase();
  const code = codeRaw.trim();
  if (newPassword.length < 6) return { ok: false as const, error: 'ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។' };
  const db = ensureDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  const bad = { ok: false as const, error: 'កូដមិនត្រឹមត្រូវ ឬផុតកំណត់។ សូមស្នើសុំកូដថ្មី។' };
  if (!user || !user.resetCodeHash || !user.resetExpiresAt) return bad;
  if (Date.now() > user.resetExpiresAt || (user.resetAttempts || 0) >= 5) {
    user.resetCodeHash = undefined;
    user.resetExpiresAt = undefined;
    saveDb(db);
    return bad;
  }
  const given = crypto.createHash('sha256').update(`${user.id}:${code}`).digest('hex');
  const ok =
    given.length === user.resetCodeHash.length &&
    crypto.timingSafeEqual(Buffer.from(given), Buffer.from(user.resetCodeHash));
  if (!ok) {
    user.resetAttempts = (user.resetAttempts || 0) + 1;
    saveDb(db);
    return bad;
  }
  const { salt, hash } = hashPassword(newPassword);
  user.passwordSalt = salt;
  user.passwordHash = hash;
  user.resetCodeHash = undefined;
  user.resetExpiresAt = undefined;
  user.resetAttempts = 0;
  pushActivity(db, user.email, user.name, 'កំណត់ពាក្យសម្ងាត់ថ្មីជោគជ័យ', 'តាមរយៈកូដ Admin');
  saveDb(db);
  return { ok: true as const };
}

export function getAuthenticatedUser(token: string) {
  const claims = verifySessionToken(token);
  if (!claims) return null;
  const db = ensureDb();
  const user = db.users.find((u) => u.id === claims.uid || u.email.toLowerCase() === claims.email.toLowerCase());
  if (!user) return null;
  const changed = normalizeUserAccess(user);
  if (changed) saveDb(db);
  return { db, user };
}

export function submitPaymentRequest(
  token: string,
  payload: { planName: string; amount: string; durationDays: number; note: string; slipDataUrl?: string }
) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'សូមចូលគណនីជាមុនសិន។' };
  const { db, user } = auth;

  const reqItem: StoredPaymentRequest = {
    id: `pay_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    userId: user.id,
    userEmail: user.email,
    userName: user.name,
    planName: payload.planName || 'Pro Studio',
    amount: payload.amount || '$24',
    durationDays: 30,
    note: (payload.note || '').slice(0, 300),
    slipDataUrl: payload.slipDataUrl && payload.slipDataUrl.startsWith('data:image/') ? payload.slipDataUrl : undefined,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  db.payments.unshift(reqItem);
  if (user.role !== 'admin') {
    user.paymentStatus = 'pending';
  }
  user.lastActiveAt = new Date().toISOString();
  pushActivity(db, user.email, user.name, 'ផ្ញើវិក្កយបត្រទូទាត់', `${reqItem.planName} (${reqItem.amount})`);
  saveDb(db);

  return { ok: true as const, payment: reqItem, user: toPublicUser(user, token) };
}

export function recordActivity(
  token: string,
  action: string,
  detail: string,
  opts?: { incrementPosts?: number; connectedPagesCount?: number }
) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return;
  const { db, user } = auth;
  if (opts?.incrementPosts) {
    user.postsCount = (user.postsCount || 0) + opts.incrementPosts;
    const byDay = user.postsByDay || {};
    const k = dayKey();
    byDay[k] = (byDay[k] || 0) + opts.incrementPosts;
    // keep only the last 92 days
    const keys = Object.keys(byDay).sort();
    while (keys.length > 92) delete byDay[keys.shift() as string];
    user.postsByDay = byDay;
  }
  if (typeof opts?.connectedPagesCount === 'number') {
    user.connectedPagesCount = opts.connectedPagesCount;
  }
  user.lastActiveAt = new Date().toISOString();
  pushActivity(db, user.email, user.name, action, detail);
  saveDb(db);
}

export function getUserFbConnection(token: string) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  return { ok: true as const, fbConnection: auth.user.fbConnection ?? null };
}

export function saveUserFbConnection(token: string, fbConnection: unknown) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const { db, user } = auth;
  user.fbConnection = fbConnection ?? undefined;
  const pagesLen =
    fbConnection && typeof fbConnection === 'object' && Array.isArray((fbConnection as { pages?: unknown[] }).pages)
      ? (fbConnection as { pages: unknown[] }).pages.length
      : 0;
  user.connectedPagesCount = pagesLen;
  user.lastActiveAt = new Date().toISOString();
  saveDb(db);
  return { ok: true as const, fbConnection: user.fbConnection ?? null };
}

export function getUserAutoReplyRules(token: string) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const rules = (auth.db.autoReplyRules || [])
    .filter((r) => r.userId === auth.user.id)
    .map(({ pageAccessToken: _tok, repliedCommentIds: _ids, ...rest }) => rest);
  return { ok: true as const, rules };
}

export async function createUserAutoReplyRule(
  token: string,
  payload: {
    pageId: string;
    pageName: string;
    pageAccessToken: string;
    postId: string;
    postPreview: string;
    replyMessage: string;
    delaySeconds?: number;
    replyAll?: boolean;
    keywords?: string;
    autoLike?: boolean;
    autoInbox?: boolean;
    inboxMessage?: string;
  }
) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const { db, user } = auth;
  if (!payload.pageId || !payload.pageAccessToken || !payload.postId || !payload.replyMessage.trim()) {
    return { ok: false as const, error: 'សូមជ្រើសរើសផេក ផុស និងសារឆ្លើយតបឱ្យបានគ្រប់គ្រាន់។' };
  }
  const rule: StoredAutoReplyRule = {
    id: `ar_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    userId: user.id,
    pageId: payload.pageId,
    pageName: payload.pageName || 'Facebook Page',
    pageAccessToken: payload.pageAccessToken,
    postId: payload.postId.trim(),
    postPreview: (payload.postPreview || payload.postId).slice(0, 140),
    replyMessage: payload.replyMessage.trim(),
    delaySeconds: Math.max(0, Number(payload.delaySeconds) || 0),
    replyAll: payload.replyAll !== false,
    keywords: (payload.keywords || '').trim(),
    autoLike: Boolean(payload.autoLike),
    autoInbox: Boolean(payload.autoInbox),
    inboxMessage: (payload.inboxMessage || '').trim(),
    active: true,
    repliedCommentIds: [],
    repliedCount: 0,
    createdAt: new Date().toISOString(),
  };
  if (!db.autoReplyRules) db.autoReplyRules = [];
  db.autoReplyRules.unshift(rule);
  pushActivity(db, user.email, user.name, 'បង្កើត Auto Reply Comment', `${rule.pageName} • ${rule.postPreview.slice(0, 45)}`);
  saveDb(db);

  // Trigger an immediate first scan
  const check = await processSingleAutoReplyRule(rule, () => active(user));
  if (check.changed) saveDb(db);

  const { pageAccessToken: _t, repliedCommentIds: _i, ...safeRule } = rule;
  return { ok: true as const, rule: safeRule, repliedNow: check.repliedNow };
}

export function toggleUserAutoReplyRule(token: string, ruleId: string) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const { db, user } = auth;
  const rule = (db.autoReplyRules || []).find((r) => r.id === ruleId && r.userId === user.id);
  if (!rule) return { ok: false as const, error: 'រកមិនឃើញច្បាប់នេះទេ។' };
  rule.active = !rule.active;
  saveDb(db);
  return { ok: true as const, active: rule.active };
}

export function deleteUserAutoReplyRule(token: string, ruleId: string) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const { db, user } = auth;
  db.autoReplyRules = (db.autoReplyRules || []).filter((r) => !(r.id === ruleId && r.userId === user.id));
  saveDb(db);
  return { ok: true as const };
}

export async function runUserAutoReplyRuleNow(token: string, ruleId: string, freshPageAccessToken?: string) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const { db, user } = auth;
  const rule = (db.autoReplyRules || []).find((r) => r.id === ruleId && r.userId === user.id);
  if (!rule) return { ok: false as const, error: 'រកមិនឃើញច្បាប់នេះទេ។' };
  let tokenUpdated = false;
  if (freshPageAccessToken && freshPageAccessToken.trim() && freshPageAccessToken.trim() !== rule.pageAccessToken) {
    rule.pageAccessToken = freshPageAccessToken.trim();
    tokenUpdated = true;
  }
  const wasActive = rule.active;
  rule.active = true;
  const res = await processSingleAutoReplyRule(rule, () => active(user));
  rule.active = wasActive;
  if (res.changed || tokenUpdated) saveDb(db);
  return {
    ok: true as const,
    repliedNow: res.repliedNow,
    repliedCount: rule.repliedCount,
    error: res.error,
  };
}

export function syncUserAutoReplyTokens(token: string, pageTokens: Record<string, string>) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const { db, user } = auth;
  let updated = 0;
  for (const rule of db.autoReplyRules || []) {
    if (rule.userId !== user.id) continue;
    const fresh = typeof pageTokens[rule.pageId] === 'string' ? pageTokens[rule.pageId].trim() : '';
    if (fresh && fresh !== rule.pageAccessToken) {
      rule.pageAccessToken = fresh;
      updated++;
    }
  }
  if (updated > 0) saveDb(db);
  return { ok: true as const, updated };
}

let autoReplyTimer: ReturnType<typeof setInterval> | null = null;
let autoReplyBusy = false;

export function startAutoReplyWorker() {
  if (autoReplyTimer) return;
  autoReplyTimer = setInterval(async () => {
    if (autoReplyBusy || publicConfig().maintenance) return;
    autoReplyBusy = true;
    try {
      const db = ensureDb();
      const activeRules = (db.autoReplyRules || []).filter((r) => r.active);
      if (activeRules.length === 0) return;
      let anyChanged = false;
      for (const rule of activeRules) {
        const owner = db.users.find(u=>u.id===rule.userId);
        if (!active(owner)) continue;
        const res = await processSingleAutoReplyRule(rule, () => active(owner));
        if (res.changed) anyChanged = true;
      }
      if (anyChanged) saveDb(db);
    } catch {
      // ignore worker cycle error
    } finally {
      autoReplyBusy = false;
    }
  }, 25_000);
}

export function getUserPostHistory(token: string) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const items = (auth.db.postHistory || []).filter((p) => p.userId === auth.user.id);
  return { ok: true as const, items };
}

function extractLinkTokens(raw: string): string[] {
  const s = (raw || '').trim().toLowerCase();
  if (!s) return [];
  const tokens = new Set<string>();
  const noHash = s.split('#')[0].replace(/\/+$/, '');
  tokens.add(noHash);
  try {
    const u = new URL(s);
    tokens.add(`${u.hostname.replace(/^www\./, '')}${u.pathname.replace(/\/+$/, '')}`);
    const story = u.searchParams.get('story_fbid');
    const idParam = u.searchParams.get('id');
    const vParam = u.searchParams.get('v');
    if (story) tokens.add(story);
    if (story && idParam) tokens.add(`${idParam}_${story}`);
    if (vParam) tokens.add(vParam);
  } catch {
    // raw ID
  }
  const fbComposite = s.match(/(\d{6,25}_\d{6,25})/);
  if (fbComposite) {
    tokens.add(fbComposite[1]);
    tokens.add(fbComposite[1].split('_')[1]);
  }
  const pfbid = s.match(/(pfbid[a-z0-9]+)/i);
  if (pfbid) tokens.add(pfbid[1].toLowerCase());
  const shareCode = s.match(/\/share\/[pvrg]\/([a-z0-9]+)/i);
  if (shareCode) tokens.add(`share:${shareCode[1].toLowerCase()}`);
  const vidNum = s.match(/\/(?:videos|reel|posts)\/(\d{6,25})/i);
  if (vidNum) tokens.add(vidNum[1]);
  return Array.from(tokens).filter((t) => t.length >= 6);
}

export function addProtectedLink(rawValues: (string | undefined)[]) {
  const db = ensureDb();
  if (!db.protectedLinks) db.protectedLinks = [];
  const set = new Set(db.protectedLinks);
  for (const val of rawValues) {
    if (!val) continue;
    for (const tok of extractLinkTokens(val)) set.add(tok);
  }
  db.protectedLinks = Array.from(set).slice(-2000);
  saveDb(db);
}

export function removeProtectedLink(rawValues: (string | undefined)[]) {
  const db = ensureDb();
  if (!db.protectedLinks || db.protectedLinks.length === 0) return;
  const toRemove = new Set<string>();
  for (const val of rawValues) {
    if (!val) continue;
    for (const tok of extractLinkTokens(val)) toRemove.add(tok);
  }
  db.protectedLinks = db.protectedLinks.filter((t) => !toRemove.has(t));
  saveDb(db);
}

export function isLinkProtected(rawValues: (string | undefined)[]): boolean {
  const db = ensureDb();
  const list = db.protectedLinks || [];
  if (list.length === 0) return false;
  const set = new Set(list);
  for (const val of rawValues) {
    if (!val) continue;
    for (const tok of extractLinkTokens(val)) {
      if (set.has(tok)) return true;
    }
  }
  return false;
}

export function togglePostHistoryProtection(token: string, historyId: string) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const { db, user } = auth;
  const item = (db.postHistory || []).find((p) => p.id === historyId && p.userId === user.id);
  if (!item) return { ok: false as const, error: 'រកមិនឃើញផុសនេះទេ។' };
  item.isProtected = !item.isProtected;
  if (item.isProtected) {
    addProtectedLink([item.postId, item.postUrl]);
  } else {
    removeProtectedLink([item.postId, item.postUrl]);
  }
  saveDb(db);
  return { ok: true as const, isProtected: item.isProtected };
}

export function addUserPostHistory(
  token: string,
  payload: {
    pageName: string;
    mode: string;
    caption: string;
    postId?: string;
    postUrl?: string;
    scheduledAt?: string;
    status?: 'published' | 'scheduled';
    isProtected?: boolean;
  }
) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const { db, user } = auth;
  const isProtected = Boolean(payload.isProtected);
  const item: StoredPostHistoryItem = {
    id: `ph_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    userId: user.id,
    pageName: payload.pageName || 'Facebook Page',
    mode: payload.mode || 'Post',
    caption: (payload.caption || '').slice(0, 160),
    postId: payload.postId,
    postUrl: payload.postUrl,
    scheduledAt: payload.scheduledAt,
    status: payload.status === 'scheduled' ? 'scheduled' : 'published',
    isProtected,
    createdAt: new Date().toISOString(),
  };
  if (isProtected) {
    if (!db.protectedLinks) db.protectedLinks = [];
    const set = new Set(db.protectedLinks);
    for (const v of [payload.postId, payload.postUrl]) {
      if (v) for (const tok of extractLinkTokens(v)) set.add(tok);
    }
    db.protectedLinks = Array.from(set).slice(-2000);
  }
  if (!db.postHistory) db.postHistory = [];
  db.postHistory.unshift(item);
  if (db.postHistory.length > 500) db.postHistory = db.postHistory.slice(0, 500);
  saveDb(db);
  return { ok: true as const, item };
}

export function getUserCardImages(token: string) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const images = (auth.db.savedCardImages || []).filter((img) => img.userId === auth.user.id);
  return { ok: true as const, images };
}

export function addUserCardImage(token: string, payload: { dataUrl: string; label?: string }) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const { db, user } = auth;
  const dataUrl = (payload.dataUrl || '').trim();
  if (!dataUrl.startsWith('data:image/') || dataUrl.length > 2_500_000) {
    return { ok: false as const, error: 'Invalid or too large image' };
  }
  if (!db.savedCardImages) db.savedCardImages = [];
  // Avoid duplicate identical image
  const existing = db.savedCardImages.find((x) => x.userId === user.id && x.dataUrl === dataUrl);
  if (existing) return { ok: true as const, image: existing };

  const item: StoredCardImage = {
    id: `img_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    userId: user.id,
    dataUrl,
    label: (payload.label || 'រូបភាព Card 2').slice(0, 60),
    createdAt: new Date().toISOString(),
  };
  db.savedCardImages.unshift(item);
  // Keep latest 12 images per user
  const userImgs = db.savedCardImages.filter((x) => x.userId === user.id);
  if (userImgs.length > 12) {
    const dropIds = new Set(userImgs.slice(12).map((x) => x.id));
    db.savedCardImages = db.savedCardImages.filter((x) => !dropIds.has(x.id));
  }
  saveDb(db);
  return { ok: true as const, image: item };
}

export function deleteUserCardImage(token: string, imageId: string) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const { db, user } = auth;
  db.savedCardImages = (db.savedCardImages || []).filter(
    (x) => !(x.id === imageId && x.userId === user.id)
  );
  saveDb(db);
  return { ok: true as const };
}

export function getAdminDashboardData(token: string) {
  const auth = getAuthenticatedUser(token);
  if (!auth || auth.user.role !== 'admin') {
    return { ok: false as const, error: 'Admin access required.' };
  }
  const { db } = auth;
  let dirty = false;
  for (const u of db.users) {
    if (normalizeUserAccess(u)) dirty = true;
  }
  if (dirty) saveDb(db);

  const now = new Date();
  const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  let totalRevenueUsd = 0;
  let revenueThisMonthUsd = 0;
  let approvedOrdersCount = 0;

  for (const it of db.intents) {
    if (it.status !== 'approved') continue;
    const amt = Number(it.paidAmount ?? it.expectedAmount ?? 0);
    totalRevenueUsd += amt;
    approvedOrdersCount += 1;
    const dt = new Date(it.approvedAt || it.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    if (key === thisMonthKey) revenueThisMonthUsd += amt;
  }
  for (const pm of db.payments) {
    if (pm.status !== 'approved') continue;
    const num = Number(String(pm.amount || '').replace(/[^0-9.]/g, '')) || 0;
    totalRevenueUsd += num;
    approvedOrdersCount += 1;
    const dt = new Date(pm.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    if (key === thisMonthKey) revenueThisMonthUsd += num;
  }

  return {
    ok: true as const,
    users: db.users.map(toAdminUserRow),
    payments: db.payments,
    activities: db.activities.slice(0, 50),
    telegramConfigured: alertsEnabled(),
    revenueSummary: {
      totalRevenueUsd,
      revenueThisMonthUsd,
      approvedOrdersCount,
    },
  };
}

export function adminUpdateUserSubscription(
  token: string,
  targetUserId: string,
  opts: { paid: boolean; plan?: string; durationDays?: number }
) {
  const auth = getAuthenticatedUser(token);
  if (!auth || auth.user.role !== 'admin') {
    return { ok: false as const, error: 'Admin access required.' };
  }
  const { db, user: adminUser } = auth;
  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) return { ok: false as const, error: 'រកមិនឃើញ User នេះទេ។' };
  if (target.role === 'admin') {
    return { ok: false as const, error: 'មិនអាចចាក់សោគណនី Admin បានទេ។' };
  }

  if (opts.paid) {
    const days = Math.max(1, Number(opts.durationDays) || 30);
    const tier = inferTierFromPlanName(opts.plan);
    const until = expiresAfter(target, tier, days);
    target.paid = true;
    target.planTier = tier;
    target.plan = opts.plan || `Standard ($${config(db).prices.standard}/ខែ)`;
    target.paidUntil = until;
    target.paymentStatus = 'approved';
    pushActivity(db, adminUser.email, adminUser.name, 'Admin បើកសិទ្ធិប្រើប្រាស់', `${target.email} → ${target.plan}`);
  } else {
    target.paid = false;
    target.planTier = 'free';
    target.plan = 'ត្រូវបានចាក់សោ (មិនទាន់ទូទាត់)';
    target.paidUntil = null;
    pushActivity(db, adminUser.email, adminUser.name, 'Admin ចាក់សោគណនី', target.email);
  }

  saveDb(db);
  return { ok: true as const, user: toAdminUserRow(target) };
}

export function adminReviewPaymentRequest(
  token: string,
  paymentId: string,
  decision: 'approved' | 'rejected'
) {
  const auth = getAuthenticatedUser(token);
  if (!auth || auth.user.role !== 'admin') {
    return { ok: false as const, error: 'Admin access required.' };
  }
  const { db, user: adminUser } = auth;
  const payment = db.payments.find((p) => p.id === paymentId);
  if (!payment) return { ok: false as const, error: 'រកមិនឃើញសំណើទូទាត់នេះទេ។' };

  if (payment.status !== 'pending') return {ok:false as const,error:'Payment already reviewed'};
  payment.status = decision;
  if (decision === 'approved') payment.approvedAt ??= new Date().toISOString();
  const target = db.users.find((u) => u.id === payment.userId || u.email === payment.userEmail);
  if (target && target.role !== 'admin') {
    if (decision === 'approved') {
      const until = expiresAfter(target, inferTierFromPlanName(payment.planName), payment.durationDays);
      if(alertsEnabled())receipt(db,target,{
        previous:target.paidUntil,until,plan:payment.planName,days:payment.durationDays,
        ref:payment.id,amount:Number(payment.amount.replace(/[^0-9.]/g,''))||0,method:'Admin',
      },Date.parse(payment.approvedAt!));
      target.paid = true;
      target.planTier = inferTierFromPlanName(payment.planName);
      target.plan = `${payment.planName} (${payment.amount})`;
      target.paidUntil = until;
      target.paymentStatus = 'approved';
      applyReferralReward(db, target);
      pushActivity(
        db,
        adminUser.email,
        adminUser.name,
        'អនុម័តការទូទាត់',
        `${target.email} • ${payment.planName} (${payment.amount})`
      );
    } else {
      target.paymentStatus = 'rejected';
      pushActivity(db, adminUser.email, adminUser.name, 'បដិសេធវិក្កយបត្រ', `${target.email} • ${payment.planName}`);
    }
  }

  saveDb(db);
  return { ok: true as const, payment };
}

export function adminResetUserPassword(token: string, targetUserId: string, newPassword: string) {
  const auth = getAuthenticatedUser(token);
  if (!auth || auth.user.role !== 'admin') {
    return { ok: false as const, error: 'Admin access required.' };
  }
  if (!newPassword || newPassword.length < 6) {
    return { ok: false as const, error: 'ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។' };
  }
  const { db, user: adminUser } = auth;
  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) return { ok: false as const, error: 'រកមិនឃើញ User នេះទេ។' };

  const { salt, hash } = hashPassword(newPassword);
  target.passwordSalt = salt;
  target.passwordHash = hash;
  pushActivity(db, adminUser.email, adminUser.name, 'Admin ប្ដូរពាក្យសម្ងាត់', target.email);
  saveDb(db);
  return { ok: true as const };
}

const PLAN_PRICES: Record<'standard' | 'advance' | 'professional', { name: string; price: number }> = {
  standard: { name: 'Standard', price: 3 },
  advance: { name: 'Advance', price: 4 },
  professional: { name: 'Professional', price: 5 },
};

type ConsoleConfig = {
  prices: Record<StoredPaymentIntent['planId'], number>;
  promos: {code: string; percent: number}[];
  message: string;
  maintenance: boolean;
};

function config(db: TubeFlowDb): ConsoleConfig {
  return db.consoleConfig ?? { prices: {standard:3,advance:4,professional:5}, promos:[], message:'', maintenance:false };
}

export function publicConfig() {
  const {prices,message,maintenance} = config(ensureDb());
  return {prices,message,maintenance};
}

export function updateAvatar(token: string, value: unknown) {
  const auth = getAuthenticatedUser(token);
  if (!auth || typeof value !== 'string' || value.length > 120000 ||
      (value !== '' && !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(value))) return {ok:false};
  auth.user.avatar = value;
  saveDb(auth.db);
  return {ok:true, user:toPublicUser(auth.user,token)};
}

export function adminConsole(token: string, body?: Record<string,unknown>) {
  const auth = getAuthenticatedUser(token);
  if (auth?.user.role !== 'admin') return {ok:false,error:'Admin access required'};
  const db=auth.db;
  if (body) {
    const {prices,promos,message,maintenance}=body as Partial<ConsoleConfig>;
    const validPrice=(v:number)=> Number.isFinite(v) && v>=1 && v<=9999 && Number(v.toFixed(2))===v;
    if (!prices || ![prices.standard,prices.advance,prices.professional].every(validPrice) ||
        !Array.isArray(promos) || promos.length>50 ||
        promos.some(p=>!p || typeof p.code!=='string' || !/^[A-Z0-9_-]{3,24}$/.test(p.code) ||
          !Number.isInteger(p.percent) || p.percent<1 || p.percent>95) ||
        new Set(promos.map(p=>p.code)).size!==promos.length ||
        typeof message!=='string' || message.length>500 || typeof maintenance!=='boolean')
      return {ok:false,error:'Check prices, promo codes and announcement.'};
    db.consoleConfig={prices:{standard:prices.standard,advance:prices.advance,professional:prices.professional},
      promos:promos.map(({code,percent})=>({code,percent})),message:message.trim(),maintenance};
    saveDb(db);
  }
  const revenue=[
    ...db.intents.filter(i=>i.status==='approved').map(i=>({date:i.approvedAt||i.createdAt,usd:i.paidAmount??i.expectedAmount})),
    ...db.payments.filter(i=>i.status==='approved').map(i=>({date:i.approvedAt||i.createdAt,usd:Number(i.amount.replace(/[^0-9.]/g,''))||0})),
  ];
  return {ok:true,settings:config(db),revenue};
}

export function createPaymentIntent(
  token: string,
  planIdRaw: string,
  promo = ''
) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'សូមចូលគណនីជាមុនសិន។' };
  const { db, user } = auth;

  const planId: 'standard' | 'advance' | 'professional' =
    planIdRaw === 'professional' ? 'professional' : planIdRaw === 'advance' ? 'advance' : 'standard';
  const planMeta = PLAN_PRICES[planId];
  const settings = config(db);
  const code = promo.trim().toUpperCase();
  const discount = settings.promos.find(p=>p.code===code);
  if (code && !discount) return {ok:false as const,error:'Invalid promo code'};
  const price = Math.round(Math.round(settings.prices[planId]*100)*(100-(discount?.percent||0))/100)/100;

  // Expire stale intents for this user
  const nowMs = Date.now();
  for (const it of db.intents) {
    if (it.status === 'waiting' && new Date(it.expiresAt).getTime() < nowMs) {
      it.status = 'expired';
    }
  }

  // Reuse an active waiting intent for the same user & plan if created < 15m ago
  const existing = db.intents.find(
    (it) =>
      it.userId === user.id &&
      it.planId === planId && it.expectedAmount === price && (it.promoCode || '') === code &&
      it.status === 'waiting' &&
      new Date(it.expiresAt).getTime() > nowMs + 10 * 60 * 1000
  );
  if (existing) {
    return { ok: true as const, intent: existing };
  }

  let refCode: string;
  do { refCode = `TF${crypto.randomInt(100000,1000000)}`; } while (db.intents.some(i=>i.refCode===refCode));
  const intent: StoredPaymentIntent = {
    refCode,
    userId: user.id,
    userEmail: user.email,
    userName: user.name,
    planId,
    planName: planMeta.name,
    expectedAmount: price,
    promoCode: code,
    durationDays: 30,
    status: 'waiting',
    createdAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(nowMs + 30 * 60 * 1000).toISOString(),
  };

  db.intents.unshift(intent);
  db.intents = db.intents.filter((it,i)=>i<200 || it.status!=='expired');
  saveDb(db);
  return { ok: true as const, intent };
}

export function attachIntentKhqrMd5(refCode: string, md5: string) {
  const db = ensureDb();
  const intent = db.intents.find((it) => it.refCode.toUpperCase() === refCode.toUpperCase());
  if (!intent) return;
  intent.khqrMd5 = md5;
  saveDb(db);
}

export function getTelegramAlertChatId(): string | null {
  const id=process.env.TELEGRAM_CHAT_ID?.trim();
  return id && /^-?\d+$/.test(id) ? id : null;
}

function alertsEnabled(){
  return Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim() && getTelegramAlertChatId());
}

let alertTimer: ReturnType<typeof setInterval> | undefined;
export function startTelegramAlerts(){
  const token=process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chat=getTelegramAlertChatId();
  if(alertTimer || !token || !chat)return;
  let busy=false, nextScan=0;
  const tick=async()=>{
    if(busy)return;
    busy=true;
    try{
      const db=ensureDb();
      const now=Date.now();
      if(now>=nextScan || db.telegramAlerts?.queue.length){
        if(collect(db,now)) saveDb(db);
        nextScan=now+30000;
      }
      if(db.telegramAlerts && await deliver(db.telegramAlerts,token,chat,now)) saveDb(db);
    }catch{console.warn('[Telegram] Alert worker failed');}
    finally{busy=false;}
  };
  alertTimer=setInterval(tick,3500);
  alertTimer.unref();
  void tick();
}

export function approveIntentFromBakong(token: string, refCode: string, paidAmount: number) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const { db, user } = auth;
  const intent = db.intents.find(
    (it) => it.refCode.toUpperCase() === refCode.trim().toUpperCase() && it.userId === user.id
  );
  if (!intent) return { ok: false as const, error: 'Intent not found' };
  if (intent.status !== 'waiting' || Date.parse(intent.expiresAt) <= Date.now()) return {ok:false as const,error:'Payment closed'};
  if (!Number.isFinite(paidAmount) || paidAmount < intent.expectedAmount) {
    return {
      ok: false as const,
      error: `ទូទាត់មិនគ្រប់ចំនួន ($${paidAmount.toFixed(2)} / $${intent.expectedAmount.toFixed(2)})`,
    };
  }
  const nowMs = Date.now();
  const paidAtIso = new Date(nowMs).toISOString();
  const until = expiresAfter(user, intent.planId, intent.durationDays, nowMs);
  intent.status = 'approved';
  intent.approvedAt = paidAtIso;
  intent.paidAmount = paidAmount;
  if(alertsEnabled())receipt(db,user,{
    previous:user.paidUntil,until,plan:intent.planName,days:intent.durationDays,amount:paidAmount,
    method:'Bakong KHQR',ref:intent.refCode,promo:intent.promoCode,
  },nowMs);
  if (user.role !== 'admin') {
    user.paid = true;
    user.planTier = intent.planId;
    user.plan = `${intent.planName} ($${intent.expectedAmount}/ខែ)`;
    user.paidUntil = until;
    user.paymentStatus = 'approved';
    applyReferralReward(db, user);
  }
  user.lastActiveAt = paidAtIso;
  pushActivity(db, user.email, user.name, 'Auto-Unlock (Bakong KHQR)', `${intent.planName} ($${paidAmount.toFixed(2)})`);
  saveDb(db);
  return {
    ok: true as const,
    user: toPublicUser(user, token),
    receipt: {
      userName: user.name,
      userEmail: user.email,
      planName: intent.planName,
      amount: paidAmount.toFixed(2),
      durationDays: intent.durationDays,
      paidAt: paidAtIso,
      paidUntil: until,
      refCode: intent.refCode,
    },
  };
}

export function getPaymentIntentStatus(token: string, refCode: string) {
  const auth = getAuthenticatedUser(token);
  if (!auth) return { ok: false as const, error: 'Not authenticated' };
  const { db, user } = auth;
  const intent = db.intents.find(
    (it) => it.refCode.toUpperCase() === refCode.trim().toUpperCase() && it.userId === user.id
  );
  if (!intent) return { ok: false as const, error: 'Intent not found' };
  return {
    ok: true as const,
    status: intent.status,
    intent,
    user: toPublicUser(user, token),
  };
}

/**
 * Parse an incoming ABA Bank Telegram notification message and auto-unlock the matching user.
 * Supports:
 * 1. Exact refCode match (e.g. "TF4821") + amount >= expectedAmount
 * 2. Smart exact-amount match ($3.00 / $4.00 / $5.00) against active waiting intent (< 15 min old)
 */
export function processTelegramAbaMessage(rawText: string) {
  const text = (rawText || '').trim();
  if (!text) return { matched: false as const, reason: 'Empty message' };

  // Extract USD amount from ABA notification formats:
  // e.g. "$3.00 paid by...", "3.00 USD", "USD 3.00", "+$4.00", "Amount: $5"
  const amtMatch =
    text.match(/\$\s*(\d+(?:\.\d{1,2})?)/i) ||
    text.match(/(\d+(?:\.\d{1,2})?)\s*USD/i) ||
    text.match(/USD\s*(\d+(?:\.\d{1,2})?)/i);

  const amount = amtMatch ? parseFloat(amtMatch[1]) : 0;
  if (!amount || Number.isNaN(amount) || amount <= 0) {
    return { matched: false as const, reason: 'No USD amount detected in message' };
  }

  // Ignore outgoing payments if message clearly indicates money sent OUT
  if (/you\s+(?:paid|sent|transferred)|money\s+out|debited/i.test(text)) {
    return { matched: false as const, reason: 'Outgoing transaction ignored' };
  }

  const db = ensureDb();
  const nowMs = Date.now();
  const activeIntents = db.intents.filter(
    (it) => it.status === 'waiting' && new Date(it.expiresAt).getTime() > nowMs
  );

  // 1. Try exact refCode match (e.g. TF4821)
  const refMatch = text.match(/\b(TF\d{4,6})\b/i);
  let targetIntent: StoredPaymentIntent | undefined;

  if (refMatch) {
    const code = refMatch[1].toUpperCase();
    const byCode = activeIntents.find((it) => it.refCode.toUpperCase() === code);
    if (byCode) {
      if (amount < byCode.expectedAmount) {
        const missing = (byCode.expectedAmount - amount).toFixed(2);
        pushActivity(
          db,
          byCode.userEmail,
          byCode.userName,
          'ទូទាត់មិនគ្រប់ចំនួន (មិនដោះសោ)',
          `បាញ់ $${amount.toFixed(2)} / ត្រូវការ $${byCode.expectedAmount.toFixed(2)} (ខ្វះ $${missing})`
        );
        saveDb(db);
        return {
          matched: false as const,
          underpaid: true as const,
          userName: byCode.userName,
          userEmail: byCode.userEmail,
          planName: byCode.planName,
          paidAmount: amount.toFixed(2),
          expectedAmount: byCode.expectedAmount.toFixed(2),
          missingAmount: missing,
          refCode: byCode.refCode,
          reason: `Underpaid: received $${amount.toFixed(2)}, required $${byCode.expectedAmount.toFixed(2)}`,
        };
      }
      targetIntent = byCode;
    }
  }

  // 2. Smart fallback: exact amount match ($3.00, $4.00, $5.00) against most recent active intent (< 15 min)
  if (!targetIntent) {
    const recentMatches = activeIntents.filter(
      (it) =>
        amount >= it.expectedAmount &&
        Math.abs(amount - it.expectedAmount) < 0.01 &&
        nowMs - new Date(it.createdAt).getTime() <= 15 * 60 * 1000
    );
    if (!refMatch && recentMatches.length === 1) {
      targetIntent = recentMatches[0];
    }
  }

  if (!targetIntent) {
    return {
      matched: false as const,
      reason: `Received $${amount.toFixed(2)} but no matching active checkout intent`,
    };
  }

  const user = db.users.find((u) => u.id === targetIntent!.userId);
  if (!user) {
    return { matched: false as const, reason: 'User not found for intent' };
  }

  // AUTO-UNLOCK USER IMMEDIATELY!
  const until = expiresAfter(user, targetIntent.planId, targetIntent.durationDays, nowMs);
  targetIntent.status = 'approved';
  targetIntent.approvedAt = new Date(nowMs).toISOString();
  targetIntent.matchedMessage = text.slice(0, 240);
  targetIntent.paidAmount = amount;
  if(alertsEnabled())receipt(db,user,{
    previous:user.paidUntil,until,plan:targetIntent.planName,days:targetIntent.durationDays,amount,
    method:'ABA Pay',ref:targetIntent.refCode,promo:targetIntent.promoCode,
  },nowMs);

  if (user.role !== 'admin') {
    user.paid = true;
    user.planTier = targetIntent.planId;
    user.plan = `${targetIntent.planName} ($${targetIntent.expectedAmount}/ខែ)`;
    user.paidUntil = until;
    user.paymentStatus = 'approved';
    applyReferralReward(db, user);
  }
  user.lastActiveAt = new Date(nowMs).toISOString();

  pushActivity(
    db,
    user.email,
    user.name,
    'Auto-Unlock ស្វ័យប្រវត្តិ (ABA)',
    `${targetIntent.planName} ($${amount.toFixed(2)}) • ${targetIntent.refCode}`
  );
  saveDb(db);

  return {
    matched: true as const,
    userName: user.name,
    userEmail: user.email,
    planName: targetIntent.planName,
    amount: amount.toFixed(2),
    durationDays: targetIntent.durationDays,
    paidAt: new Date(nowMs).toISOString(),
    paidUntil: until,
    refCode: targetIntent.refCode,
  };
}

await initPostgres();
