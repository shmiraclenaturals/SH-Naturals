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
  query,
  where,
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

async function ensureAdminDocInFirestore(
  uid: string,
  cleanEmail: string,
  role: 'manager' | 'viewer'
): Promise<void> {
  if (!uid || !auth.currentUser) {
    throw new Error('ایڈمن سیشن فعال نہیں ہے۔ براہ کرم دوبارہ لاگ ان کریں۔');
  }
  await auth.currentUser.getIdToken(true).catch(() => {});
  const adminRef = doc(db, 'admins', uid);
  const existingSnap = await getDoc(adminRef);
  if (existingSnap.exists()) {
    await updateDoc(adminRef, { role });
  } else {
    await setDoc(adminRef, {
      email: cleanEmail,
      role,
      createdAt: serverTimestamp(),
    });
  }
}

export async function createTeamMemberInFirebaseOptional(
  email: string,
  password: string,
  role: 'manager' | 'viewer',
  options?: { strict?: boolean }
): Promise<{
  uid?: string;
  created: boolean;
  linkedExisting?: boolean;
  passwordResetSent?: boolean;
  errorMessage?: string;
}> {
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail === AUTHORIZED_ADMIN_EMAIL) {
    const msg = `یہ ای میل (${AUTHORIZED_ADMIN_EMAIL}) پہلے سے اسٹور اونر کا ہے؛ ٹیم ممبر کے لیے کوئی دوسرا ای میل استعمال کریں۔`;
    if (options?.strict) throw new Error(msg);
    return { created: false, errorMessage: msg };
  }

  const apiKey = String(firebaseConfig.apiKey || '').trim();
  if (!apiKey) {
    const msg = 'Firebase API key موجود نہیں ہے۔';
    if (options?.strict) throw new Error(msg);
    return { created: false, errorMessage: msg };
  }

  try {
    // 1. Create member account via Identity Toolkit REST without touching the current Owner auth session
    const signUpRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          returnSecureToken: true,
        }),
      }
    );
    const signUpData: any = await signUpRes.json().catch(() => ({}));

    if (signUpRes.ok && signUpData?.localId) {
      const uid = String(signUpData.localId);
      const memberIdToken = String(signUpData.idToken || '');

      if (auth.currentUser) {
        await ensureAdminDocInFirestore(uid, cleanEmail, role);
      }

      if (memberIdToken) {
        await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              requestType: 'VERIFY_EMAIL',
              idToken: memberIdToken,
            }),
          }
        ).catch(() => {});
      }

      return { uid, created: true };
    }

    const fbErrorCode = String(signUpData?.error?.message || '');

    // 2. If email already exists in Firebase Auth, try matching password OR linking existing verified customer profile
    if (fbErrorCode.includes('EMAIL_EXISTS')) {
      const signInRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleanEmail,
            password,
            returnSecureToken: true,
          }),
        }
      );
      const signInData: any = await signInRes.json().catch(() => ({}));

      if (signInRes.ok && signInData?.localId) {
        const uid = String(signInData.localId);
        if (auth.currentUser) {
          await ensureAdminDocInFirestore(uid, cleanEmail, role);
        }
        if (signInData?.idToken) {
          await fetch(
            `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                requestType: 'VERIFY_EMAIL',
                idToken: String(signInData.idToken),
              }),
            }
          ).catch(() => {});
        }
        return { uid, created: true, linkedExisting: true };
      }

      // Check if user already exists in /users collection (e.g. previously signed in with Google)
      if (auth.currentUser) {
        let matchedUid: string | null = null;
        try {
          const q = query(collection(db, 'users'), where('email', '==', cleanEmail));
          const qSnap = await getDocs(q);
          if (!qSnap.empty) {
            matchedUid = qSnap.docs[0].id;
          } else {
            const allUsersSnap = await getDocs(collection(db, 'users'));
            const hit = allUsersSnap.docs.find(
              (d) => String(d.data()?.email || '').trim().toLowerCase() === cleanEmail
            );
            if (hit) matchedUid = hit.id;
          }
        } catch {
          matchedUid = null;
        }

        if (matchedUid) {
          await ensureAdminDocInFirestore(matchedUid, cleanEmail, role);
          let passwordResetSent = false;
          try {
            await sendPasswordResetEmail(auth, cleanEmail);
            passwordResetSent = true;
          } catch {
            passwordResetSent = false;
          }
          return { uid: matchedUid, created: true, linkedExisting: true, passwordResetSent };
        }
      }

      const msg =
        'یہ ای میل پہلے سے رجسٹرڈ ہے اور اس کا پرانا پاسورڈ مختلف ہے۔ براہ کرم اس اکاؤنٹ کا صحیح پاسورڈ درج کریں یا نیا ای میل استعمال کریں۔';
      if (options?.strict) throw new Error(msg);
      return { created: false, errorMessage: msg };
    }

    if (fbErrorCode.includes('OPERATION_NOT_ALLOWED')) {
      const msg =
        'Firebase Console میں Email/Password لاگ ان فعال نہیں ہے۔ براہ کرم Authentication > Sign-in method میں Email/Password آن کریں۔';
      if (options?.strict) throw new Error(msg);
      return { created: false, errorMessage: msg };
    }

    if (fbErrorCode.includes('WEAK_PASSWORD')) {
      const msg = 'پاسورڈ کم از کم 6 حروف کا ہونا ضروری ہے۔';
      if (options?.strict) throw new Error(msg);
      return { created: false, errorMessage: msg };
    }

    if (fbErrorCode.includes('INVALID_EMAIL')) {
      const msg = 'براہ کرم درست ای میل ایڈریس درج کریں۔';
      if (options?.strict) throw new Error(msg);
      return { created: false, errorMessage: msg };
    }

    const fallbackMsg = fbErrorCode
      ? `ممبر اکاؤنٹ بنانے میں مسئلہ آیا (${fbErrorCode})۔`
      : 'ممبر اکاؤنٹ بنانے میں مسئلہ آیا۔ براہ کرم دوبارہ کوشش کریں۔';
    if (options?.strict) throw new Error(fallbackMsg);
    return { created: false, errorMessage: fallbackMsg };
  } catch (err: any) {
    const rawMsg = String(err?.message || '');
    const friendly =
      rawMsg.includes('Missing or insufficient permissions') || rawMsg.includes('permission-denied')
        ? 'Firestore اجازت (Permission) مسترد ہوئی۔ براہ کرم اونر Gmail (alijang6629@gmail.com) سے دوبارہ لاگ ان کر کے کوشش کریں۔'
        : rawMsg || 'ممبر اکاؤنٹ بنانے میں مسئلہ آیا۔';
    if (options?.strict) throw new Error(friendly);
    return { created: false, errorMessage: friendly };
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
