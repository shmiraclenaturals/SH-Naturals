import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  where,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { SoapVariant, StoreCategoryItem } from '../data/soaps';
import { MiracleProduct } from '../data/shMiracleProducts';
import { SiteConfig } from '../data/siteConfig';
import { getLockedProductImageUrl, LOCKED_BRAND_LOGO_IMAGE, LOCKED_SITE_IMAGES } from './productImages';

export interface OrderItemRecord {
  productId: string;
  nameEnglish: string;
  nameUrdu: string;
  pricePkr: number;
  quantity: number;
  imageUrl: string;
}

export type OrderStatus = 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'cancelled';

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  customerUid: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  customerCity?: string;
  customerAddress: string;
  specialInstructions?: string;
  paymentMethod: 'COD' | 'WhatsApp';
  status: OrderStatus;
  totalAmountPkr: number;
  dateKey: string;
  items: OrderItemRecord[];
  createdAt?: any;
  updatedAt?: any;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface PersistedStorePayload {
  soapsList: SoapVariant[];
  miracleList: MiracleProduct[];
  customCategories: StoreCategoryItem[];
  siteConfig: SiteConfig;
  shopNumber: string;
  shopEmail: string;
  updatedAt: number;
  updatedBy?: string;
}

export const GUEST_ORDERS_STORAGE_KEY = 'sh_miracle_guest_orders_v1';

