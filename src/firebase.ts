import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  setDoc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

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
  const isPasswordAuth = user.providerData?.some((p) => p.providerId === 'password') ?? false;
  return (
    isPasswordAuth &&
    user.emailVerified === true &&
    (user.email || '').trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL
  );
}

export async function verifyAdminAccess(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  // Strictly block Google OAuth or any non-password provider from Admin Panel access
  const isPasswordAuth = user.providerData?.some((p) => p.providerId === 'password') ?? false;
  if (!isPasswordAuth) return false;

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

export async function signInCustomerWithGoogle(): Promise<User> {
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

export async function sendAdminVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function signOutFirebaseUser(): Promise<void> {
  await signOut(auth);
}

export async function createTeamMemberInFirebaseOptional(
  email: string,
  password: string,
  role: 'manager' | 'viewer'
): Promise<void> {
  try {
    const { initializeApp: initSecondaryApp, getApps, deleteApp } = await import('firebase/app');
    const { getAuth: getSecAuth, createUserWithEmailAndPassword, signOut: signOutSec } = await import('firebase/auth');
    const existing = getApps().find((a) => a.name === 'TeamInviteWorker');
    const workerApp = existing || initSecondaryApp(firebaseConfig, 'TeamInviteWorker');
    try {
      const workerAuth = getSecAuth(workerApp);
      const cred = await createUserWithEmailAndPassword(workerAuth, email.trim(), password);
      if (cred.user?.uid && auth.currentUser) {
        await setDoc(doc(db, 'admins', cred.user.uid), {
          email: email.trim().toLowerCase(),
          role,
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
      await signOutSec(workerAuth).catch(() => {});
    } finally {
      await deleteApp(workerApp).catch(() => {});
    }
  } catch {
    // Email/Password may not be enabled in Firebase Console yet; server scrypt auth still handles team invites
  }
}
