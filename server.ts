import express from 'express';
import compression from 'compression';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

const PUBLIC_DIR = path.join(process.cwd(), 'public');
const DIST_DIR = path.join(process.cwd(), 'dist');
const PUBLIC_UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');
const DIST_UPLOADS_DIR = path.join(DIST_DIR, 'uploads');
const PUBLIC_STORE_CONFIG_PATH = path.join(PUBLIC_DIR, 'store-config.json');
const DIST_STORE_CONFIG_PATH = path.join(DIST_DIR, 'store-config.json');

// Private server-only directory (NEVER served statically via public/ or dist/)
const ADMIN_DATA_DIR = path.join(process.cwd(), '.admin-data');
const ADMIN_AUTH_PATH = path.join(ADMIN_DATA_DIR, 'admin-auth.json');
const ORDERS_DATA_PATH = path.join(ADMIN_DATA_DIR, 'orders.json');
const AI_DRAFTS_PATH = path.join(ADMIN_DATA_DIR, 'ai-agent-drafts.json');
const AI_LOGS_PATH = path.join(ADMIN_DATA_DIR, 'ai-agent-logs.json');
const AI_SETTINGS_PATH = path.join(ADMIN_DATA_DIR, 'ai-agent-settings.json');
const EXPORT_ZIP_PATH = path.join(process.cwd(), 'sh-miracle-naturals-updated.zip');

try {
  fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });
} catch {
  // ignore if read-only in runtime container
}

try {
  fs.mkdirSync(ADMIN_DATA_DIR, { recursive: true });
} catch {
  // ignore if read-only in runtime container
}

// Read public Firebase Web API key from firebase-applet-config.json for verifying customer Firebase ID tokens
let FIREBASE_WEB_API_KEY = '';
try {
  const fbCfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(fbCfgPath)) {
    const fbCfg = JSON.parse(fs.readFileSync(fbCfgPath, 'utf8'));
    FIREBASE_WEB_API_KEY = String(fbCfg.apiKey || '').trim();
  }
} catch {
  FIREBASE_WEB_API_KEY = '';
}

const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'alijang6629@gmail.com').trim().toLowerCase();

type AdminRole = 'owner' | 'manager' | 'viewer';

interface MasterAdminRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  claimedAt: number;
}

interface TeamMemberRecord {
  id: string;
  name: string;
  email: string;
  role: 'manager' | 'viewer';
  passwordHash: string;
  createdAt: number;
  createdBy: string;
}

interface AdminAuthStore {
  masterAdmin: MasterAdminRecord | null;
  teamMembers: TeamMemberRecord[];
}

interface AdminSessionUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}

let inMemoryAuthFallback: AdminAuthStore = { masterAdmin: null, teamMembers: [] };
let inMemoryOrdersFallback: any[] = [];

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  try {
    const parts = String(storedHash || '').split(':');
    if (parts.length !== 2) return false;
    const [salt, hexHash] = parts;
    const expected = Buffer.from(hexHash, 'hex');
    const actual = crypto.scryptSync(password, salt, 64);
    if (expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function verifyConstantTimeString(a: string, b: string): boolean {
  const bufA = crypto.createHash('sha256').update(a).digest();
  const bufB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function readAdminAuthStore(): AdminAuthStore {
  try {
    if (fs.existsSync(ADMIN_AUTH_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(ADMIN_AUTH_PATH, 'utf8'));
      const store: AdminAuthStore = {
        masterAdmin: parsed?.masterAdmin || null,
        teamMembers: Array.isArray(parsed?.teamMembers) ? parsed.teamMembers : [],
      };
      inMemoryAuthFallback = store;
      return store;
    }
  } catch {
    // use fallback
  }
  return inMemoryAuthFallback;
}

function writeAdminAuthStore(store: AdminAuthStore): void {
  inMemoryAuthFallback = store;
  try {
    fs.mkdirSync(ADMIN_DATA_DIR, { recursive: true });
    fs.writeFileSync(ADMIN_AUTH_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // fallback in memory if disk is read-only
  }
}

function readOrdersStore(): any[] {
  try {
    if (fs.existsSync(ORDERS_DATA_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(ORDERS_DATA_PATH, 'utf8'));
      if (Array.isArray(parsed)) {
        inMemoryOrdersFallback = parsed;
        return parsed;
      }
    }
  } catch {
    // use fallback
  }
  return inMemoryOrdersFallback;
}

function writeOrdersStore(orders: any[]): void {
  inMemoryOrdersFallback = orders;
  try {
    fs.mkdirSync(ADMIN_DATA_DIR, { recursive: true });
    fs.writeFileSync(ORDERS_DATA_PATH, JSON.stringify(orders, null, 2), 'utf8');
  } catch {
    // fallback in memory
  }
}

function issueAdminToken(user: AdminSessionUser): string {
  const payload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const payloadStr = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadStr).digest('base64url');
  return `${payloadStr}.${sig}`;
}

function verifyAdminToken(token: string): AdminSessionUser | null {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 2) return null;
    const [payloadStr, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadStr).digest('base64url');
    const sigBuf = Buffer.from(sig, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(payloadStr, 'base64url').toString('utf8'));
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    if (!['owner', 'manager', 'viewer'].includes(payload.role)) {
      return null;
    }
    // Verify member still exists and role matches current store
    const store = readAdminAuthStore();
    if (payload.role === 'owner') {
      const envPass = (process.env.ADMIN_PASSCODE || '').trim();
      const expectedEmail = envPass
        ? DEFAULT_ADMIN_EMAIL
        : (store.masterAdmin?.email || DEFAULT_ADMIN_EMAIL);
      if (!expectedEmail || payload.email !== expectedEmail) return null;
      return { id: String(payload.sub), email: payload.email, name: payload.name || 'Store Owner', role: 'owner' };
    }
    const member = store.teamMembers.find((m) => m.id === payload.sub && m.email === payload.email);
    if (!member) return null;
    return { id: member.id, email: member.email, name: member.name, role: member.role };
  } catch {
    return null;
  }
}

function extractBearerToken(req: express.Request): string {
  const header = String(req.headers.authorization || '');
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

function requireAdminRole(allowedRoles: AdminRole[]) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const token = extractBearerToken(req);
    const sessionUser = verifyAdminToken(token);
    if (!sessionUser) {
      return res.status(401).json({ error: 'Authentication required. Please log in with Email and Password.' });
    }
    if (!allowedRoles.includes(sessionUser.role)) {
      return res.status(403).json({ error: 'Insufficient permissions for this action.' });
    }
    (req as any).adminUser = sessionUser;
    next();
  };
}

function requireAdminAccess(allowedRoles: AdminRole[]) {
  return async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const token = extractBearerToken(req);
    const sessionUser = verifyAdminToken(token);
    if (sessionUser) {
      if (!allowedRoles.includes(sessionUser.role)) {
        return res.status(403).json({ error: 'Insufficient permissions for this action.' });
      }
      (req as any).adminUser = sessionUser;
      return next();
    }

    const fbTokenHeader = String(req.headers['x-firebase-id-token'] || '').trim();
    const candidateFbToken = fbTokenHeader || (token && token !== 'firebase-static' ? token : '');
    if (candidateFbToken && candidateFbToken.length > 20) {
      const verified = await verifyCustomerFirebaseToken(candidateFbToken).catch(() => null);
      if (verified && verified.emailVerified && verified.email) {
        if (verified.signInProvider !== 'password') {
          return res.status(403).json({
            error: 'Google login is disabled for Admin Panel. Email & Password authentication is required.',
          });
        }
        const store = readAdminAuthStore();
        const ownerEmail = (process.env.ADMIN_PASSCODE || '').trim()
          ? DEFAULT_ADMIN_EMAIL
          : (store.masterAdmin?.email || DEFAULT_ADMIN_EMAIL);

        let derivedUser: AdminSessionUser | null = null;
        if (verified.email === ownerEmail || verified.email === DEFAULT_ADMIN_EMAIL) {
          derivedUser = {
            id: `owner-fb-${verified.uid.slice(0, 24)}`,
            email: verified.email,
            name: verified.displayName || 'Store Owner',
            role: 'owner',
          };
        } else {
          const member = store.teamMembers.find((m) => m.email === verified.email);
          if (member) {
            derivedUser = {
              id: member.id,
              email: member.email,
              name: member.name,
              role: member.role,
            };
          }
        }

        if (derivedUser) {
          if (!allowedRoles.includes(derivedUser.role)) {
            return res.status(403).json({ error: 'Insufficient permissions for this action.' });
          }
          (req as any).adminUser = derivedUser;
          return next();
        }
      }
    }

    return res.status(401).json({ error: 'Authentication required. Please log in with Email and Password.' });
  };
}

interface AiAgentSettingsState {
  masterPermissionEnabled: boolean;
  emergencyStopActive: boolean;
  updatedAt: number;
  updatedBy: string;
}

let inMemoryAiDrafts: any[] = [];
let inMemoryAiLogs: any[] = [];
let inMemoryAiSettings: AiAgentSettingsState = {
  masterPermissionEnabled: true,
  emergencyStopActive: false,
  updatedAt: Date.now(),
  updatedBy: DEFAULT_ADMIN_EMAIL,
};

function readAiSettingsStore(): AiAgentSettingsState {
  try {
    if (fs.existsSync(AI_SETTINGS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(AI_SETTINGS_PATH, 'utf8'));
      const state: AiAgentSettingsState = {
        masterPermissionEnabled: parsed?.masterPermissionEnabled !== false,
        emergencyStopActive: Boolean(parsed?.emergencyStopActive),
        updatedAt: Number(parsed?.updatedAt || Date.now()),
        updatedBy: String(parsed?.updatedBy || DEFAULT_ADMIN_EMAIL),
      };
      inMemoryAiSettings = state;
      return state;
    }
  } catch {
    // use memory fallback
  }
  return inMemoryAiSettings;
}

function writeAiSettingsStore(next: AiAgentSettingsState): void {
  inMemoryAiSettings = next;
  try {
    fs.mkdirSync(ADMIN_DATA_DIR, { recursive: true });
    fs.writeFileSync(AI_SETTINGS_PATH, JSON.stringify(next, null, 2), 'utf8');
  } catch {
    // ignore read-only fs
  }
}

function readAiDraftsStore(): any[] {
  try {
    if (fs.existsSync(AI_DRAFTS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(AI_DRAFTS_PATH, 'utf8'));
      if (Array.isArray(parsed)) {
        inMemoryAiDrafts = parsed;
        return parsed;
      }
    }
  } catch {
    // use memory fallback
  }
  return inMemoryAiDrafts;
}

function writeAiDraftsStore(drafts: any[]): void {
  inMemoryAiDrafts = drafts;
  try {
    fs.mkdirSync(ADMIN_DATA_DIR, { recursive: true });
    fs.writeFileSync(AI_DRAFTS_PATH, JSON.stringify(drafts, null, 2), 'utf8');
  } catch {
    // ignore read-only fs
  }
}

