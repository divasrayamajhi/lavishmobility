import type { AdminSessionUser } from '../types/cms';

export interface AuthStatus {
  needsSetup: boolean;
  envAdminConfigured: boolean;
}

// Bearer token is stored strictly in JS memory (never in localStorage or sessionStorage).
let activeToken: string | null = null;
let currentAdminUser: AdminSessionUser | null = null;

type AuthListener = (user: AdminSessionUser | null) => void;
const listeners = new Set<AuthListener>();

function notifyListeners(): void {
  for (const listener of listeners) {
    listener(currentAdminUser);
  }
}

export function subscribeAdminAuth(listener: AuthListener): () => void {
  listeners.add(listener);
  listener(currentAdminUser);
  return () => {
    listeners.delete(listener);
  };
}

export function getCurrentAdminUser(): AdminSessionUser | null {
  return currentAdminUser;
}

export function getAuthHeaders(): Record<string, string> {
  if (!activeToken) return {};
  return { Authorization: `Bearer ${activeToken}` };
}

export function clearAdminSession(): void {
  activeToken = null;
  currentAdminUser = null;
  notifyListeners();
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    if (res.status === 401 && activeToken) {
      clearAdminSession();
    }
    throw new Error(payload.error || `Request failed (${res.status})`);
  }
  return payload;
}

export async function fetchAuthStatus(): Promise<AuthStatus> {
  const res = await fetch('/api/auth/status', {
    headers: { Accept: 'application/json' },
  });
  return parseJsonResponse<AuthStatus>(res);
}

export async function setupFirstAdmin(input: {
  email: string;
  displayName: string;
  password: string;
}): Promise<AdminSessionUser> {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await parseJsonResponse<{ token: string; user: AdminSessionUser }>(res);
  activeToken = data.token;
  currentAdminUser = data.user;
  notifyListeners();
  return data.user;
}

export async function loginAdmin(email: string, password: string): Promise<AdminSessionUser> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await parseJsonResponse<{ token: string; user: AdminSessionUser }>(res);
  activeToken = data.token;
  currentAdminUser = data.user;
  notifyListeners();
  return data.user;
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const res = await fetch('/api/auth/change-password', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  await parseJsonResponse<{ ok: boolean }>(res);
}

export function logoutAdmin(): void {
  clearAdminSession();
}