export function loadLocalGuestOrders(): CustomerOrder[] {
  try {
    const raw = localStorage.getItem(GUEST_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalGuestOrder(order: CustomerOrder): void {
  try {
    const list = loadLocalGuestOrders();
    const filtered = list.filter((o) => o.id !== order.id && o.orderNumber !== order.orderNumber);
    localStorage.setItem(GUEST_ORDERS_STORAGE_KEY, JSON.stringify([order, ...filtered].slice(0, 200)));
  } catch {
    // ignore storage quota errors
  }
}

export function updateLocalGuestOrderStatus(orderId: string, status: OrderStatus): boolean {
  try {
    const list = loadLocalGuestOrders();
    let changed = false;
    const next = list.map((o) => {
      if (o.id === orderId || o.orderNumber === orderId) {
        changed = true;
        return { ...o, status, updatedAtMs: Date.now() };
      }
      return o;
    });
    if (changed) {
      localStorage.setItem(GUEST_ORDERS_STORAGE_KEY, JSON.stringify(next));
    }
    return changed;
  } catch {
    return false;
  }
}

export function deleteLocalGuestOrder(orderId: string): boolean {
  try {
    const list = loadLocalGuestOrders();
    const next = list.filter((o) => o.id !== orderId && o.orderNumber !== orderId);
    if (next.length !== list.length) {
      localStorage.setItem(GUEST_ORDERS_STORAGE_KEY, JSON.stringify(next));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatFirestoreDateKey(createdAt: any, fallbackDateKey?: string): string {
  try {
    if (createdAt && typeof createdAt.toDate === 'function') {
      const dt: Date = createdAt.toDate();
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    if (typeof createdAt === 'number' && createdAt > 0) {
      const dt = new Date(createdAt);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  } catch {
    // ignore
  }
  return fallbackDateKey || getTodayDateKey();
}

export function formatFirestoreDateTime(createdAt: any, createdAtMs?: number): string {
  try {
    const dt =
      createdAt && typeof createdAt.toDate === 'function'
        ? (createdAt.toDate() as Date)
        : typeof createdAtMs === 'number' && createdAtMs > 0
        ? new Date(createdAtMs)
        : null;
    if (dt) {
      return dt.toLocaleString('en-PK', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  } catch {
    // ignore
  }
  return 'Just now';
}

// Ensure oversized inline data:image/ URLs are uploaded to /uploads/ or kept safely within Firestore limits
async function ensureFirestoreSafeUrl(
  rawUrl?: string,
  fallbackUrl?: string,
  keyHint = 'img',
  adminToken?: string
): Promise<string> {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed || trimmed.startsWith('blob:') || trimmed.startsWith('idb://')) {
    return fallbackUrl || '';
  }
  if (trimmed.startsWith('data:image/')) {
    if (trimmed.length < 18000) {
      return trimmed;
    }
    if (adminToken && adminToken !== 'firebase-static') {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        };
        const res = await fetch('/api/upload-image', {
          method: 'POST',
          headers,
          body: JSON.stringify({ dataUrl: trimmed, key: keyHint }),
        });
        const isJson = (res.headers.get('content-type') || '').toLowerCase().includes('application/json');
        if (res.ok && isJson) {
          const json = await res.json();
          if (json?.url && !String(json.url).startsWith('data:')) {
            return String(json.url);
          }
        }
      } catch {
        // fall through cleanly
      }
    }
    if (trimmed.length < 90000) {
      return trimmed;
    }
    return fallbackUrl || '';
  }
  return trimmed;
}

export async function syncUserProfileToFirestore(user: User): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  const path = `users/${user.uid}`;
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        uid: user.uid,
        displayName: (user.displayName || 'Customer').slice(0, 100),
        email: (user.email || '').slice(0, 120),
        photoURL: (user.photoURL || '').slice(0, 500),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveStoreStateToFirestore(
  payload: PersistedStorePayload,
  adminToken?: string
): Promise<void> {
  const user = auth.currentUser;
  const isPasswordAuth = user?.providerData?.some((p) => p.providerId === 'password') ?? false;
  if (!user || !user.emailVerified || !isPasswordAuth) return;

  const safeSoaps = await Promise.all(
    (payload.soapsList || []).slice(0, 200).map(async (s) => {
      const locked = getLockedProductImageUrl(s.slug) || getLockedProductImageUrl(s.id);
      const safeImg = await ensureFirestoreSafeUrl(s.imageUrl, locked, `prod_${s.slug || s.id}`, adminToken);
      return {
        ...s,
        imageUrl: safeImg || s.imageUrl || '',
      };
    })
  );

  const safeMiracles = await Promise.all(
    (payload.miracleList || []).slice(0, 100).map(async (m) => {
      const locked = getLockedProductImageUrl(m.id);
      const safeImg = await ensureFirestoreSafeUrl(m.imageUrl, locked, `prod_${m.id}`, adminToken);
      return {
        ...m,
        imageUrl: safeImg || m.imageUrl || '',
      };
    })
  );

  const safeSite: SiteConfig = {
    ...payload.siteConfig,
    logoImageUrl: await ensureFirestoreSafeUrl(
      payload.siteConfig.logoImageUrl,
      LOCKED_BRAND_LOGO_IMAGE,
      'site_logo',
      adminToken
    ),
    heroBgImageUrl: await ensureFirestoreSafeUrl(
      payload.siteConfig.heroBgImageUrl,
      LOCKED_SITE_IMAGES.heroBgImageUrl,
      'site_hero',
      adminToken
    ),
    topRightPromo: {
      ...payload.siteConfig.topRightPromo,
      imageUrl: await ensureFirestoreSafeUrl(
        payload.siteConfig.topRightPromo?.imageUrl,
        LOCKED_SITE_IMAGES.topRightPromoImageUrl,
        'site_top_promo',
        adminToken
      ),
    },
    bottomRightPromo: {
      ...payload.siteConfig.bottomRightPromo,
      imageUrl: await ensureFirestoreSafeUrl(
        payload.siteConfig.bottomRightPromo?.imageUrl,
        LOCKED_SITE_IMAGES.bottomRightPromoImageUrl,
        'site_bottom_promo',
        adminToken
      ),
    },
  };

  const docPath = 'store/public';
  try {
    await setDoc(doc(db, 'store', 'public'), {
      soapsList: safeSoaps,
      miracleList: safeMiracles,
      customCategories: (payload.customCategories || []).slice(0, 60),
      siteConfig: safeSite,
      shopNumber: String(payload.shopNumber || '03301285975').slice(0, 30),
      shopEmail: String(payload.shopEmail || 'sufinatural1@gmail.com').slice(0, 120),
      updatedAt: Number(payload.updatedAt || Date.now()),
      updatedBy: user.uid,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

export async function fetchStoreStateFromFirestore(): Promise<PersistedStorePayload | null> {
  try {
    const snap = await getDoc(doc(db, 'store', 'public'));
    if (!snap.exists()) return null;
    return snap.data() as PersistedStorePayload;
  } catch {
    return null;
  }
}

export function subscribeToStoreState(
  onData: (state: PersistedStorePayload) => void
): Unsubscribe {
  const docRef = doc(db, 'store', 'public');
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as PersistedStorePayload);
      }
    },
    (err) => {
      console.warn('Store subscription skipped:', err?.message);
    }
  );
}

export async function placeOrderInFirestore(input: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerCity?: string;
  customerAddress: string;
  specialInstructions?: string;
  paymentMethod: 'COD' | 'WhatsApp';
  totalAmountPkr: number;
  items: OrderItemRecord[];
}): Promise<string> {
  const user = auth.currentUser;
  const isVerifiedGoogleUser = Boolean(user && user.emailVerified);

  const orderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const cleanItems = input.items.slice(0, 50).map((it) => ({
    productId: String(it.productId).slice(0, 64),
    nameEnglish: String(it.nameEnglish).slice(0, 120),
    nameUrdu: String(it.nameUrdu).slice(0, 120),
    pricePkr: Number(it.pricePkr) || 0,
    quantity: Math.max(1, Math.round(Number(it.quantity) || 1)),
    imageUrl:
      typeof it.imageUrl === 'string' && !it.imageUrl.startsWith('data:') && !it.imageUrl.startsWith('blob:')
        ? it.imageUrl.slice(0, 500)
        : '',
  }));

  const nowMs = Date.now();
  const docData: Record<string, any> = {
    orderNumber: String(input.orderNumber).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32),
    customerUid: isVerifiedGoogleUser ? user!.uid : 'guest',
    customerEmail: isVerifiedGoogleUser ? (user!.email || '').slice(0, 120) : '',
    customerName: input.customerName.trim().slice(0, 100),
    customerPhone: input.customerPhone.trim().slice(0, 30),
    customerAddress: input.customerAddress.trim().slice(0, 300),
    paymentMethod: input.paymentMethod,
    status: 'pending',
    totalAmountPkr: Math.max(0, Number(input.totalAmountPkr) || 0),
    dateKey: getTodayDateKey(),
    items: cleanItems,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.customerCity?.trim()) {
    docData.customerCity = input.customerCity.trim().slice(0, 80);
  }
  if (input.specialInstructions?.trim()) {
    docData.specialInstructions = input.specialInstructions.trim().slice(0, 300);
  }

  let firestoreOk = false;
  if (isVerifiedGoogleUser) {
    try {
      await setDoc(doc(db, 'orders', orderId), docData);
      firestoreOk = true;
    } catch (err) {
      console.warn('Firestore order write warning:', err instanceof Error ? err.message : err);
    }
  }

  let serverOk = false;
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (isVerifiedGoogleUser && user) {
      const idToken = await user.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    }
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        id: orderId,
        ...docData,
      }),
    });
    const isJson = (res.headers.get('content-type') || '').toLowerCase().includes('application/json');
    serverOk = res.ok && isJson;
  } catch {
    // ignore if offline or static CDN
  }

  if (!firestoreOk && !serverOk) {
    saveLocalGuestOrder({
      id: orderId,
      orderNumber: docData.orderNumber,
      customerUid: docData.customerUid,
      customerEmail: docData.customerEmail,
      customerName: docData.customerName,
      customerPhone: docData.customerPhone,
      customerCity: docData.customerCity,
      customerAddress: docData.customerAddress,
      specialInstructions: docData.specialInstructions,
      paymentMethod: input.paymentMethod,
      status: 'pending',
      totalAmountPkr: docData.totalAmountPkr,
      dateKey: docData.dateKey,
      items: cleanItems,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    });
  }
  return orderId;
}

export function subscribeToAllOrders(
  onOrders: (orders: CustomerOrder[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list: CustomerOrder[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CustomerOrder, 'id'>),
      }));
      onOrders(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      } catch (wrapped: any) {
        if (onError) onError(wrapped);
      }
    }
  );
}

export function subscribeToMyOrders(
  uid: string,
  onOrders: (orders: CustomerOrder[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'orders'),
    where('customerUid', '==', uid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CustomerOrder[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CustomerOrder, 'id'>),
      }));
      onOrders(list);
    },
    (error) => {
      console.warn('My orders listener warning:', error?.message);
    }
  );
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteOrderInFirestore(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
