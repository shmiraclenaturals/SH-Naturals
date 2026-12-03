import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  setDoc,
  getDoc,
  getDocs,
  collection,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { AdminRole, TeamMemberInfo } from './utils/adminAuthApi';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const AUTHORIZED_ADMIN_EMAIL = 'alijang6629@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.warn('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate Firestore connection on startup
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Please check your Firebase configuration (client is offline).');
      return false;
    }
    return true;
  }
}

testConnection();

export function isBootstrappedAdminUser(user: User | null): boolean {
  if (!user) return false;
  const hasAllowedProvider =
    user.providerData?.some((p) => p.providerId === 'password' || p.providerId === 'google.com') ?? false;
  return (
    hasAllowedProvider &&
    user.emailVerified === true &&
    (user.email || '').trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL
  );
}

export async function verifyAdminAccess(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  const isPasswordAuth = user.providerData?.some((p) => p.providerId === 'password') ?? false;
  const isBootstrappedOwner = isBootstrappedAdminUser(user);

  // Strictly block arbitrary Google accounts from Admin Panel; only verified bootstrapped owner OR password team members pass
  if (!isPasswordAuth && !isBootstrappedOwner) return false;

  // Refresh JWT so Firestore security rules immediately see email_verified == true
  await user.getIdToken(true).catch(() => {});

  if (isBootstrappedAdminUser(user)) {
    try {
      const adminRef = doc(db, 'admins', user.uid);
      const snap = await getDoc(adminRef);
      if (!snap.exists()) {
        await setDoc(adminRef, {
          email: user.email || AUTHORIZED_ADMIN_EMAIL,
          role: 'owner',
          createdAt: serverTimestamp(),
        });
      }
    } catch {
      // Bootstrapped email rule still authorizes access
    }
    return true;
  }
  try {
    const adminRef = doc(db, 'admins', user.uid);
    const snap = await getDoc(adminRef);
    return snap.exists();
  } catch {
    return false;
  }
}

export async function getAdminRoleFromFirestore(uid: string, email: string): Promise<AdminRole> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    if (snap.exists()) {
      const role = snap.data()?.role;
      if (role === 'owner' || role === 'manager' || role === 'viewer') return role;
      if (role === 'admin') return 'owner';
    }
  } catch {
    // Fallback to bootstrapped check
  }
  if ((email || '').trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL) {
    return 'owner';
  }
  return 'viewer';
}

export async function signInCustomerWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInOwnerWithGooglePopup(): Promise<User> {
  googleProvider.setCustomParameters({
    prompt: 'select_account',
    login_hint: AUTHORIZED_ADMIN_EMAIL,
  });
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInAdminWithEmailPassword(
  email: string,
  password: string
): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function createAdminWithEmailPassword(
  email: string,
  password: string
): Promise<User> {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function sendAdminVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function sendAdminPasswordResetEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function signOutFirebaseUser(): Promise<void> {
  await signOut(auth);
}

export async function createTeamMemberInFirebaseOptional(
  email: string,
  password: string,
  role: 'manager' | 'viewer'
): Promise<{ uid?: string; created: boolean }> {
  try {
    const { initializeApp: initSecondaryApp, getApps, deleteApp } = await import('firebase/app');
    const { getAuth: getSecAuth, createUserWithEmailAndPassword: createSecUser, signOut: signOutSec } = await import('firebase/auth');
    const existing = getApps().find((a) => a.name === 'TeamInviteWorker');
    const workerApp = existing || initSecondaryApp(firebaseConfig, 'TeamInviteWorker');
    try {
      const workerAuth = getSecAuth(workerApp);
      const cred = await createSecUser(workerAuth, email.trim(), password);
      const uid = cred.user?.uid;
      if (uid && auth.currentUser) {
        await setDoc(doc(db, 'admins', uid), {
          email: email.trim().toLowerCase(),
          role,
          createdAt: serverTimestamp(),
        }).catch(() => {});
        await sendEmailVerification(cred.user).catch(() => {});
      }
      await signOutSec(workerAuth).catch(() => {});
      return { uid, created: Boolean(uid) };
    } finally {
      await deleteApp(workerApp).catch(() => {});
    }
  } catch {
    return { created: false };
  }
}

export async function listTeamMembersFromFirestore(): Promise<{
  owner: { email: string; name: string; role: 'owner'; envLocked: boolean };
  members: TeamMemberInfo[];
}> {
  const ownerEmail = auth.currentUser?.email || AUTHORIZED_ADMIN_EMAIL;
  const members: TeamMemberInfo[] = [];
  try {
    const snap = await getDocs(collection(db, 'admins'));
    snap.docs.forEach((d) => {
      const data = d.data() as { email?: string; role?: string; createdAt?: any };
      const r = data.role;
      const e = (data.email || '').trim();
      if (r === 'manager' || r === 'viewer') {
        const createdMs =
          typeof data.createdAt?.toMillis === 'function' ? data.createdAt.toMillis() : Date.now();
        members.push({
          id: d.id,
          name: e.split('@')[0] || 'Team Member',
          email: e,
          role: r,
          createdAt: createdMs,
          createdBy: ownerEmail,
        });
      }
    });
  } catch {
    // ignore if offline or viewer
  }
  return {
    owner: {
      email: ownerEmail,
      name: auth.currentUser?.displayName || 'Store Owner',
      role: 'owner',
      envLocked: true,
    },
    members,
  };
}

export async function updateAdminMemberRoleInFirestore(
  uid: string,
  role: 'manager' | 'viewer'
): Promise<void> {
  await updateDoc(doc(db, 'admins', uid), { role });
}

export async function deleteAdminMemberInFirestore(uid: string): Promise<void> {
  await deleteDoc(doc(db, 'admins', uid));
}