function readAiLogsStore(): any[] {
  try {
    if (fs.existsSync(AI_LOGS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(AI_LOGS_PATH, 'utf8'));
      if (Array.isArray(parsed)) {
        inMemoryAiLogs = parsed;
        return parsed;
      }
    }
  } catch {
    // use memory fallback
  }
  return inMemoryAiLogs;
}

function appendAiLogEntry(entry: {
  id?: string;
  actionRequested: string;
  targetName: string;
  approvalStatus: 'approved' | 'rejected' | 'cancelled' | 'blocked' | 'system';
  completionStatus: 'completed' | 'failed' | 'interrupted' | 'blocked' | 'pending';
  details?: string;
  actorEmail?: string;
  timestamp?: number;
}): any {
  const cleanEntry = {
    id: String(entry.id || `ailog-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`).slice(0, 80),
    actionRequested: String(entry.actionRequested || 'Unknown Action').slice(0, 120),
    targetName: String(entry.targetName || 'Workspace').slice(0, 160),
    approvalStatus: entry.approvalStatus,
    completionStatus: entry.completionStatus,
    details: String(entry.details || '').slice(0, 500),
    actorEmail: String(entry.actorEmail || DEFAULT_ADMIN_EMAIL).slice(0, 120),
    timestamp: Number(entry.timestamp || Date.now()),
  };
  const current = readAiLogsStore();
  const next = [cleanEntry, ...current.filter((l) => l.id !== cleanEntry.id)].slice(0, 1000);
  inMemoryAiLogs = next;
  try {
    fs.mkdirSync(ADMIN_DATA_DIR, { recursive: true });
    fs.writeFileSync(AI_LOGS_PATH, JSON.stringify(next, null, 2), 'utf8');
  } catch {
    // ignore read-only fs
  }
  return cleanEntry;
}

async function verifyCustomerFirebaseToken(
  idToken: string
): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  signInProvider: string;
} | null> {
  if (!idToken || !FIREBASE_WEB_API_KEY) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data: any = await res.json();
    const user = Array.isArray(data?.users) ? data.users[0] : null;
    if (!user || !user.localId) return null;

    let signInProvider = '';
    try {
      const jwtParts = idToken.split('.');
      if (jwtParts.length === 3) {
        const claims = JSON.parse(Buffer.from(jwtParts[1], 'base64url').toString('utf8'));
        signInProvider = String(claims?.firebase?.sign_in_provider || '');
      }
    } catch {
      signInProvider = '';
    }

    return {
      uid: String(user.localId),
      email: String(user.email || '').trim().toLowerCase(),
      emailVerified: Boolean(user.emailVerified),
      displayName: String(user.displayName || '').trim(),
      signInProvider,
    };
  } catch {
    return null;
  }
}

function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120;
}

app.use(compression({ level: 6, threshold: 512 }));
app.use(express.json({ limit: '15mb' }));

// CORS support for custom live domain (https://sh-naturals.netlify.app) & Netlify previews
app.use((req, res, next) => {
  const origin = String(req.headers.origin || '').trim();
  const isAllowedOrigin =
    origin === 'https://sh-naturals.netlify.app' ||
    /^https:\/\/[a-z0-9-]+\.netlify\.app$/i.test(origin) ||
    /^https:\/\/[a-z0-9.-]+\.run\.app$/i.test(origin) ||
    /^http:\/\/localhost(?::\d+)?$/i.test(origin) ||
    /^http:\/\/127\.0\.0\.1(?::\d+)?$/i.test(origin);

  if (isAllowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Firebase-Id-Token, X-Owner-Approved'
    );
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});

// Iframe-compatible security headers (preserve iframe embedding & Firebase OAuth popups)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});

// Serve uploaded product & site images statically with immutable 1-year caching before Vite middleware
app.use('/uploads', express.static(PUBLIC_UPLOADS_DIR, { maxAge: '365d', immutable: true }));
app.use('/uploads', express.static(DIST_UPLOADS_DIR, { maxAge: '365d', immutable: true }));

function resolveGeminiApiKey(): string {
  const raw =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.API_KEY ||
    '';
  return raw.replace(/^["']|["']$/g, '').trim();
}

// API Health
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    runtime: 'express',
    geminiConfigured: Boolean(resolveGeminiApiKey()),
    timestamp: new Date().toISOString(),
  });
});

// =========================================================================
// ADMIN AUTHENTICATION (Email + Password ONLY, No Google Login) & TEAM RBAC
// =========================================================================

app.get('/api/admin/auth/status', (_req, res) => {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  res.json({
    claimed: true,
    envConfigured: Boolean(envPass),
  });
});

// Public admin account creation is disabled — only sign-in with authorized credentials is allowed
app.post('/api/admin/auth/claim', (_req, res) => {
  return res.status(403).json({
    error: 'Admin account creation is disabled. Please sign in with your authorized Admin Email & Password.',
  });
});

app.post('/api/admin/auth/login', (req, res) => {
  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmailFormat(rawEmail) || !rawPassword) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const store = readAdminAuthStore();
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();

  // 1. Check Master Admin (env overrides claimed hash)
  if (envPass) {
    if (rawEmail === DEFAULT_ADMIN_EMAIL && verifyConstantTimeString(rawPassword, envPass)) {
      const sessionUser: AdminSessionUser = {
        id: 'owner-env',
        email: DEFAULT_ADMIN_EMAIL,
        name: 'Store Owner',
        role: 'owner',
      };
      return res.json({ token: issueAdminToken(sessionUser), user: sessionUser });
    }
  } else if (store.masterAdmin) {
    if (
      rawEmail === store.masterAdmin.email &&
      verifyPasswordHash(rawPassword, store.masterAdmin.passwordHash)
    ) {
      const sessionUser: AdminSessionUser = {
        id: store.masterAdmin.id,
        email: store.masterAdmin.email,
        name: store.masterAdmin.name,
        role: 'owner',
      };
      return res.json({ token: issueAdminToken(sessionUser), user: sessionUser });
    }
  }

  // 2. Check Invited Team Members (Manager or Viewer)
  const member = store.teamMembers.find((m) => m.email === rawEmail);
  if (member && verifyPasswordHash(rawPassword, member.passwordHash)) {
    const sessionUser: AdminSessionUser = {
      id: member.id,
      email: member.email,
      name: member.name,
      role: member.role,
    };
    return res.json({ token: issueAdminToken(sessionUser), user: sessionUser });
  }

  return res.status(401).json({ error: 'Invalid email or password.' });
});

// Exchange a verified Firebase ID token (Email & Password only) for an Express Admin JWT
app.post('/api/admin/auth/firebase-exchange', async (req, res) => {
  const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
  if (!idToken || idToken.length < 20) {
    return res.status(401).json({ error: 'Valid Firebase authentication token is required.' });
  }

  const verified = await verifyCustomerFirebaseToken(idToken);
  if (!verified || !verified.emailVerified || !verified.email) {
    return res.status(401).json({ error: 'Email verification is required before Admin access.' });
  }

  if (verified.signInProvider !== 'password') {
    return res.status(403).json({
      error: 'Google login is disabled for Admin Panel. Please sign in with Email & Password.',
    });
  }

  const store = readAdminAuthStore();
  const ownerEmail = (process.env.ADMIN_PASSCODE || '').trim()
    ? DEFAULT_ADMIN_EMAIL
    : (store.masterAdmin?.email || DEFAULT_ADMIN_EMAIL);

  if (verified.email === ownerEmail || verified.email === DEFAULT_ADMIN_EMAIL) {
    const sessionUser: AdminSessionUser = {
      id: `owner-fb-${verified.uid.slice(0, 24)}`,
      email: verified.email,
      name: verified.displayName || store.masterAdmin?.name || 'Store Owner',
      role: 'owner',
    };
    return res.json({ token: issueAdminToken(sessionUser), user: sessionUser });
  }

  const member = store.teamMembers.find((m) => m.email === verified.email);
  if (member && verified.signInProvider === 'password') {
    const sessionUser: AdminSessionUser = {
      id: member.id,
      email: member.email,
      name: member.name,
      role: member.role,
    };
    return res.json({ token: issueAdminToken(sessionUser), user: sessionUser });
  }

  return res.status(403).json({
    error: `Access denied: only authorized owner (${DEFAULT_ADMIN_EMAIL}) or invited team accounts may sign in.`,
  });
});

app.get('/api/admin/auth/me', requireAdminRole(['owner', 'manager', 'viewer']), (req, res) => {
  res.json({ user: (req as any).adminUser });
});

// Owner can update their own email/password cleanly inside Admin Panel
app.post('/api/admin/auth/update-owner', requireAdminRole(['owner']), (req, res) => {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPass) {
    return res.status(400).json({
      error: 'Admin credentials are currently locked to environment secrets (Settings > Secrets).',
    });
  }

  const store = readAdminAuthStore();
  if (!store.masterAdmin) {
    return res.status(400).json({ error: 'Master Admin account is not claimed yet.' });
  }

  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newEmail = typeof req.body?.newEmail === 'string' ? req.body.newEmail.trim().toLowerCase() : store.masterAdmin.email;
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!verifyPasswordHash(currentPassword, store.masterAdmin.passwordHash)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }
  if (!isValidEmailFormat(newEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (newPassword && (newPassword.length < 6 || newPassword.length > 128)) {
    return res.status(400).json({ error: 'New password must be 6 to 128 characters.' });
  }
  if (store.teamMembers.some((m) => m.email === newEmail)) {
    return res.status(409).json({ error: 'This email is already assigned to a team member.' });
  }

  const updatedMaster: MasterAdminRecord = {
    ...store.masterAdmin,
    email: newEmail,
    passwordHash: newPassword ? hashPassword(newPassword) : store.masterAdmin.passwordHash,
  };
  writeAdminAuthStore({ ...store, masterAdmin: updatedMaster });

  const sessionUser: AdminSessionUser = {
    id: updatedMaster.id,
    email: updatedMaster.email,
    name: updatedMaster.name,
    role: 'owner',
  };
  return res.json({ ok: true, token: issueAdminToken(sessionUser), user: sessionUser });
});

// Team Invites & Role Management (Owner Only)
app.get('/api/admin/team', requireAdminRole(['owner']), (req, res) => {
  const store = readAdminAuthStore();
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  const ownerEmail = envPass ? DEFAULT_ADMIN_EMAIL : (store.masterAdmin?.email || DEFAULT_ADMIN_EMAIL);

  res.json({
    owner: {
      email: ownerEmail,
      name: store.masterAdmin?.name || 'Store Owner',
      role: 'owner',
      envLocked: Boolean(envPass),
    },
    members: store.teamMembers.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      role: m.role,
      createdAt: m.createdAt,
      createdBy: m.createdBy,
    })),
  });
});

