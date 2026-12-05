// Thin fetch wrapper for the gateway. One place that knows the base URL, turns
// non-2xx responses into a typed error (surfacing FastAPI's `detail`), and
// parses JSON — every endpoint module builds on this.
//
// Every call sends the session cookie (`credentials: "include"`): the gateway
// is on another origin (api.lookbyb.co.uk; localhost:8000 in development) and
// gates every route on it. A 401 means the session is gone, and App.tsx sends
// the user back to the sign-in page.

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiGet<T>(
  path: string,
  params?: URLSearchParams,
  signal?: AbortSignal,
): Promise<T> {
  const query = params && [...params.keys()].length ? `?${params.toString()}` : "";
  return apiFetch<T>(`${path}${query}`, { method: "GET", signal });
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function apiFetch<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: { Accept: "application/json", ...init.headers },
  });

  if (!res.ok) {
    // FastAPI returns `{ "detail": ... }` on 422/4xx; fall back to the status text.
    let detail: unknown = res.statusText;
    try {
      detail = (await res.json())?.detail ?? res.statusText;
    } catch {
      /* body was not JSON */
    }
    const message = typeof detail === "string" ? detail : JSON.stringify(detail);
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
