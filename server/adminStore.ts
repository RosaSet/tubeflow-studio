import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'setrosa35@gmail.com').trim().toLowerCase();
const DEFAULT_ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || 'admin123456').trim();
const TOKEN_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(`tubeflow-secret-${ADMIN_EMAIL}-v1`).digest('hex');

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'tubeflow-db.json');

export type PlanTierKey = 'free' | 'standard' | 'advance' | 'professional';

export interface StoredUser {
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
  connectedPagesCount: number;
  createdAt: string;
  lastActiveAt: string;
}

export interface StoredPaymentRequest {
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

interface TubeFlowDb {
  users: StoredUser[];
  payments: StoredPaymentRequest[];
  activities: StoredActivityLog[];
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

function ensureDb(): TubeFlowDb {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  let db: TubeFlowDb = { users: [], payments: [], activities: [] };
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<TubeFlowDb>;
      db = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        payments: Array.isArray(parsed.payments) ? parsed.payments : [],
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      };
    } catch {
      db = { users: [], payments: [], activities: [] };
    }
  }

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
  } else if (existingAdmin.role !== 'admin' || !existingAdmin.paid) {
    existingAdmin.role = 'admin';
    existingAdmin.paid = true;
    existingAdmin.plan = 'Admin • គ្មានដែនកំណត់';
    saveDb(db);
  }

  return db;
}

function saveDb(db: TubeFlowDb) {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function normalizeUserAccess(u: StoredUser): boolean {
  if (u.role === 'admin') {
    u.paid = true;
    return false;
  }
  if (u.paid && u.paidUntil) {
    const exp = new Date(u.paidUntil).getTime();
    if (!Number.isNaN(exp) && exp < Date.now()) {
      u.paid = false;
      u.plan = 'ផុតកំណត់ (សូមបន្តកញ្ចប់)';
      return true;
    }
  }
  return false;
}

function inferTierFromPlanName(planName?: string): PlanTierKey {
  const lower = (planName || '').toLowerCase();
  if (lower.includes('professional') || lower.includes('$5')) return 'professional';
  if (lower.includes('advance') || lower.includes('$4')) return 'advance';
  if (lower.includes('standard') || lower.includes('$3')) return 'standard';
  return 'standard';
}

export function toPublicUser(u: StoredUser, token?: string) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    initials: deriveInitials(u.name),
    plan: u.plan,
    planTier: u.role === 'admin' ? 'professional' : u.paid ? u.planTier || inferTierFromPlanName(u.plan) : 'free',
    role: u.role,
    paid: u.role === 'admin' ? true : u.paid,
    paidUntil: u.paidUntil,
    paymentStatus: u.paymentStatus,
    ...(token ? { token } : {}),
  };
}

export function toAdminUserRow(u: StoredUser) {
  return {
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

export function registerAccount(emailRaw: string, password: string, customName?: string) {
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
    createdAt: now,
    lastActiveAt: now,
  };

  db.users.unshift(newUser);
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
    durationDays: Math.max(1, Number(payload.durationDays) || 30),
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
  }
  if (typeof opts?.connectedPagesCount === 'number') {
    user.connectedPagesCount = opts.connectedPagesCount;
  }
  user.lastActiveAt = new Date().toISOString();
  pushActivity(db, user.email, user.name, action, detail);
  saveDb(db);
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

  return {
    ok: true as const,
    users: db.users.map(toAdminUserRow),
    payments: db.payments,
    activities: db.activities.slice(0, 50),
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
    const until = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    const tier = inferTierFromPlanName(opts.plan);
    target.paid = true;
    target.planTier = tier;
    target.plan = opts.plan || `Standard ($3/ខែ)`;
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

  payment.status = decision;
  const target = db.users.find((u) => u.id === payment.userId || u.email === payment.userEmail);
  if (target && target.role !== 'admin') {
    if (decision === 'approved') {
      const until = new Date(Date.now() + payment.durationDays * 24 * 60 * 60 * 1000).toISOString();
      target.paid = true;
      target.planTier = inferTierFromPlanName(payment.planName);
      target.plan = `${payment.planName} (${payment.amount})`;
      target.paidUntil = until;
      target.paymentStatus = 'approved';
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