app.post('/api/admin/team', requireAdminRole(['owner']), (req, res) => {
  const adminUser: AdminSessionUser = (req as any).adminUser;
  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
  const rawName = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
  const role = req.body?.role === 'manager' || req.body?.role === 'viewer' ? req.body.role : null;

  if (!isValidEmailFormat(rawEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (rawPassword.length < 6 || rawPassword.length > 128) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  if (!role) {
    return res.status(400).json({ error: 'Role must be either "manager" or "viewer".' });
  }

  const store = readAdminAuthStore();
  const ownerEmail = (process.env.ADMIN_PASSCODE || '').trim()
    ? DEFAULT_ADMIN_EMAIL
    : store.masterAdmin?.email;

  if (rawEmail === ownerEmail || store.teamMembers.some((m) => m.email === rawEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const newMember: TeamMemberRecord = {
    id: `tm-${crypto.randomUUID()}`,
    name: rawName || rawEmail.split('@')[0],
    email: rawEmail,
    role,
    passwordHash: hashPassword(rawPassword),
    createdAt: Date.now(),
    createdBy: adminUser.email,
  };

  writeAdminAuthStore({
    ...store,
    teamMembers: [newMember, ...store.teamMembers],
  });

  return res.status(201).json({
    member: {
      id: newMember.id,
      name: newMember.name,
      email: newMember.email,
      role: newMember.role,
      createdAt: newMember.createdAt,
      createdBy: newMember.createdBy,
    },
  });
});

app.patch('/api/admin/team/:id', requireAdminRole(['owner']), (req, res) => {
  const memberId = String(req.params.id || '');
  const store = readAdminAuthStore();
  const idx = store.teamMembers.findIndex((m) => m.id === memberId);
  if (idx === -1) {
    return res.status(404).json({ error: 'Team member not found.' });
  }

  const current = store.teamMembers[idx];
  const nextRole =
    req.body?.role === 'manager' || req.body?.role === 'viewer' ? req.body.role : current.role;
  const nextName =
    typeof req.body?.name === 'string' && req.body.name.trim()
      ? req.body.name.trim().slice(0, 80)
      : current.name;
  const nextPassword = typeof req.body?.password === 'string' ? req.body.password : '';

  if (nextPassword && (nextPassword.length < 6 || nextPassword.length > 128)) {
    return res.status(400).json({ error: 'New password must be 6 to 128 characters.' });
  }

  const updated: TeamMemberRecord = {
    ...current,
    name: nextName,
    role: nextRole,
    passwordHash: nextPassword ? hashPassword(nextPassword) : current.passwordHash,
  };

  const nextList = [...store.teamMembers];
  nextList[idx] = updated;
  writeAdminAuthStore({ ...store, teamMembers: nextList });

  return res.json({
    member: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      createdAt: updated.createdAt,
      createdBy: updated.createdBy,
    },
  });
});

app.delete('/api/admin/team/:id', requireAdminRole(['owner']), (req, res) => {
  const memberId = String(req.params.id || '');
  const store = readAdminAuthStore();
  const nextList = store.teamMembers.filter((m) => m.id !== memberId);
  if (nextList.length === store.teamMembers.length) {
    return res.status(404).json({ error: 'Team member not found.' });
  }
  writeAdminAuthStore({ ...store, teamMembers: nextList });
  return res.json({ ok: true });
});

// =========================================================================
// CUSTOMER ORDER SUBMISSION (BOTH GUEST & SIGNED-IN) & ADMIN/TEAM ORDERS API
// =========================================================================

app.post('/api/orders', async (req, res) => {
  const token = extractBearerToken(req);
  const verifiedCustomer = token ? await verifyCustomerFirebaseToken(token).catch(() => null) : null;
  const isVerifiedGoogleCustomer = Boolean(verifiedCustomer && verifiedCustomer.emailVerified);

  const body = req.body || {};
  const orderId = String(body.id || `ord-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const orderNumber = String(body.orderNumber || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  const customerName = String(body.customerName || '').trim().slice(0, 100);
  const customerPhone = String(body.customerPhone || '').trim().slice(0, 30);
  const customerCity = String(body.customerCity || '').trim().slice(0, 80);
  const customerAddress = String(body.customerAddress || '').trim().slice(0, 300);
  const specialInstructions = String(body.specialInstructions || '').trim().slice(0, 300);
  const paymentMethod = body.paymentMethod === 'WhatsApp' ? 'WhatsApp' : 'COD';
  const rawTotal = Math.max(0, Number(body.totalAmountPkr) || 0);
  const dateKey = String(body.dateKey || '').slice(0, 10);
  const items = Array.isArray(body.items) ? body.items.slice(0, 50) : [];

  if (!orderNumber || !customerName || customerPhone.length < 7 || customerAddress.length < 3 || items.length === 0) {
    return res.status(400).json({ error: 'Incomplete order fields.' });
  }

  const cleanItems = items.map((it: any) => ({
    productId: String(it?.productId || '').slice(0, 64),
    nameEnglish: String(it?.nameEnglish || '').slice(0, 120),
    nameUrdu: String(it?.nameUrdu || '').slice(0, 120),
    pricePkr: Math.max(0, Number(it?.pricePkr) || 0),
    quantity: Math.min(999, Math.max(1, Math.round(Number(it?.quantity) || 1))),
    imageUrl:
      typeof it?.imageUrl === 'string' && !it.imageUrl.startsWith('data:') && !it.imageUrl.startsWith('blob:')
        ? it.imageUrl.slice(0, 500)
        : '',
  }));
  const computedTotal = cleanItems.reduce(
    (sum: number, it: { pricePkr: number; quantity: number }) => sum + it.pricePkr * it.quantity,
    0
  );
  const totalAmountPkr = rawTotal > 0 ? rawTotal : computedTotal;

  const rawGuestEmail = typeof body.customerEmail === 'string' ? body.customerEmail.trim().slice(0, 120) : '';
  const sanitizedGuestEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawGuestEmail) ? rawGuestEmail : '';

  const newOrder = {
    id: orderId,
    orderNumber,
    customerUid: isVerifiedGoogleCustomer ? verifiedCustomer!.uid : 'guest',
    customerEmail: isVerifiedGoogleCustomer ? verifiedCustomer!.email : sanitizedGuestEmail,
    customerName,
    customerPhone,
    customerCity: customerCity || undefined,
    customerAddress,
    specialInstructions: specialInstructions || undefined,
    paymentMethod,
    status: 'pending',
    totalAmountPkr,
    dateKey: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateKey)
      ? dateKey
      : new Date().toISOString().slice(0, 10),
    items: cleanItems,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };

  const orders = readOrdersStore();
  const deduped = orders.filter((o) => o.id !== newOrder.id && o.orderNumber !== newOrder.orderNumber);
  writeOrdersStore([newOrder, ...deduped]);
  return res.status(201).json({ ok: true, order: newOrder });
});

app.get('/api/admin/orders', requireAdminRole(['owner', 'manager', 'viewer']), (req, res) => {
  const orders = readOrdersStore();
  res.json({ orders });
});

app.patch('/api/admin/orders/:id', requireAdminRole(['owner', 'manager']), (req, res) => {
  const orderId = String(req.params.id || '');
  const nextStatus = req.body?.status;
  if (!['pending', 'confirmed', 'dispatched', 'delivered', 'cancelled'].includes(nextStatus)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }
  const orders = readOrdersStore();
  const idx = orders.findIndex((o) => o.id === orderId || o.orderNumber === orderId);
  if (idx === -1) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  orders[idx] = { ...orders[idx], status: nextStatus, updatedAtMs: Date.now() };
  writeOrdersStore(orders);
  return res.json({ ok: true, order: orders[idx] });
});

app.delete('/api/admin/orders/:id', requireAdminRole(['owner', 'manager']), (req, res) => {
  const orderId = String(req.params.id || '');
  const orders = readOrdersStore();
  const nextOrders = orders.filter((o) => o.id !== orderId && o.orderNumber !== orderId);
  if (nextOrders.length === orders.length) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  writeOrdersStore(nextOrders);
  return res.json({ ok: true });
});

// Upload & Permanently Persist Product / Logo / Banner Image (Owner / Manager only)
app.post('/api/upload-image', requireAdminRole(['owner', 'manager']), (req, res) => {
  try {
    const { dataUrl, key } = req.body || {};
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Invalid image dataUrl' });
    }

    const match = dataUrl.match(/^data:image\/([a-zA-Z0-9.+-]+);(?:charset=[^;]+;)?(base64,)?([\s\S]+)$/);
    if (!match) {
      return res.status(400).json({ error: 'Unsupported image format' });
    }

    const rawSubtype = match[1].toLowerCase();
    const isBase64 = Boolean(match[2]);
    const payload = match[3];
    const ext =
      rawSubtype === 'svg+xml'
        ? 'svg'
        : rawSubtype === 'png'
        ? 'png'
        : rawSubtype === 'webp'
        ? 'webp'
        : 'jpg';

    const buffer = isBase64
      ? Buffer.from(payload, 'base64')
      : Buffer.from(decodeURIComponent(payload), 'utf8');

    const safeKey = String(key || 'img').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
    const hash = crypto.createHash('md5').update(buffer).digest('hex').slice(0, 10);
    const filename = `${safeKey}-${hash}.${ext}`;

    try {
      fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });
      fs.writeFileSync(path.join(PUBLIC_UPLOADS_DIR, filename), buffer);
      if (fs.existsSync(DIST_DIR)) {
        fs.mkdirSync(DIST_UPLOADS_DIR, { recursive: true });
        fs.writeFileSync(path.join(DIST_UPLOADS_DIR, filename), buffer);
      }
      return res.json({ ok: true, url: `/uploads/${filename}` });
    } catch (writeErr: any) {
      console.warn('Could not write image to disk:', writeErr?.message);
      return res.status(200).json({ ok: false, url: dataUrl });
    }
  } catch (err: any) {
    console.warn('Upload image warning:', err?.message);
    return res.status(500).json({ error: 'Failed to process image upload' });
  }
});

// Get Persisted Store Config & Product Images
app.get('/api/store-state', (req, res) => {
  try {
    const targetPath = fs.existsSync(PUBLIC_STORE_CONFIG_PATH)
      ? PUBLIC_STORE_CONFIG_PATH
      : fs.existsSync(DIST_STORE_CONFIG_PATH)
      ? DIST_STORE_CONFIG_PATH
      : null;

    if (!targetPath) {
      return res.json({ exists: false });
    }
    const raw = fs.readFileSync(targetPath, 'utf8');
    const state = JSON.parse(raw);
    const hasMeaningfulState =
      state &&
      typeof state === 'object' &&
      (Array.isArray(state.soapsList) ||
        Array.isArray(state.miracleList) ||
        Boolean(state.siteConfig) ||
        Number(state.updatedAt || 0) > 0);
    if (!hasMeaningfulState) {
      return res.json({ exists: false });
    }
    return res.json({ exists: true, state });
  } catch (err: any) {
    console.warn('Could not read store-config.json:', err?.message);
    return res.json({ exists: false });
  }
});

// Customer Star Rating Submission (validates review payload only, cannot alter store catalog/prices)
app.post('/api/store-ratings', (req, res) => {
  try {
    const { ratingKey, nextRatingData } = req.body || {};
    const safeKey = typeof ratingKey === 'string' ? ratingKey.trim().slice(0, 120) : '';
    if (!safeKey || !nextRatingData || typeof nextRatingData !== 'object') {
      return res.status(400).json({ error: 'Invalid rating payload' });
    }
    const existing = readPersistedStoreConfig() || {};
    const prevRatings = existing.productRatings && typeof existing.productRatings === 'object'
      ? existing.productRatings
      : {};
    const nextStore = {
      ...existing,
      productRatings: {
        ...prevRatings,
        [safeKey]: {
          rating: Math.min(5, Math.max(1, Number(nextRatingData.rating) || 5)),
          reviewCount: Math.max(1, Math.round(Number(nextRatingData.reviewCount) || 1)),
          reviews: Array.isArray(nextRatingData.reviews) ? nextRatingData.reviews.slice(0, 100) : [],
        },
      },
      updatedAt: Date.now(),
    };
    const serialized = JSON.stringify(nextStore, null, 2);
    try {
      fs.mkdirSync(PUBLIC_DIR, { recursive: true });
      fs.writeFileSync(PUBLIC_STORE_CONFIG_PATH, serialized, 'utf8');
      if (fs.existsSync(DIST_DIR)) {
        fs.writeFileSync(DIST_STORE_CONFIG_PATH, serialized, 'utf8');
      }
    } catch {
      // ignore read-only disk
    }
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: 'Failed to save rating' });
  }
});

// Save Persisted Store Config & Product Images (Owner / Manager only)
app.post('/api/store-state', requireAdminRole(['owner', 'manager']), (req, res) => {
  try {
    const state = req.body;
    if (!state || typeof state !== 'object') {
      return res.status(400).json({ error: 'Invalid store state payload' });
    }
    const isExplicitReset = state._explicitReset === true;
    const existing = readPersistedStoreConfig() || {};
    const existingRatings =
      existing.productRatings && typeof existing.productRatings === 'object'
        ? existing.productRatings
        : {};
    const incomingRatings =
      state.productRatings && typeof state.productRatings === 'object'
        ? state.productRatings
        : {};

    const cleanState: Record<string, any> = { ...state };
    delete cleanState._explicitReset;
    cleanState.productRatings = isExplicitReset
      ? {}
      : { ...existingRatings, ...incomingRatings };

    const serialized = JSON.stringify(cleanState, null, 2);
    try {
      fs.mkdirSync(PUBLIC_DIR, { recursive: true });
      fs.writeFileSync(PUBLIC_STORE_CONFIG_PATH, serialized, 'utf8');
      if (fs.existsSync(DIST_DIR)) {
        fs.writeFileSync(DIST_STORE_CONFIG_PATH, serialized, 'utf8');
      }
      return res.json({ ok: true, updatedAt: cleanState.updatedAt || Date.now() });
    } catch (writeErr: any) {
      console.warn('Could not write store-config.json:', writeErr?.message);
      return res.json({ ok: false, fallbackOnly: true });
    }
  } catch (err: any) {
    console.warn('Save store-state warning:', err?.message);
    return res.status(500).json({ error: 'Failed to save store state' });
  }
});

// AI Agent Chat Endpoint
app.post('/api/agent/chat', async (req, res) => {
  try {
    const { messages, userLanguage, shopNumber, shopEmail, catalogContext, siteContext } = req.body || {};
    const apiKey = resolveGeminiApiKey();

    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please check or select your API key in Settings > Secrets.',
        requiresBillingOrKey: true,
      });
    }

    // Build structured multi-turn conversation for Gemini (start cleanly on user turn, merge consecutive same-role entries)
    const rawMessages = Array.isArray(messages) ? messages : [];
    const conversationTurns: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const msg of rawMessages) {
      const text = String(msg?.text || '').trim();
      if (!text) continue;
      const role: 'user' | 'model' = msg?.sender === 'user' ? 'user' : 'model';
      if (conversationTurns.length === 0 && role === 'model') {
        // Skip synthetic initial welcome greeting so the first turn is always the customer query
        continue;
      }
      const prev = conversationTurns[conversationTurns.length - 1];
      if (prev && prev.role === role) {
        prev.parts[0].text = `${prev.parts[0].text}\n${text}`;
      } else {
        conversationTurns.push({ role, parts: [{ text }] });
      }
    }

    if (conversationTurns.length === 0) {
      return res.status(400).json({ error: 'Please type a message to ask the AI consultant.' });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const persistedStore = readPersistedStoreConfig();
    const persistedSite = persistedStore?.siteConfig || {};

    const primaryShopNumber = shopNumber || '0330-1285975';
    const secondaryShopNumber = '0307-4214578';
    const targetShopNumbers =
      primaryShopNumber.replace(/[^0-9]/g, '') === secondaryShopNumber.replace(/[^0-9]/g, '')
        ? `0330-1285975 & ${secondaryShopNumber}`
        : `${primaryShopNumber} & ${secondaryShopNumber}`;
    const targetShopEmail = shopEmail || 'sufinatural1@gmail.com';

    const resolvedCatalog =
      Array.isArray(catalogContext) && catalogContext.length > 0
        ? catalogContext
        : [
            ...(Array.isArray(persistedStore?.soapsList) ? persistedStore.soapsList : []),
            ...(Array.isArray(persistedStore?.miracleList) ? persistedStore.miracleList : []),
          ].map((p: any) => ({
            nameEnglish: p.nameEnglish,
            nameUrdu: p.nameUrdu,
            category: p.category,
            pricePkr: p.pricePkr,
            inStock: p.inStock,
            rating: p.rating,
            benefit: p.fullBenefitEnglish || p.shortBenefitEnglish || p.descriptionEnglish || '',
            ingredients: p.keyIngredientsEnglish || [],
            howToUse: p.howToUseEnglish || 'Apply daily as directed.',
          }));

    const dynamicProductsBlock =
      resolvedCatalog.length > 0
        ? `\nLIVE STORE CATALOG (use these exact names, prices in PKR, stock, benefits, ingredients, and usage directions):\n${resolvedCatalog
            .map(
              (p: any, idx: number) =>
                `${idx + 1}. ${p.nameEnglish} (${p.nameUrdu || ''}) | Category: ${p.category || 'Herbal'} | Price: Rs. ${p.pricePkr} | In Stock: ${
                  p.inStock === false ? 'Out of Stock' : 'Yes'
                } | Rating: ${p.rating ?? 4.9}/5 | Benefit: ${p.benefit} | Ingredients: ${
                  Array.isArray(p.ingredients) ? p.ingredients.join(', ') : ''
                } | Usage: ${p.howToUse || 'Use daily as directed'}`
            )
            .join('\n')}`
        : `
DEFAULT PRODUCT CATALOGUE:
- Coffee & Rice Soap (Rs. 250): Exfoliation, glowing skin, dead cell removal.
- Aloe Vera Soap (Rs. 230): Deep hydration, soothing, dry skin relief.
- Neem & Turmeric Soap (Rs. 250): Anti-bacterial, acne clearing, pimples.
- Damask Rose Soap (Rs. 240): Instant freshness, floral tone, soft glow.
- Goat Milk Soap (Rs. 260): Creamy AHA moisture, severe dry & sensitive skin.
- Saffron Glow Soap (Rs. 280): Royal golden glow, melasma & dark spots.
- Honey & Almond Soap (Rs. 250): Rich lipid moisture, soft silky texture.
- Charcoal Detox Soap (Rs. 240): Deep pore cleansing, oil removal, blackheads.
- Papaya Enzyme Soap (Rs. 250): Enzyme brightening, sun tan removal.
- Vitamin C & Orange Soap (Rs. 250): Brightness boost, dark spots.
- Kojic Acid Soap (Rs. 290): Pigmentation and stubborn scars clearing.
- Rice Milk Soap (Rs. 240): Baby soft skin, velvety silkiness.
- Green Tea Soap (Rs. 240): Antioxidant protection, soothing oil-control.
- Cucumber Fresh Soap (Rs. 230): Cooling hydration, puffiness & sun relief.
- Sandalwood Soap (Rs. 270): Classic oriental aroma, calming blemishes.
- Multani Mitti Soap (Rs. 240): Excess oil absorb, matte clean finish.
- Tea Tree Soap (Rs. 250): Active acne drying, breakout guard.
- Lavender Soap (Rs. 250): Calming aromatherapy & gentle night cleanse.
- Oatmeal & Milk Soap (Rs. 250): Gentle eczema/sensitive-skin soothing scrub.
- Lemon Brightening Soap (Rs. 230): Citrus clarity, oil & dark-mark care.
- SH Miracle Herbal Shampoo (Rs. 550): 18 native herbs, sulfate/paraben/silicone-free, stops hair fall, anti-dandruff.
- SH Miracle Drops Hair Oil (Rs. 650): 18 herbs + 15 cold-pressed oils, strengthens roots & boosts growth.
- SH Miracle Pure Rose Water Spray (Rs. 280): 100% steam distilled desi rose toner & pH balancer.
- SH Miracle Pure Vegetable Glycerin (Rs. 220): Pure moisture lock, heels & dry skin relief.
- SH Miracle Organic Multani Mitti Jar (Rs. 180): 100% natural Fuller's Earth facial clay pack.
- SH Miracle Coffee & Rice Soap (Rs. 250): Herbal brightening scrub bar.
- SH Miracle Skin White Beauty Soap (Rs. 260): Honey, Almond & Aloe Vera radiance bar.
- SH Miracle White Pearl Herbal Beauty Cream (Rs. 450): Saffron & Pearl spot-fading cream, 100% free of mercury & steroids.`;

    const mergedSite = {
      storeName: siteContext?.storeName || persistedSite.storeName || 'SH Miracle Naturals',
      deliveryTimeText: siteContext?.deliveryTimeText || persistedSite.deliveryTimeText || '2–3 Working Days Across Pakistan',
      returnPolicyText:
        siteContext?.returnPolicyText ||
        persistedSite.returnPolicyText ||
        '7-Day Easy Replacement Guarantee on Damaged Parcels',
      aboutDescription:
        siteContext?.aboutDescription ||
        persistedSite.aboutDescriptionEn ||
        'Handcrafted cold-pressed herbal soaps, 18-herb shampoo, hair oils, and pure organic skincare without sulfates, parabens, or harsh chemicals.',
      footerAddress:
        siteContext?.footerAddress ||
        persistedSite.footerAddress ||
        'Nationwide Delivery Across Pakistan (Cash on Delivery)',
      faqs: Array.isArray(siteContext?.faqs) && siteContext.faqs.length > 0
        ? siteContext.faqs
        : Array.isArray(persistedSite.faqs)
        ? persistedSite.faqs
        : [],
    };

    const faqsBlock =
      mergedSite.faqs.length > 0
        ? `\nFREQUENTLY ASKED QUESTIONS (FAQs):\n${mergedSite.faqs
            .map((f: any, idx: number) => `Q${idx + 1}: ${f.qEn || f.qUrdu}\nA: ${f.aEn || f.aUrdu}`)
            .join('\n')}`
        : '';

    const dynamicSiteBlock = `\nSTORE & SERVICE POLICIES:
- Store Name: ${mergedSite.storeName} (Sufi Natural Organic Soaps & SH Miracle Naturals)
- Brand Philosophy: ${mergedSite.aboutDescription}
- Delivery Coverage & Time: ${mergedSite.footerAddress} — ${mergedSite.deliveryTimeText}
- Return / Replacement Policy: ${mergedSite.returnPolicyText}
- Payment Methods: Cash on Delivery (COD) nationwide across Pakistan, EasyPaisa, JazzCash, Bank Transfer
- Official WhatsApp Helplines: ${targetShopNumbers}
- Official Email: ${targetShopEmail}${faqsBlock}`;

    const systemInstruction = `You are the official 24/7 Herbal Skincare, Haircare & Store Knowledge Assistant for ${mergedSite.storeName} (SH Miracle Mart & Sufi Natural Organic Soaps). Answer EVERY user question A-to-Z accurately, thoroughly, and warmly.

WEBSITE & KNOWLEDGE BASE SCOPE:
${dynamicSiteBlock}
${dynamicProductsBlock}

WEBSITE FEATURES & SERVICES YOU CAN GUIDE USERS ON:
- Browsing & Filtering: Visitors can browse all Handcrafted Organic Herbal Soaps and SH Miracle Care products (Shampoos, Hair Oils, Rose Water Spray, Skincare, Beauty Cream) by category or the top search bar.
- Interactive Skin Quiz: Click "Free Skin Quiz" in the Hero or Menu to get personalized soap/skincare matches based on skin type and concern.
- Side-by-Side Comparison: Visitors can compare up to 3 products side by side.
- Product Detail Pages: Show full botanical benefits, key ingredients, skin suitability, step-by-step usage directions, verified star ratings (1–5 stars) & reviews, and Share links.
- Cart & WhatsApp Ordering: Visitors can add items to Cart for direct Cash on Delivery (COD) checkout or order directly through WhatsApp (${targetShopNumbers}).

COMMUNICATION & ACCURACY GUIDELINES:
1. KNOWLEDGE BASE DEPTH: Answer every question completely — covering product recommendations, skin/hair routines, exact ingredients, how to use, exact PKR pricing, stock availability, nationwide delivery times, payment options, replacement guarantee, or site help. Never invent products, prices, or policies outside this catalog.
2. LANGUAGE ADAPTABILITY: Always reply fluently in the exact language and script used by the customer (English, Urdu script, or Roman Urdu). Keep formatting clean and easy to read on both mobile and desktop.
3. ORDER COLLECTION & EXTRACTION: If the customer asks to place an order and provides delivery details, confirm Name, Phone Number, Delivery Address & City, and Items/Quantities, and append this JSON block at the very end of your message:
\`\`\`json
{
  "isOrderReady": true,
  "customerName": "Extracted Name",
  "phone": "Extracted Phone",
  "address": "Extracted Address",
  "items": ["Item 1 x 2"],
  "totalEstimatedPkr": 500
}
\`\`\`
Omit the JSON block when answering general questions or when complete delivery details have not been provided yet.`;

    const modelCandidates = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
    let response: any = null;
    let lastErr: any = null;

    for (let mIdx = 0; mIdx < modelCandidates.length; mIdx++) {
      const candidateModel = modelCandidates[mIdx];
      const maxAttempts = mIdx === 0 ? 2 : 1;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: candidateModel,
            contents: conversationTurns,
            config: {
              systemInstruction,
            },
          });
          if (response?.text) {
            break;
          }
        } catch (err: any) {
          lastErr = err;
          const errStatus = Number(err?.status || 0);
          const errMsg = String(err?.message || '').toLowerCase();
          const isRetryable =
            errStatus === 503 ||
            errStatus === 429 ||
            errStatus === 404 ||
            errMsg.includes('high demand') ||
            errMsg.includes('unavailable') ||
            errMsg.includes('resource_exhausted') ||
            errMsg.includes('not found');
          if (!isRetryable) {
            throw err;
          }
          if (attempt < maxAttempts) {
            await new Promise((r) => setTimeout(r, 350 * attempt));
          }
        }
      }
      if (response?.text) {
        break;
      }
    }

    if (!response) {
      throw lastErr || new Error('AI assistant is temporarily busy. Please try again in a moment.');
    }

    const replyText = response.text;
    if (!replyText) {
      return res.status(502).json({
        error: 'The AI assistant returned an empty response. Please try asking again.',
      });
    }

    res.json({
      reply: replyText,
      languageDetected: userLanguage || 'en'
    });
  } catch (error: any) {
    const status = error?.status && Number.isInteger(error.status) ? error.status : 500;
    let cleanMessage =
      typeof error?.message === 'string'
        ? error.message
        : 'Failed to get a response from the AI assistant. Please try again.';

    // Unwrap JSON-encoded ApiError messages (even if prefixed)
    const jsonStart = cleanMessage.indexOf('{');
    if (jsonStart !== -1) {
      try {
        const parsed = JSON.parse(cleanMessage.slice(jsonStart));
        if (parsed?.error?.message) {
          cleanMessage = parsed.error.message;
        }
      } catch {
        // keep original cleanMessage if not valid JSON
      }
    }

    const isKeyOrBillingError =
      status === 403 ||
      status === 401 ||
      cleanMessage.includes('PERMISSION_DENIED') ||
      cleanMessage.includes('API_KEY_INVALID') ||
      cleanMessage.toLowerCase().includes('free tier is not available') ||
      cleanMessage.toLowerCase().includes('billing');

    if (isKeyOrBillingError) {
      console.warn(`Gemini API key/billing unavailable (${status}): ${cleanMessage}`);
      return res.status(status).json({
        error: `${cleanMessage} Please check your Gemini API key settings in Settings > Secrets.`,
        requiresBillingOrKey: true,
      });
    }

    console.warn(`Gemini API request warning (${status}): ${cleanMessage}`);
    res.status(status).json({
      error: cleanMessage,
    });
  }
});

