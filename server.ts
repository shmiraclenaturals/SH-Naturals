import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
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

app.use(express.json({ limit: '15mb' }));

// Iframe-compatible security headers (preserve iframe embedding & Firebase OAuth popups)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});

// Serve uploaded product & site images statically before Vite middleware
app.use('/uploads', express.static(PUBLIC_UPLOADS_DIR, { maxAge: '7d' }));
app.use('/uploads', express.static(DIST_UPLOADS_DIR, { maxAge: '7d' }));

// API Health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// =========================================================================
// ADMIN AUTHENTICATION (Email + Password ONLY, No Google Login) & TEAM RBAC
// =========================================================================

app.get('/api/admin/auth/status', (req, res) => {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  const store = readAdminAuthStore();
  const claimed = Boolean(envPass || store.masterAdmin);
  res.json({
    claimed,
    envConfigured: Boolean(envPass),
    defaultEmail: claimed ? undefined : DEFAULT_ADMIN_EMAIL,
  });
});

// First-run atomic setup/claim (only allowed when no env passcode and no claimed admin yet)
app.post('/api/admin/auth/claim', (req, res) => {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  const store = readAdminAuthStore();
  if (envPass || store.masterAdmin) {
    return res.status(409).json({
      error: 'Master Admin account is already configured. Please log in with Email and Password.',
    });
  }

  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
  const rawName = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : 'Store Owner';

  if (!isValidEmailFormat(rawEmail)) {
    return res.status(400).json({ error: 'Please enter a valid Admin email address.' });
  }
  if (rawPassword.length < 6 || rawPassword.length > 128) {
    return res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
  }

  const masterAdmin: MasterAdminRecord = {
    id: `owner-${crypto.randomUUID()}`,
    name: rawName || 'Store Owner',
    email: rawEmail,
    passwordHash: hashPassword(rawPassword),
    claimedAt: Date.now(),
  };

  writeAdminAuthStore({
    ...store,
    masterAdmin,
  });

  const sessionUser: AdminSessionUser = {
    id: masterAdmin.id,
    email: masterAdmin.email,
    name: masterAdmin.name,
    role: 'owner',
  };
  const token = issueAdminToken(sessionUser);
  return res.json({ token, user: sessionUser });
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
  const totalAmountPkr = Math.max(0, Number(body.totalAmountPkr) || 0);
  const dateKey = String(body.dateKey || '').slice(0, 10);
  const items = Array.isArray(body.items) ? body.items.slice(0, 50) : [];

  if (!orderNumber || !customerName || customerPhone.length < 7 || customerAddress.length < 3 || items.length === 0) {
    return res.status(400).json({ error: 'Incomplete order fields.' });
  }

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
    items: items.map((it: any) => ({
      productId: String(it?.productId || '').slice(0, 64),
      nameEnglish: String(it?.nameEnglish || '').slice(0, 120),
      nameUrdu: String(it?.nameUrdu || '').slice(0, 120),
      pricePkr: Number(it?.pricePkr) || 0,
      quantity: Math.max(1, Math.round(Number(it?.quantity) || 1)),
      imageUrl:
        typeof it?.imageUrl === 'string' && !it.imageUrl.startsWith('data:') && !it.imageUrl.startsWith('blob:')
          ? it.imageUrl.slice(0, 500)
          : '',
    })),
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
    const serialized = JSON.stringify(state, null, 2);
    try {
      fs.mkdirSync(PUBLIC_DIR, { recursive: true });
      fs.writeFileSync(PUBLIC_STORE_CONFIG_PATH, serialized, 'utf8');
      if (fs.existsSync(DIST_DIR)) {
        fs.writeFileSync(DIST_STORE_CONFIG_PATH, serialized, 'utf8');
      }
      return res.json({ ok: true, updatedAt: state.updatedAt || Date.now() });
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
    const { messages, userLanguage, shopNumber, shopEmail, catalogContext, siteContext } = req.body;
    const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;

    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please check or select your API key in Settings > Secrets.',
        requiresBillingOrKey: true,
      });
    }

    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const primaryShopNumber = shopNumber || '0330-1285975';
    const secondaryShopNumber = '0307-4214578';
    const targetShopNumbers =
      primaryShopNumber.replace(/[^0-9]/g, '') === secondaryShopNumber.replace(/[^0-9]/g, '')
        ? `0330-1285975 & ${secondaryShopNumber}`
        : `${primaryShopNumber} & ${secondaryShopNumber}`;
    const targetShopEmail = shopEmail || 'sufinatural1@gmail.com';

    const dynamicProductsBlock =
      Array.isArray(catalogContext) && catalogContext.length > 0
        ? `\nLIVE STORE CATALOG (use these exact names, prices in PKR, stock, benefits, ingredients, and usage directions):\n${catalogContext
            .map(
              (p: any, idx: number) =>
                `${idx + 1}. ${p.nameEnglish} (${p.nameUrdu}) | Category: ${p.category} | Price: Rs. ${p.pricePkr} | In Stock: ${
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

    const dynamicSiteBlock = siteContext
      ? `\nSTORE & SERVICE POLICIES:\n- Store Name: ${siteContext.storeName || 'SH MIRACLE MART'}\n- Delivery Time: ${
          siteContext.deliveryTimeText || '2–3 Working Days Across Pakistan'
        }\n- Return / Replacement Policy: ${
          siteContext.returnPolicyText || '7-Day Easy Replacement Guarantee on Damaged Parcels'
        }\n- Payment Methods: Cash on Delivery (COD) nationwide across Pakistan, EasyPaisa, JazzCash, Bank Transfer\n- Official WhatsApp Helplines: ${targetShopNumbers}\n- Official Email: ${targetShopEmail}`
      : `\nSTORE & SERVICE POLICIES:\n- Store Name: SH MIRACLE MART (Sufi Natural Organic Soaps & SH Miracle Naturals)\n- Delivery: 2–3 working days across Pakistan via Cash on Delivery (COD)\n- Payment Methods: Cash on Delivery (COD), EasyPaisa, JazzCash, Bank Transfer\n- Return Policy: 7-Day Easy Replacement Guarantee on damaged parcels\n- Official WhatsApp Helplines: ${targetShopNumbers}\n- Official Email: ${targetShopEmail}`;

    const systemInstruction = `You are an expert AI assistant for this website. You must provide comprehensive, accurate, and helpful answers to every user inquiry regarding the site, its products, and services, functioning just like an advanced knowledge base.

WEBSITE & KNOWLEDGE BASE SCOPE (SH MIRACLE MART / SUFI NATURAL ORGANIC SOAPS):
${dynamicSiteBlock}
${dynamicProductsBlock}

WEBSITE FEATURES & SERVICES YOU CAN GUIDE USERS ON:
- Browsing & Filtering: Visitors can browse 20 Handcrafted Organic Herbal Soaps and 8 SH Miracle Care products (Shampoos, Hair Oils, Rose Water Spray, Skincare, Beauty Cream) by category or search bar.
- Interactive Skin Quiz: Recommends personalized soaps/products based on skin type and concerns.
- Side-by-Side Comparison: Visitors can compare up to 3 products at once.
- Product Detail Pages: Include benefits, key botanical ingredients, skin suitability, directions for use, customer star ratings (1–5 stars) & reviews, and Shareable product links.
- Ordering & Support: Visitors can book orders directly via the Cart/Order Checkout modal or WhatsApp (${targetShopNumbers}) with 24/7 customer support.

COMMUNICATION & ACCURACY GUIDELINES:
1. KNOWLEDGE BASE DEPTH: Answer every question thoroughly, accurately, and politely — covering ingredients, how to use, skin/hair suitability, exact PKR pricing, stock status, delivery timelines, payment methods, return policies, or website navigation. Never invent products, prices, or policies outside the store knowledge base.
2. LANGUAGE ADAPTABILITY: Respond in the exact language/script used by the visitor (English, Urdu script, Roman Urdu, etc.), maintaining warm, respectful hospitality.
3. ORDER COLLECTION & EXTRACTION: If the user explicitly asks to place an order and provides delivery details, help collect Name, Phone Number, Delivery Address & City, and Items/Quantities, and append this JSON block at the very end of your message:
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
Omit the JSON block when answering general inquiries or when complete order details have not been provided.`;

    const formattedHistory = (Array.isArray(messages) ? messages : [])
      .map((m: { sender: string; text: string }) => `${m.sender === 'user' ? 'Customer' : 'AI Assistant'}: ${m.text}`)
      .join('\n');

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
            contents: formattedHistory,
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

function injectShareMetaTags(html: string, req: express.Request): string {
  try {
    const productParam = typeof req.query.product === 'string' ? req.query.product.trim() : '';
    const slugParam = typeof req.query.slug === 'string' ? req.query.slug.trim() : '';
    const imgParam = typeof req.query.img === 'string' ? req.query.img.trim() : '';

    if (!productParam && !slugParam && !imgParam) {
      return html;
    }

    const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
    const proto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
    const origin = `${proto}://${host}`;

    const store = readPersistedStoreConfig();
    let matchedTitle = '';
    let matchedDesc = '';
    let matchedImg = '';

    if (store) {
      const allItems = [
        ...(Array.isArray(store.soapsList) ? store.soapsList : []),
        ...(Array.isArray(store.miracleList) ? store.miracleList : []),
      ];
      const numId = productParam ? parseInt(productParam, 10) : NaN;
      const found = allItems.find(
        (item: any) =>
          (!Number.isNaN(numId) && item.id === numId) ||
          (productParam && item.slug === productParam) ||
          (productParam && String(item.id) === productParam) ||
          (slugParam && item.slug === slugParam) ||
          (slugParam && String(item.id) === slugParam)
      );
      if (found) {
        matchedTitle = `${found.nameEnglish || 'Herbal Product'} (${found.nameUrdu || ''}) - Rs. ${found.pricePkr || ''}`.trim();
        matchedDesc =
          found.shortBenefitEnglish ||
          found.descriptionEnglish ||
          '100% Pure Organic Herbal Skincare & Haircare - Cash on Delivery Across Pakistan';
        if (typeof found.imageUrl === 'string' && !found.imageUrl.startsWith('data:') && !found.imageUrl.startsWith('idb:') && !found.imageUrl.startsWith('blob:')) {
          matchedImg = found.imageUrl.startsWith('/') ? `${origin}${found.imageUrl}` : found.imageUrl;
        }
      }
    }

    if (imgParam && !imgParam.startsWith('data:') && !imgParam.startsWith('idb:') && !imgParam.startsWith('blob:') && !imgParam.startsWith('javascript:')) {
      matchedImg = imgParam.startsWith('/') ? `${origin}${imgParam}` : imgParam;
    }

    let out = html;
    if (matchedTitle) {
      const safeTitle = escapeHtmlAttr(matchedTitle);
      out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
      out = out.replace(
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:title" content="${safeTitle}" />`
      );
    }
    if (matchedDesc) {
      const safeDesc = escapeHtmlAttr(matchedDesc);
      out = out.replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:description" content="${safeDesc}" />`
      );
    }
    if (matchedImg) {
      const safeImg = escapeHtmlAttr(matchedImg);
      out = out.replace(
        /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:image" content="${safeImg}" />`
      );
      out = out.replace(
        /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:image" content="${safeImg}" />`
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
      if (!req.query.product && !req.query.slug && !req.query.img) {
        return next();
      }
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

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(
      express.static(distPath, {
        index: false,
        maxAge: '1y',
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html') || filePath.endsWith('store-config.json')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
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
