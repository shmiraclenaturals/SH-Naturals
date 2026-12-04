export type OrderStatus = 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'cancelled';

export interface OrderItemRecord {
  productId: string;
  nameEnglish: string;
  nameUrdu: string;
  pricePkr: number;
  quantity: number;
  imageUrl: string;
}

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