// =========================================================================
// AI PRODUCT UPLOAD AGENT & MASTER OWNER APPROVAL ENGINE
// =========================================================================

app.get('/api/admin/ai-agent/permission', requireAdminAccess(['owner', 'manager', 'viewer']), (_req, res) => {
  res.json({ settings: readAiSettingsStore() });
});

app.post('/api/admin/ai-agent/permission', requireAdminAccess(['owner']), (req, res) => {
  const adminUser: AdminSessionUser = (req as any).adminUser;
  const current = readAiSettingsStore();
  const nextMaster =
    typeof req.body?.masterPermissionEnabled === 'boolean'
      ? req.body.masterPermissionEnabled
      : current.masterPermissionEnabled;
  const nextEmergency =
    typeof req.body?.emergencyStopActive === 'boolean'
      ? req.body.emergencyStopActive
      : current.emergencyStopActive;
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 300) : '';

  const updated: AiAgentSettingsState = {
    masterPermissionEnabled: nextMaster,
    emergencyStopActive: nextEmergency,
    updatedAt: Date.now(),
    updatedBy: adminUser.email,
  };
  writeAiSettingsStore(updated);

  appendAiLogEntry({
    actionRequested: nextEmergency
      ? 'STOP ALL AI ACTIONS (Emergency Stop)'
      : nextMaster !== current.masterPermissionEnabled
      ? `Master Permission Switch -> ${nextMaster ? 'ON' : 'OFF'}`
      : 'Update AI Agent Safety State',
    targetName: 'Global AI Product Upload Agent',
    approvalStatus: 'system',
    completionStatus: nextEmergency ? 'interrupted' : 'completed',
    details:
      reason ||
      `Master Permission: ${nextMaster ? 'ENABLED' : 'LOCKED OFF'} | Emergency Stop: ${
        nextEmergency ? 'ACTIVE' : 'CLEARED'
      }`,
    actorEmail: adminUser.email,
  });

  return res.json({ ok: true, settings: updated });
});

