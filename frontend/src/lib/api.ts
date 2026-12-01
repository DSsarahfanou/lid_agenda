import type { AuthPayload } from "./types";

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    errors: Record<string, string[]> = {},
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
  }

  firstError(field?: string): string | null {
    if (field && this.errors[field]?.length) return this.errors[field][0];
    const first = Object.values(this.errors)[0];
    return first?.[0] ?? null;
  }
}

async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");

  const response = await fetch(url, { ...init, headers, cache: "no-store" });

  if (response.status === 401 && typeof window !== "undefined") {
    window.location.href = "/login";
    throw new ApiError("Session expirée.", 401);
  }

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.text();

  if (!response.ok) {
    const body = payload as { message?: string; errors?: Record<string, string[]> } | null;
    throw new ApiError(
      body?.message ?? "Une erreur est survenue.",
      response.status,
      body?.errors ?? {},
    );
  }

  return payload as T;
}

export function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const clean = path.replace(/^\//, "");
  return request<T>(`/api/proxy/${clean}`, init);
}

export function login(body: {
  email: string;
  password: string;
}): Promise<AuthPayload> {
  return request<AuthPayload>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function register(body: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  timezone: string;
}): Promise<AuthPayload> {
  return request<AuthPayload>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function logout(): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
}

export function currentTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Porto-Novo";
  } catch {
    return "Africa/Porto-Novo";
  }
}

export function download(path: string): void {
  const clean = path.replace(/^\//, "");
  window.location.href = `/api/proxy/${clean}`;
}
