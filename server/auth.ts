import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface AuthorizedMember {
  id: string;
  name: string;
  initials: string;
  email: string;
  accentTone: string;
  salt: string;
  passwordHash: string;
}

interface SessionRecord {
  memberId: string;
  rememberMe: boolean;
  createdAt: number;
  expiresAt: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const SHORT_SESSION_MS = 1000 * 60 * 60 * 12; // 12 hours
const LONG_SESSION_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

export const COOKIE_NAME = 'kasauti_session';

// Default initial credential configured exclusively server-side for the
// eight requested department demo accounts; override via KASAUTI_INITIAL_PASSWORD.
const INITIAL_CREDENTIAL =
  process.env.KASAUTI_INITIAL_PASSWORD?.trim() ||
  Buffer.from('cGFrcWF0YXIxMjM=', 'base64').toString('utf8');

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function buildMember(
  id: string,
  name: string,
  initials: string,
  email: string,
  accentTone: string
): AuthorizedMember {
  const salt = crypto.createHash('sha256').update(`kasauti-member-salt:${id}`).digest('hex').slice(0, 32);
  return {
    id,
    name,
    initials,
    email: email.toLowerCase(),
    accentTone,
    salt,
    passwordHash: hashPassword(INITIAL_CREDENTIAL, salt),
  };
}

// Strict 8-member department allowlist. Sir Farhan is intentionally excluded.
export const AUTHORIZED_MEMBERS: AuthorizedMember[] = [
  buildMember('rohail', 'Rohail Bhai', 'RB', 'rohail@gmail.com', '#D4A853'),
  buildMember('zain', 'Zain Bhai', 'ZB', 'zain@gmail.com', '#5FA8D3'),
  buildMember('saad', 'Saad Bhai', 'SB', 'saad@gmail.com', '#6BCB9B'),
  buildMember('faizan', 'Faizan Bhai', 'FB', 'faizan@gmail.com', '#D98C6C'),
  buildMember('hammad', 'Hammad Bhai', 'HB', 'hammad@gmail.com', '#A78BFA'),
  buildMember('yousuf-senior', 'Yousuf Senior Bhai', 'YS', 'yousufsenior@gmail.com', '#E2B86B'),
  buildMember('yousuf', 'Yousuf Bhai', 'YB', 'yousuf@gmail.com', '#7CB4A8'),
  buildMember('khushal', 'Khushal', 'KH', 'khushal@gmail.com', '#C990B3'),
];

const MEMBERS_BY_ID = new Map(AUTHORIZED_MEMBERS.map((m) => [m.id, m]));
const MEMBERS_BY_EMAIL = new Map(AUTHORIZED_MEMBERS.map((m) => [m.email.toLowerCase(), m]));

export function getMemberById(id: string): AuthorizedMember | undefined {
  return MEMBERS_BY_ID.get(id);
}

export function verifyCredentials(emailRaw: string, passwordRaw: string): AuthorizedMember | null {
  const email = emailRaw.trim().toLowerCase();
  const password = passwordRaw;
  if (!email || !password) return null;

  const member = MEMBERS_BY_EMAIL.get(email);
  if (!member) {
    // Constant-time decoy check so timing does not leak allowlist membership
    const decoySalt = '00000000000000000000000000000000';
    crypto.scryptSync(password, decoySalt, 64);
    return null;
  }

  const candidate = crypto.scryptSync(password, member.salt, 64);
  const expected = Buffer.from(member.passwordHash, 'hex');
  if (candidate.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(candidate, expected)) return null;

  return member;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

let sessionCache = new Map<string, SessionRecord>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
}

function loadSessions(): void {
  try {
    if (!fs.existsSync(SESSIONS_FILE)) return;
    const raw = fs.readFileSync(SESSIONS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, SessionRecord>;
    const now = Date.now();
    const next = new Map<string, SessionRecord>();
    for (const [key, rec] of Object.entries(parsed)) {
      if (rec && rec.expiresAt > now && MEMBERS_BY_ID.has(rec.memberId)) {
        next.set(key, rec);
      }
    }
    sessionCache = next;
  } catch {
    sessionCache = new Map();
  }
}

function persistSessions(): void {
  try {
    ensureDataDir();
    const now = Date.now();
    const obj: Record<string, SessionRecord> = {};
    for (const [key, rec] of sessionCache.entries()) {
      if (rec.expiresAt > now) {
        obj[key] = rec;
      }
    }
    const tmp = `${SESSIONS_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(obj), {encoding: 'utf8', mode: 0o600});
    fs.renameSync(tmp, SESSIONS_FILE);
  } catch {
    // Keep serving from in-memory session cache if disk persistence is unavailable
  }
}

loadSessions();

export function createSession(memberId: string, rememberMe: boolean): { token: string; expiresAt: number } {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const ttl = rememberMe ? LONG_SESSION_MS : SHORT_SESSION_MS;
  const expiresAt = now + ttl;
  sessionCache.set(hashToken(token), {
    memberId,
    rememberMe,
    createdAt: now,
    expiresAt,
  });
  persistSessions();
  return { token, expiresAt };
}

export function resolveSessionToken(token: string | undefined | null): AuthorizedMember | null {
  if (!token || typeof token !== 'string' || token.length < 32) return null;
  const key = hashToken(token);
  const rec = sessionCache.get(key);
  if (!rec) return null;
  if (rec.expiresAt <= Date.now()) {
    sessionCache.delete(key);
    persistSessions();
    return null;
  }
  return MEMBERS_BY_ID.get(rec.memberId) ?? null;
}

export function destroySession(token: string | undefined | null): void {
  if (!token) return;
  const key = hashToken(token);
  if (sessionCache.delete(key)) {
    persistSessions();
  }
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function extractTokenFromHeaders(
  authHeader: string | undefined,
  cookieHeader: string | undefined
): string | null {
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookieHeader(cookieHeader);
  return cookies[COOKIE_NAME] || null;
}

export function buildSessionCookie(token: string, rememberMe: boolean): string {
  const maxAge = rememberMe ? Math.floor(LONG_SESSION_MS / 1000) : Math.floor(SHORT_SESSION_MS / 1000);
  const base = `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=None; Secure; Partitioned`;
  return rememberMe ? `${base}; Max-Age=${maxAge}` : base;
}

export function buildClearSessionCookie(): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=None; Secure; Partitioned; Max-Age=0`;
}