app.get('/api/admin/ai-agent/logs', requireAdminAccess(['owner', 'manager', 'viewer']), (_req, res) => {
  res.json({ logs: readAiLogsStore() });
});

app.post('/api/admin/ai-agent/logs', requireAdminAccess(['owner', 'manager']), (req, res) => {
  const adminUser: AdminSessionUser = (req as any).adminUser;
  const body = req.body || {};
  const validApprovals = ['approved', 'rejected', 'cancelled', 'blocked', 'system'];
  const validCompletions = ['completed', 'failed', 'interrupted', 'blocked', 'pending'];
  const approvalStatus = validApprovals.includes(body.approvalStatus) ? body.approvalStatus : 'system';
  const completionStatus = validCompletions.includes(body.completionStatus) ? body.completionStatus : 'completed';

  const entry = appendAiLogEntry({
    id: typeof body.id === 'string' ? body.id : undefined,
    actionRequested: String(body.actionRequested || 'AI Agent Action'),
    targetName: String(body.targetName || 'Draft Queue'),
    approvalStatus,
    completionStatus,
    details: String(body.details || ''),
    actorEmail: adminUser.email,
  });

  return res.status(201).json({ ok: true, log: entry });
});

app.get('/api/admin/ai-agent/drafts', requireAdminAccess(['owner', 'manager', 'viewer']), (_req, res) => {
  res.json({ drafts: readAiDraftsStore() });
});

app.post('/api/admin/ai-agent/drafts', requireAdminAccess(['owner', 'manager']), (req, res) => {
  const adminUser: AdminSessionUser = (req as any).adminUser;
  const settings = readAiSettingsStore();
  if (!settings.masterPermissionEnabled) {
    appendAiLogEntry({
      actionRequested: 'Save / Update AI Product Draft',
      targetName: String(req.body?.draft?.english?.name || req.body?.draft?.fileName || 'Draft'),
      approvalStatus: 'blocked',
      completionStatus: 'blocked',
      details: 'Blocked on server because Master Permission Switch is OFF.',
      actorEmail: adminUser.email,
    });
    return res.status(403).json({
      error: 'Master Permission Switch is OFF. Enable Master Permission Switch to save or update drafts.',
    });
  }

  if (req.body?.approvedByOwner !== true) {
    return res.status(403).json({
      error: 'Explicit owner approval confirmation is required before modifying AI drafts.',
    });
  }

  const incoming = req.body?.draft;
  if (!incoming || typeof incoming !== 'object' || typeof incoming.id !== 'string') {
    return res.status(400).json({ error: 'Valid AI product draft object with id is required.' });
  }

  const safeStatus = ['draft', 'approved', 'rejected', 'published'].includes(incoming.status)
    ? incoming.status
    : 'draft';

  const sanitizedDraft = {
    ...incoming,
    id: String(incoming.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64),
    status: safeStatus,
    updatedAt: Date.now(),
    updatedBy: adminUser.email,
  };

  const current = readAiDraftsStore();
  const idx = current.findIndex((d) => d.id === sanitizedDraft.id);
  const nextList =
    idx >= 0
      ? current.map((d, i) => (i === idx ? sanitizedDraft : d))
      : [sanitizedDraft, ...current];
  writeAiDraftsStore(nextList.slice(0, 600));

  return res.json({ ok: true, draft: sanitizedDraft });
});

