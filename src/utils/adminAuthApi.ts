import type { CustomerOrder, OrderStatus } from './firebaseStore';
import { getApiUrl } from './apiBase';

export type AdminRole = 'owner' | 'manager' | 'viewer';

export interface AdminSessionUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}

export interface TeamMemberInfo {
  id: string;
  name: string;
  email: string;
  role: 'manager' | 'viewer';
  createdAt: number;
  createdBy: string;
}

export interface AdminAuthStatus {
  claimed: boolean;
  envConfigured: boolean;
  defaultEmail?: string;
  staticMode?: boolean;
}

export class BackendUnavailableError extends Error {
  status: number;
  constructor(status = 404, message = 'Server API is unavailable in static hosting mode') {
    super(message);
    this.name = 'BackendUnavailableError';
    this.status = status;
  }
}

export function isBackendUnavailableError(err: unknown): boolean {
  if (err instanceof BackendUnavailableError) return true;
  if (err instanceof TypeError) return true;
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('(404)') ||
    msg.includes('Failed to fetch') ||
    msg.includes('NetworkError')
  );
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const isJson = contentType.includes('application/json');

  if (res.status === 404 || res.status === 405 || res.status === 502 || res.status === 503 || !isJson) {
    throw new BackendUnavailableError(
      res.status || 404,
      `Backend API route unavailable (${res.status})`
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as any)?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function getAdminAuthStatus(): Promise<AdminAuthStatus> {
  try {
    const res = await fetch(getApiUrl('/api/admin/auth/status'), { cache: 'no-store' });
    return await parseJsonResponse<AdminAuthStatus>(res);
  } catch (err) {
    if (isBackendUnavailableError(err)) {
      return {
        claimed: true,
        envConfigured: false,
        defaultEmail: 'alijang6629@gmail.com',
        staticMode: true,
      };
    }
    throw err;
  }
}

export async function claimMasterAdmin(
  email: string,
  password: string,
  name = 'Store Owner'
): Promise<{ token: string; user: AdminSessionUser }> {
  const res = await fetch(getApiUrl('/api/admin/auth/claim'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name }),
  });
  return parseJsonResponse<{ token: string; user: AdminSessionUser }>(res);
}

export async function loginAdminWithCredentials(
  email: string,
  password: string
): Promise<{ token: string; user: AdminSessionUser }> {
  const res = await fetch(getApiUrl('/api/admin/auth/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return parseJsonResponse<{ token: string; user: AdminSessionUser }>(res);
}

export async function exchangeFirebaseTokenForAdminSession(
  idToken: string
): Promise<{ token: string; user: AdminSessionUser }> {
  const res = await fetch(getApiUrl('/api/admin/auth/firebase-exchange'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  return parseJsonResponse<{ token: string; user: AdminSessionUser }>(res);
}

export async function updateOwnerCredentials(
  token: string,
  payload: { currentPassword: string; newEmail?: string; newPassword?: string }
): Promise<{ ok: boolean; token: string; user: AdminSessionUser }> {
  const res = await fetch(getApiUrl('/api/admin/auth/update-owner'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ ok: boolean; token: string; user: AdminSessionUser }>(res);
}

export async function fetchTeamMembers(token: string): Promise<{
  owner: { email: string; name: string; role: 'owner'; envLocked: boolean };
  members: TeamMemberInfo[];
}> {
  const res = await fetch(getApiUrl('/api/admin/team'), {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return parseJsonResponse(res);
}

export async function inviteTeamMember(
  token: string,
  payload: { name: string; email: string; password: string; role: 'manager' | 'viewer' }
): Promise<{ member: TeamMemberInfo }> {
  const res = await fetch(getApiUrl('/api/admin/team'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ member: TeamMemberInfo }>(res);
}

export async function updateTeamMember(
  token: string,
  memberId: string,
  payload: { role?: 'manager' | 'viewer'; name?: string; password?: string }
): Promise<{ member: TeamMemberInfo }> {
  const res = await fetch(getApiUrl(`/api/admin/team/${encodeURIComponent(memberId)}`), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ member: TeamMemberInfo }>(res);
}

export async function deleteTeamMember(token: string, memberId: string): Promise<void> {
  const res = await fetch(getApiUrl(`/api/admin/team/${encodeURIComponent(memberId)}`), {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonResponse(res);
}

export async function fetchServerOrders(token: string): Promise<CustomerOrder[]> {
  if (!token || token === 'firebase-static') return [];
  const res = await fetch(getApiUrl('/api/admin/orders'), {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = await parseJsonResponse<{ orders: CustomerOrder[] }>(res);
  return Array.isArray(data.orders) ? data.orders : [];
}

export async function updateServerOrderStatus(
  token: string,
  orderId: string,
  status: OrderStatus
): Promise<void> {
  if (!token || token === 'firebase-static') return;
  const res = await fetch(getApiUrl(`/api/admin/orders/${encodeURIComponent(orderId)}`), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });
  await parseJsonResponse(res);
}

export async function deleteServerOrder(token: string, orderId: string): Promise<void> {
  if (!token || token === 'firebase-static') return;
  const res = await fetch(getApiUrl(`/api/admin/orders/${encodeURIComponent(orderId)}`), {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonResponse(res);
}
