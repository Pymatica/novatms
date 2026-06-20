const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export function getToken(): string | null {
  return localStorage.getItem("novatms_token");
}

export function setToken(token: string, refresh: string) {
  localStorage.setItem("novatms_token", token);
  localStorage.setItem("novatms_refresh", refresh);
}

export function clearToken() {
  localStorage.removeItem("novatms_token");
  localStorage.removeItem("novatms_refresh");
}

export function getStoredUser(): { id: string; email: string; name: string; role: string } | null {
  const raw = localStorage.getItem("novatms_user");
  return raw ? JSON.parse(raw) : null;
}

export function setStoredUser(user: { id: string; email: string; name: string; role: string }) {
  localStorage.setItem("novatms_user", JSON.stringify(user));
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    signal: init.signal ?? AbortSignal.timeout(20_000),
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export const http = {
  get:   <T>(path: string)                 => request<T>(path),
  post:  <T>(path: string, body: unknown)  => request<T>(path, { method: "POST",  body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown)  => request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  del:   <T>(path: string)                 => request<T>(path, { method: "DELETE" }),
};