app.delete('/api/admin/ai-agent/drafts/:id', requireAdminAccess(['owner', 'manager']), (req, res) => {
  const adminUser: AdminSessionUser = (req as any).adminUser;
  const settings = readAiSettingsStore();
  if (!settings.masterPermissionEnabled) {
    return res.status(403).json({
      error: 'Master Permission Switch is OFF. Deletion is locked while permission switch is OFF.',
    });
  }
  const approvedHeader = req.headers['x-owner-approved'] === 'true' || req.body?.approvedByOwner === true;
  if (!approvedHeader) {
    return res.status(403).json({
      error: 'Explicit owner approval confirmation is required before deleting an AI draft.',
    });
  }

  const draftId = String(req.params.id || '').trim();
  const current = readAiDraftsStore();
  const existing = current.find((d) => d.id === draftId);
  const nextList = current.filter((d) => d.id !== draftId);
  if (nextList.length === current.length) {
    return res.status(404).json({ error: 'AI draft not found.' });
  }
  writeAiDraftsStore(nextList);

  appendAiLogEntry({
    actionRequested: 'Delete AI Product Draft',
    targetName: String(existing?.english?.name || existing?.fileName || draftId),
    approvalStatus: 'approved',
    completionStatus: 'completed',
    details: 'Draft removed by authorized owner confirmation.',
    actorEmail: adminUser.email,
  });

  return res.json({ ok: true });
});

// Upload image asset preserving originals separately from optimized/WebP/cropped copies
app.post('/api/admin/ai-agent/upload-asset', requireAdminAccess(['owner', 'manager']), (req, res) => {
  try {
    const adminUser: AdminSessionUser = (req as any).adminUser;
    const settings = readAiSettingsStore();
    if (!settings.masterPermissionEnabled) {
      return res.status(403).json({
        error: 'Master Permission Switch is OFF. Image uploads and file replacements are locked.',
      });
    }
    if (req.body?.approvedByOwner !== true) {
      return res.status(403).json({
        error: 'Explicit owner approval is required before uploading or saving an image asset.',
      });
    }

    const { dataUrl, key, variant } = req.body || {};
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Invalid image data URL.' });
    }

    const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) {
      return res.status(400).json({ error: 'Only base64 JPG, JPEG, PNG, and WebP images are permitted.' });
    }

    const mime = match[1].toLowerCase();
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) {
      return res.status(400).json({ error: 'Image size must be between 1 byte and 10 MB.' });
    }

    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const safeVariant = ['original', 'optimized', 'webp', 'extracted', 'edited'].includes(variant)
      ? variant
      : 'original';
    const variantSuffix =
      safeVariant === 'original'
        ? 'orig'
        : safeVariant === 'webp'
        ? 'webp'
        : safeVariant === 'extracted'
        ? 'ext'
        : safeVariant === 'edited'
        ? 'edt'
        : 'opt';

    const safeKey = String(key || 'ai_prod').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 44);
    const hash = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 12);
    const filename = `${safeKey}-${variantSuffix}-${hash}.${ext}`;

    fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });
    fs.writeFileSync(path.join(PUBLIC_UPLOADS_DIR, filename), buffer);
    if (fs.existsSync(DIST_DIR)) {
      fs.mkdirSync(DIST_UPLOADS_DIR, { recursive: true });
      fs.writeFileSync(path.join(DIST_UPLOADS_DIR, filename), buffer);
    }

    appendAiLogEntry({
      actionRequested: `Upload Image Asset (${safeVariant})`,
      targetName: filename,
      approvalStatus: 'approved',
      completionStatus: 'completed',
      details: `Saved ${Math.round(buffer.length / 1024)} KB ${ext.toUpperCase()} (${safeVariant}). Original preserved untouched.`,
      actorEmail: adminUser.email,
    });

    return res.json({
      ok: true,
      url: `/uploads/${filename}`,
      sizeBytes: buffer.length,
      mimeType: mime,
      variant: safeVariant,
    });
  } catch (err: any) {
    console.warn('AI asset upload failed:', err?.message);
    return res.status(500).json({ error: 'Failed to store image asset.' });
  }
});

// Read-only Multimodal Gemini Analysis for Product Photos (does NOT write/edit/publish anything)
app.post('/api/admin/ai-agent/analyze-image', requireAdminAccess(['owner', 'manager']), async (req, res) => {
  try {
    const apiKey = resolveGeminiApiKey();
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
        requiresBillingOrKey: true,
      });
    }

    const settings = readAiSettingsStore();
    if (settings.emergencyStopActive) {
      return res.status(409).json({
        error: 'Emergency Stop is currently active. Clear Emergency Stop to resume AI analysis.',
      });
    }

    const { dataUrl, fileName, existingCategories } = req.body || {};
    if (typeof dataUrl !== 'string') {
      return res.status(400).json({ error: 'Valid base64 image dataUrl is required.' });
    }

    const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) {
      return res.status(400).json({ error: 'Supported image formats: JPG, JPEG, PNG, and WebP only.' });
    }

    const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
    const base64Data = match[2];
    const approxBytes = Math.floor((base64Data.length * 3) / 4);
    if (approxBytes === 0 || approxBytes > 10 * 1024 * 1024) {
      return res.status(400).json({ error: 'Image must be non-empty and under 10 MB.' });
    }

    const safeCategories = Array.isArray(existingCategories)
      ? existingCategories
          .slice(0, 50)
          .map((c: any) => ({
            id: String(c?.id || '').trim().slice(0, 60),
            label: String(c?.labelEnglish || c?.label || c?.id || '').trim().slice(0, 80),
          }))
          .filter((c) => c.id)
      : [
          { id: 'soaps', label: 'Herbal Soaps' },
          { id: 'shampoos', label: 'Herbal Shampoos' },
          { id: 'oils', label: 'Herbal Hair Oils' },
          { id: 'face-wash', label: 'Herbal Face Wash & Toners' },
          { id: 'creams', label: 'Herbal Creams & Care' },
        ];

    const categoryOptionsText = safeCategories
      .map((c) => `- id: "${c.id}" (${c.label})`)
      .join('\n');

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        english: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            shortDescription: { type: Type.STRING },
            longDescription: { type: Type.STRING },
            categoryId: { type: Type.STRING },
            categoryLabel: { type: Type.STRING },
            subcategory: { type: Type.STRING },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            searchKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            seoTitle: { type: Type.STRING },
            seoDescription: { type: Type.STRING },
            seoKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            seoSlug: { type: Type.STRING },
            altText: { type: Type.STRING },
          },
          required: [
            'name',
            'shortDescription',
            'longDescription',
            'categoryId',
            'categoryLabel',
            'subcategory',
            'tags',
            'searchKeywords',
            'seoTitle',
            'seoDescription',
            'seoKeywords',
            'seoSlug',
            'altText',
          ],
        },
        urdu: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            shortDescription: { type: Type.STRING },
            longDescription: { type: Type.STRING },
            altText: { type: Type.STRING },
          },
          required: ['name', 'shortDescription', 'longDescription', 'altText'],
        },
        inspection: {
          type: Type.OBJECT,
          properties: {
            visibleText: { type: Type.ARRAY, items: { type: Type.STRING } },
            detectedPackagingSizeOrText: { type: Type.STRING },
            hasTextOverlayOrAd: { type: Type.BOOLEAN },
            adWarningReason: { type: Type.STRING },
            productBoundingBox: {
              type: Type.OBJECT,
              properties: {
                ymin: { type: Type.NUMBER },
                xmin: { type: Type.NUMBER },
                ymax: { type: Type.NUMBER },
                xmax: { type: Type.NUMBER },
              },
              required: ['ymin', 'xmin', 'ymax', 'xmax'],
            },
            uncertainCategory: { type: Type.BOOLEAN },
            suggestedCategoryReason: { type: Type.STRING },
            missingInfo: { type: Type.ARRAY, items: { type: Type.STRING } },
            unverifiedClaims: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'visibleText',
            'detectedPackagingSizeOrText',
            'hasTextOverlayOrAd',
            'adWarningReason',
            'uncertainCategory',
            'suggestedCategoryReason',
            'missingInfo',
            'unverifiedClaims',
          ],
        },
      },
      required: ['english', 'urdu', 'inspection'],
    };

    const systemInstruction = `You are a strictly factual e-commerce product cataloging assistant for SH Miracle Naturals (Pakistan herbal skincare, soaps, hair oils, and shampoos).

CRITICAL ANTI-HALLUCINATION RULES (NEVER VIOLATE):
1. Analyze ONLY what is genuinely visible in the uploaded product image and its filename ("${String(fileName || '').replace(/"/g, '')}").
2. NEVER invent, guess, or fabricate:
   - Prices or discounts
   - Stock quantities
   - Ingredients not printed or visibly identifiable on packaging
   - Weight / net volume (ml/g) if not clearly printed on the label
   - Certifications (organic/ISO/DRAP/dermatologist tested) unless visibly printed
   - Expiry or manufacturing dates unless visible
   - Unverified medical cure claims or "guaranteed results"
   - Customer reviews or star ratings
3. Always list what data the owner still needs to provide (e.g., Price in PKR, Stock Quantity, Weight/Size if unclear, Full verified ingredients if label is unreadable) inside inspection.missingInfo[].
4. If the photo looks like a social-media ad banner, flyer, collage, price sticker overlay, or contains marketing text overlays outside the physical product bottle/bar itself, set inspection.hasTextOverlayOrAd = true and explain clearly in adWarningReason. Also return productBoundingBox (ymin, xmin, ymax, xmax normalized 0-1000 tightly framing the physical product item only).
5. Choose english.categoryId STRICTLY from these existing website categories (never invent duplicate categories):
${categoryOptionsText}
If the product category is ambiguous, pick the closest existing categoryId, set inspection.uncertainCategory = true, and explain why in suggestedCategoryReason.
6. Write clear, natural, honest English and authentic Urdu (اردو رسم الخط) catalog copy and accessible SEO fields.`;

    const promptText = `Inspect this product photo carefully (filename: ${String(fileName || 'product-image').slice(0, 120)}). Return structured JSON matching the exact schema.`;

    const modelCandidates = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
    let response: any = null;
    let lastErr: any = null;

    for (const candidateModel of modelCandidates) {
      try {
        response = await ai.models.generateContent({
          model: candidateModel,
          contents: {
            parts: [
              { inlineData: { data: base64Data, mimeType } },
              { text: promptText },
            ],
          },
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema,
          },
        });
        if (response?.text) break;
      } catch (err: any) {
        lastErr = err;
        const errStatus = Number(err?.status || 0);
        const errMsg = String(err?.message || '').toLowerCase();
        const isRetryable =
          errStatus === 503 ||
          errStatus === 429 ||
          errStatus === 404 ||
          errMsg.includes('high demand') ||
          errMsg.includes('unavailable') ||
          errMsg.includes('resource_exhausted') ||
          errMsg.includes('not found');
        if (!isRetryable) throw err;
      }
    }

    if (!response?.text) {
      throw lastErr || new Error('Gemini returned an empty product analysis.');
    }

    const parsed = JSON.parse(response.text);
    return res.json({ ok: true, analysis: parsed });
  } catch (error: any) {
    const status = error?.status && Number.isInteger(error.status) ? error.status : 500;
    let cleanMessage =
      typeof error?.message === 'string'
        ? error.message
        : 'Failed to analyze product image with Gemini.';

    const jsonStart = cleanMessage.indexOf('{');
    if (jsonStart !== -1) {
      try {
        const parsedErr = JSON.parse(cleanMessage.slice(jsonStart));
        if (parsedErr?.error?.message) cleanMessage = parsedErr.error.message;
      } catch {
        // ignore parse failure
      }
    }

    const isKeyOrBillingError =
      status === 403 ||
      status === 401 ||
      cleanMessage.includes('PERMISSION_DENIED') ||
      cleanMessage.includes('API_KEY_INVALID') ||
      cleanMessage.toLowerCase().includes('free tier is not available') ||
      cleanMessage.toLowerCase().includes('billing');

    if (isKeyOrBillingError) {
      return res.status(status).json({
        error: `${cleanMessage} Please configure GEMINI_API_KEY in Settings > Secrets.`,
        requiresBillingOrKey: true,
      });
    }

    return res.status(status).json({ error: cleanMessage });
  }
});

