// Sign-in and Approvals endpoints (gateway/app/routers/auth.py and admin.py).

import { ApiError, apiGet, apiPost } from "./client";

/** The signed-in user. Rejected/revoked users are reported as "pending". */
export interface Me {
  email: string;
  name: string | null;
  picture_url: string | null;
  status: "approved" | "pending";
  role: "user" | "admin";
}

export type UserStatus = "pending" | "approved" | "rejected" | "revoked";
export type UserAction = "approve" | "reject" | "revoke";

/** A user as the Approvals page sees them (real status). */
export interface AdminUser {
  id: number;
  email: string;
  name: string | null;
  picture_url: string | null;
  status: UserStatus;
  role: "user" | "admin";
  created_at: string;
  last_login_at: string | null;
  status_changed_at: string | null;
  status_changed_by: number | null;
}

/** The current user, or null when signed out (no or expired session). */
export async function fetchMe(signal?: AbortSignal): Promise<Me | null> {
  try {
    return await apiGet<Me>("/auth/me", undefined, signal);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null;
    throw err;
  }
}

/** Exchange the Google button's ID token for our session cookie. */
export function signInWithGoogle(credential: string): Promise<Me> {
  return apiPost<Me>("/auth/google", { credential });
}

export function logout(): Promise<void> {
  return apiPost<void>("/auth/logout");
}

export function fetchUsers(signal?: AbortSignal): Promise<AdminUser[]> {
  return apiGet<AdminUser[]>("/admin/users", undefined, signal);
}

export function applyUserAction(id: number, action: UserAction): Promise<AdminUser> {
  return apiPost<AdminUser>(`/admin/users/${id}/${action}`);
}