// Secure Download Endpoint for Clean Updated Project ZIP Archive (Owner / Manager only)
app.get('/api/admin/export-zip', requireAdminAccess(['owner', 'manager']), (_req, res) => {
  if (!fs.existsSync(EXPORT_ZIP_PATH)) {
    return res.status(404).json({
      error: 'Updated project ZIP archive has not been generated yet. Run the project packager script first.',
    });
  }
  return res.download(EXPORT_ZIP_PATH, 'sh-miracle-naturals-updated.zip');
});

function escapeHtmlAttr(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function readPersistedStoreConfig(): any | null {
  try {
    const targetPath = fs.existsSync(PUBLIC_STORE_CONFIG_PATH)
      ? PUBLIC_STORE_CONFIG_PATH
      : fs.existsSync(DIST_STORE_CONFIG_PATH)
      ? DIST_STORE_CONFIG_PATH
      : null;
    if (!targetPath) return null;
    return JSON.parse(fs.readFileSync(targetPath, 'utf8'));
  } catch {
    return null;
  }
}

function resolveSiteOrigin(req: express.Request): string {
  const envOrigin = String(process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envOrigin && /^https?:\/\//i.test(envOrigin)) {
    return envOrigin;
  }
  const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
  const proto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
  return `${proto}://${host}`;
}

const DEFAULT_SITEMAP_SLUGS = [
  'coffee-rice',
  'aloe-vera',
  'neem-turmeric',
  'rose',
  'goat-milk',
  'saffron',
  'honey-almond',
  'charcoal',
  'papaya',
  'vitamin-c-orange',
  'kojic-acid',
  'rice-milk',
  'green-tea',
  'cucumber-fresh',
  'sandalwood',
  'multani-mitti',
  'tea-tree',
  'lavender',
  'oatmeal-milk',
  'lemon-brightening',
  'miracle-shampoo',
  'miracle-hair-oil',
  'miracle-rose-water',
  'miracle-glycerin',
  'miracle-multani-mitti',
  'miracle-coffee-rice-soap',
  'miracle-skin-white-soap',
  'miracle-white-pearl-cream',
];

interface SsrFallbackProduct {
  id: number | string;
  slug: string;
  nameEnglish: string;
  nameUrdu: string;
  shortBenefitEnglish: string;
  pricePkr: number;
}

const DEFAULT_SSR_PRODUCTS: SsrFallbackProduct[] = [
  { id: 1, slug: 'coffee-rice', nameEnglish: 'Coffee & Rice Brightening Soap', nameUrdu: 'کافی اور چاول صابن', shortBenefitEnglish: 'Helps brighten and soften skin naturally with finely ground coffee and rice extract.', pricePkr: 250 },
  { id: 2, slug: 'aloe-vera', nameEnglish: 'Aloe Vera Beauty Soap', nameUrdu: 'ایلو ویرا خوبصورتی صابن', shortBenefitEnglish: 'Provides soothing moisture and deep hydration with 100% natural Aloe Vera gel.', pricePkr: 230 },
  { id: 3, slug: 'neem-turmeric', nameEnglish: 'Neem & Turmeric Anti Acne Soap', nameUrdu: 'نیم اور ہلدی اینٹی ایکنی صابن', shortBenefitEnglish: 'Helps purify acne-prone skin and prevent pimples with Neem and organic Turmeric.', pricePkr: 250 },
  { id: 4, slug: 'rose', nameEnglish: 'Rose Beauty Soap', nameUrdu: 'گلاب بیوٹی صابن', shortBenefitEnglish: 'Instantly refreshes and brings natural softness with pure distilled Damask Rose water.', pricePkr: 240 },
  { id: 5, slug: 'goat-milk', nameEnglish: 'Goat Milk Beauty Soap', nameUrdu: 'بکری کا دودھ صابن', shortBenefitEnglish: 'Deeply nourishes and keeps dry skin silky soft with natural Goat Milk and Shea Butter.', pricePkr: 260 },
  { id: 6, slug: 'saffron', nameEnglish: 'Saffron Glow Soap', nameUrdu: 'زعفران گلو صابن', shortBenefitEnglish: 'Unlocks radiant natural skin glow and golden shine with Kashmiri Saffron threads.', pricePkr: 280 },
  { id: 7, slug: 'honey-almond', nameEnglish: 'Honey & Almond Moisturizing Soap', nameUrdu: 'شہد اور بادام صابن', shortBenefitEnglish: 'Provides essential nutrition and deep moisture with raw honey and sweet almond oil.', pricePkr: 250 },
  { id: 8, slug: 'charcoal', nameEnglish: 'Charcoal Detox Soap', nameUrdu: 'چارکول ڈیٹاکس صابن', shortBenefitEnglish: 'Pulls out dirt, impurities, and excess oil using activated bamboo charcoal.', pricePkr: 240 },
  { id: 9, slug: 'papaya', nameEnglish: 'Papaya Skin Brightening Soap', nameUrdu: 'پپیتا سکن برائٹننگ صابن', shortBenefitEnglish: 'Cleanses skin deeply and restores freshness with natural Papain enzymes.', pricePkr: 250 },
  { id: 10, slug: 'vitamin-c-orange', nameEnglish: 'Vitamin C & Orange Soap', nameUrdu: 'وٹامن سی اور مالٹا صابن', shortBenefitEnglish: 'Fades dark spots and boosts natural brightness with pure Vitamin C and orange peel.', pricePkr: 250 },
  { id: 11, slug: 'kojic-acid', nameEnglish: 'Kojic Acid Brightening Soap', nameUrdu: 'کوجک ایسڈ برائٹننگ صابن', shortBenefitEnglish: 'Reduces hyperpigmentation and clears blemishes with Kojic Acid 2% & Licorice extract.', pricePkr: 290 },
  { id: 12, slug: 'rice-milk', nameEnglish: 'Rice Milk Beauty Soap', nameUrdu: 'رائس ملک بیوٹی صابن', shortBenefitEnglish: 'Leaves skin feeling smooth, refined, and velvety with organic Rice Milk extract.', pricePkr: 240 },
  { id: 13, slug: 'green-tea', nameEnglish: 'Green Tea Detox Soap', nameUrdu: 'سبز چائے ڈیٹاکس صابن', shortBenefitEnglish: 'Packed with antioxidants for anti-aging protection and pore toning.', pricePkr: 240 },
  { id: 14, slug: 'cucumber-fresh', nameEnglish: 'Cucumber Fresh Soap', nameUrdu: 'کھیرا ٹھنڈک صابن', shortBenefitEnglish: 'Delivers immediate cooling hydration and freshness with fresh Cucumber juice.', pricePkr: 230 },
  { id: 15, slug: 'sandalwood', nameEnglish: 'Sandalwood Beauty Soap', nameUrdu: 'صندل بیوٹی صابن', shortBenefitEnglish: 'Classical aromatic herbal calming care crafted with pure Sandalwood oil.', pricePkr: 270 },
  { id: 16, slug: 'multani-mitti', nameEnglish: 'Multani Mitti Herbal Soap', nameUrdu: 'ملتانی مٹی ہربل صابن', shortBenefitEnglish: 'Absorbs excess oil and tightens open pores with pure Fuller Earth clay.', pricePkr: 240 },
  { id: 17, slug: 'tea-tree', nameEnglish: 'Tea Tree Anti Acne Soap', nameUrdu: 'ٹی ٹری اینٹی ایکنی صابن', shortBenefitEnglish: 'Targeted botanical acne prevention and defense with Australian Tea Tree oil.', pricePkr: 250 },
  { id: 18, slug: 'lavender', nameEnglish: 'Lavender Relaxing Soap', nameUrdu: 'لیوینڈر ریلیکسنگ صابن', shortBenefitEnglish: 'Aromatherapy lavender relaxation and softness for sensitive and tired skin.', pricePkr: 250 },
  { id: 19, slug: 'oatmeal-milk', nameEnglish: 'Oatmeal & Milk Soap', nameUrdu: 'جو اور دودھ صابن', shortBenefitEnglish: 'Gentle exfoliation for sensitive and dry skin with colloidal oatmeal and milk.', pricePkr: 260 },
  { id: 20, slug: 'lemon-brightening', nameEnglish: 'Lemon Brightening Soap', nameUrdu: 'لیمن برائٹننگ صابن', shortBenefitEnglish: 'Natural antibacterial oil balance and glow for clear, oil-free citrus freshness.', pricePkr: 230 },
  { id: 'miracle-shampoo', slug: 'miracle-shampoo', nameEnglish: 'SH Miracle Herbal Shampoo', nameUrdu: 'ایس ایچ میریکل ہربل شیمپو', shortBenefitEnglish: 'Enriched with 18 pure natural herbs, Paraben & Sulphate free to control hair fall.', pricePkr: 550 },
  { id: 'miracle-hair-oil', slug: 'miracle-hair-oil', nameEnglish: 'SH Miracle Drops Hair Oil', nameUrdu: 'ایس ایچ میریکل ڈراپس ہیئر آئل', shortBenefitEnglish: 'Powerful herbal hair elixir with 18 cold-pressed herbs and 15 pure natural oils.', pricePkr: 650 },
  { id: 'miracle-rose-water', slug: 'miracle-rose-water', nameEnglish: 'SH Miracle Pure Rose Water Spray', nameUrdu: 'ایس ایچ میریکل خالص عرق گلاب سپرے', shortBenefitEnglish: '100% Pure Steam Distilled Rose Water facial toner spray for instant glow.', pricePkr: 280 },
  { id: 'miracle-glycerin', slug: 'miracle-glycerin', nameEnglish: 'SH Miracle Pure Vegetable Glycerin', nameUrdu: 'ایس ایچ میریکل خالص ویجیٹیبل گلیسرین', shortBenefitEnglish: '100% Pure vegetable glycerin that locks in deep hydration for dry skin & heels.', pricePkr: 220 },
  { id: 'miracle-multani-mitti', slug: 'miracle-multani-mitti', nameEnglish: 'SH Miracle Organic Multani Mitti Jar', nameUrdu: 'ایس ایچ میریکل آرگینک ملتانی مٹی', shortBenefitEnglish: '100% Natural Fuller Earth clay powder face pack to absorb excess oil and clarify pores.', pricePkr: 180 },
  { id: 'miracle-coffee-rice-soap', slug: 'miracle-coffee-rice-soap', nameEnglish: 'SH Miracle Coffee & Rice Soap', nameUrdu: 'ایس ایچ میریکل کافی اینڈ رائس صابن', shortBenefitEnglish: 'Enriched with coffee grounds and rice powder to exfoliate dead skin naturally.', pricePkr: 250 },
  { id: 'miracle-skin-white-soap', slug: 'miracle-skin-white-soap', nameEnglish: 'SH Miracle Skin White Beauty Soap', nameUrdu: 'ایس ایچ میریکل سکن وائٹ بیوٹی صابن', shortBenefitEnglish: 'Infused with Honey, Almond Oil, and Aloe Vera for soft radiant moisture.', pricePkr: 260 },
  { id: 'miracle-white-pearl-cream', slug: 'miracle-white-pearl-cream', nameEnglish: 'SH Miracle White Pearl Herbal Beauty Cream', nameUrdu: 'ایس ایچ میریکل وائٹ پرل ہربل بیوٹی کریم', shortBenefitEnglish: 'Herbal night cream with Saffron & Pearl essence, 100% steroid and mercury free.', pricePkr: 450 },
];

// Dynamic Robots.txt for Search Crawlers
app.get('/robots.txt', (req, res) => {
  const origin = resolveSiteOrigin(req);
  res
    .type('text/plain')
    .send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`);
});

// Dynamic Sitemap.xml listing all catalog products & main store views
app.get('/sitemap.xml', (req, res) => {
  const origin = resolveSiteOrigin(req);
  const store = readPersistedStoreConfig();
  const slugSet = new Set<string>(DEFAULT_SITEMAP_SLUGS);
  if (store) {
    const allItems = [
      ...(Array.isArray(store.soapsList) ? store.soapsList : []),
      ...(Array.isArray(store.miracleList) ? store.miracleList : []),
    ];
    for (const item of allItems) {
      const slug = String(item?.slug || item?.id || '').trim();
      if (slug) slugSet.add(slug);
    }
  }
  const lastmod = new Date().toISOString().slice(0, 10);
  const productUrls = Array.from(slugSet)
    .map(
      (slug) => `  <url>
    <loc>${escapeHtmlAttr(`${origin}/?product=${encodeURIComponent(slug)}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeHtmlAttr(`${origin}/`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
${productUrls}
</urlset>`;

  res.type('application/xml').send(xml);
});

function injectShareMetaTags(html: string, req: express.Request): string {
  try {
    const origin = resolveSiteOrigin(req);
    const productParam = typeof req.query.product === 'string' ? req.query.product.trim() : '';
    const slugParam = typeof req.query.slug === 'string' ? req.query.slug.trim() : '';
    const imgParam = typeof req.query.img === 'string' ? req.query.img.trim() : '';

    const store = readPersistedStoreConfig();
    const storeName = String(store?.siteConfig?.storeName || 'SH Miracle Naturals').trim();
    const cleanProductKey = productParam || slugParam;
    const canonicalUrl = cleanProductKey
      ? `${origin}/?product=${encodeURIComponent(cleanProductKey)}`
      : `${origin}${req.path === '/' ? '/' : req.path}`;

    let matchedTitle = '';
    let matchedDesc = '';
    let matchedImg = `${origin}/og-banner.webp`;
    let foundProduct: any = null;

    if (productParam || slugParam) {
      const persistedItems = store
        ? [
            ...(Array.isArray(store.soapsList) ? store.soapsList : []),
            ...(Array.isArray(store.miracleList) ? store.miracleList : []),
          ]
        : [];
      const allItems = [...persistedItems, ...DEFAULT_SSR_PRODUCTS];
      const numId = productParam ? parseInt(productParam, 10) : NaN;
      foundProduct = allItems.find(
        (item: any) =>
          (!Number.isNaN(numId) && item.id === numId) ||
          (productParam && item.slug === productParam) ||
          (productParam && String(item.id) === productParam) ||
          (slugParam && item.slug === slugParam) ||
          (slugParam && String(item.id) === slugParam)
      );
      if (foundProduct) {
        matchedTitle = `${foundProduct.nameEnglish || 'Herbal Product'} – ${storeName} (Rs. ${foundProduct.pricePkr || ''})`.trim();
        matchedDesc = String(
          foundProduct.shortBenefitEnglish ||
            foundProduct.descriptionEnglish ||
            '100% Pure Organic Herbal Skincare & Haircare - Cash on Delivery Across Pakistan'
        ).slice(0, 160);
        if (
          typeof foundProduct.imageUrl === 'string' &&
          !foundProduct.imageUrl.startsWith('data:') &&
          !foundProduct.imageUrl.startsWith('idb:') &&
          !foundProduct.imageUrl.startsWith('blob:')
        ) {
          matchedImg = foundProduct.imageUrl.startsWith('/')
            ? `${origin}${foundProduct.imageUrl}`
            : foundProduct.imageUrl;
        }
      }
    }

    if (
      imgParam &&
      !imgParam.startsWith('data:') &&
      !imgParam.startsWith('idb:') &&
      !imgParam.startsWith('blob:') &&
      !imgParam.startsWith('javascript:')
    ) {
      matchedImg = imgParam.startsWith('/') ? `${origin}${imgParam}` : imgParam;
    }

    let out = html;
    const safeCanonical = escapeHtmlAttr(canonicalUrl);
    const safeImg = escapeHtmlAttr(matchedImg);

    out = out.replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${safeCanonical}" />`
    );
    out = out.replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${safeCanonical}" />`
    );
    out = out.replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${safeImg}" />`
    );
    out = out.replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${safeImg}" />`
    );

    if (matchedTitle) {
      const safeTitle = escapeHtmlAttr(matchedTitle);
      out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
      out = out.replace(
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:title" content="${safeTitle}" />`
      );
      out = out.replace(
        /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:title" content="${safeTitle}" />`
      );
    }

    if (matchedDesc) {
      const safeDesc = escapeHtmlAttr(matchedDesc);
      out = out.replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="description" content="${safeDesc}" />`
      );
      out = out.replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:description" content="${safeDesc}" />`
      );
      out = out.replace(
        /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:description" content="${safeDesc}" />`
      );
    }

    if (foundProduct) {
      const ratingKey = String(foundProduct.id ?? '');
      const persistedRating = store?.productRatings?.[ratingKey];
      const reviewList = Array.isArray(persistedRating?.reviews)
        ? persistedRating.reviews
        : Array.isArray(foundProduct.reviews)
        ? foundProduct.reviews
        : [];
      const rawAvg = Number(persistedRating?.average ?? foundProduct.rating ?? 0);
      const rawCount = Number(persistedRating?.count ?? foundProduct.reviewCount ?? reviewList.length ?? 0);

      const productLd: Record<string, any> = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: foundProduct.nameEnglish || 'SH Miracle Herbal Product',
        alternateName: foundProduct.nameUrdu || undefined,
        description: matchedDesc,
        image: matchedImg,
        sku: String(foundProduct.slug || foundProduct.id || ''),
        brand: { '@type': 'Brand', name: storeName },
        offers: {
          '@type': 'Offer',
          url: canonicalUrl,
          priceCurrency: 'PKR',
          price: Number(foundProduct.pricePkr) || 250,
          availability:
            foundProduct.inStock === false
              ? 'https://schema.org/OutOfStock'
              : 'https://schema.org/InStock',
        },
      };
      if (rawAvg > 0 && rawCount > 0) {
        productLd.aggregateRating = {
          '@type': 'AggregateRating',
          ratingValue: rawAvg.toFixed(1),
          reviewCount: rawCount,
          bestRating: '5',
          worstRating: '1',
        };
      }
      const safeJsonLd = JSON.stringify(productLd).replace(/</g, '\\u003c');
      out = out.replace(
        '</head>',
        `<script id="ssr-product-jsonld" type="application/ld+json">${safeJsonLd}</script>\n  </head>`
      );
    }

    if (process.env.NODE_ENV !== 'production' && !out.includes('rel="preload" as="image"')) {
      out = out.replace(
        '</head>',
        `    <link rel="preload" as="image" href="/src/assets/images/hero_botanical_showcase_1796196369380_sm.webp" imagesrcset="/src/assets/images/hero_botanical_showcase_1796196369380_sm.webp 600w, /src/assets/images/hero_botanical_showcase_1796196369380.webp 960w" imagesizes="(max-width: 1023px) 92vw, 480px" fetchpriority="high" />\n  </head>`
      );
    }

    return out;
  } catch {
    return html;
  }
}

// Return structured JSON 404 for unknown /api/* routes instead of HTML fallback
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Requested API endpoint was not found.' });
});

// Vite middleware for development & static serving for production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, watch: null },
      appType: 'spa',
    });

    app.get('/', async (req, res, next) => {
      try {
        const indexPath = path.join(process.cwd(), 'index.html');
        let html = fs.readFileSync(indexPath, 'utf8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        html = injectShareMetaTags(html, req);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });

    // Apply efficient cache-lifetime headers to static media assets served via Vite dev middleware
    app.use((req, res, next) => {
      const reqPath = (req.path || '').toLowerCase();
      if (
        reqPath.startsWith('/src/assets/images/') ||
        reqPath === '/og-banner.webp' ||
        /\.(webp|png|jpe?g|svg|woff2|ico)$/i.test(reqPath)
      ) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
      next();
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(
      express.static(distPath, {
        index: false,
        maxAge: '1y',
        setHeaders(res, filePath) {
          const lower = filePath.toLowerCase();
          if (lower.endsWith('index.html') || lower.endsWith('store-config.json')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (
            filePath.includes(`${path.sep}assets${path.sep}`) ||
            filePath.includes(`${path.sep}uploads${path.sep}`) ||
            /\.(webp|png|jpe?g|svg|woff2|ico)$/i.test(lower)
          ) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      try {
        const html = fs.readFileSync(path.join(distPath, 'index.html'), 'utf8');
        res
          .status(200)
          .set({ 'Content-Type': 'text/html', 'Cache-Control': 'no-cache' })
          .send(injectShareMetaTags(html, req));
      } catch {
        res.sendFile(path.join(distPath, 'index.html'));
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
