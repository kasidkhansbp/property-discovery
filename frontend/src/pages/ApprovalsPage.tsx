// Approvals (admin only): everyone who has signed in, with Approve / Reject /
// Revoke. Pending requests come first. A change takes effect on that user's
// very next request; the gateway checks status on every call.

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  applyUserAction,
  fetchUsers,
  type AdminUser,
  type UserAction,
  type UserStatus,
} from "../api/auth";
import { ApiError } from "../api/client";
import { useMe } from "../hooks/useMe";

const USERS_KEY = ["admin-users"] as const;

/**
 * How many sign-ins are waiting for approval, for the red badge on the nav's
 * Approvals tab (admins only). Shares the Approvals page's query, so the badge
 * drops the moment a request is approved or rejected there; it also re-checks
 * every minute and when you come back to the tab, to catch new requests.
 */
export function usePendingApprovals(enabled: boolean) {
  const users = useQuery({
    queryKey: USERS_KEY,
    queryFn: ({ signal }) => fetchUsers(signal),
    enabled,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
  return users.data?.filter((u) => u.status === "pending").length ?? 0;
}

const FILTERS: { value: UserStatus | "all"; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "revoked", label: "Revoked" },
  { value: "all", label: "All" },
];

// The actions each status allows (mirrors TRANSITIONS in users_repo.py).
const ACTIONS: Record<UserStatus, UserAction[]> = {
  pending: ["approve", "reject"],
  approved: ["revoke"],
  rejected: ["approve"],
  revoked: ["approve"],
};

const ACTION_LABEL: Record<UserAction, string> = {
  approve: "Approve",
  reject: "Reject",
  revoke: "Revoke",
};

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function fmt(ts: string | null) {
  return ts ? dateFmt.format(new Date(ts)) : "-";
}

export function ApprovalsPage() {
  const client = useQueryClient();
  const me = useMe().data;
  const [filter, setFilter] = useState<UserStatus | "all">("pending");
  const users = useQuery({
    queryKey: USERS_KEY,
    queryFn: ({ signal }) => fetchUsers(signal),
    refetchOnWindowFocus: true, // pick up new requests when you come back
  });

  const action = useMutation({
    mutationFn: ({ id, act }: { id: number; act: UserAction }) => applyUserAction(id, act),
    onSuccess: (updated) =>
      client.setQueryData<AdminUser[]>(USERS_KEY, (old) =>
        old?.map((u) => (u.id === updated.id ? updated : u)),
      ),
  });

  const all = users.data ?? [];
  const counts = Object.fromEntries(
    FILTERS.map((f) => [
      f.value,
      f.value === "all" ? all.length : all.filter((u) => u.status === f.value).length,
    ]),
  );
  const shown = filter === "all" ? all : all.filter((u) => u.status === filter);

  return (
    <div className="dashboard">
      <header className="dashboard__header">
        <div>
          <h1>Approvals</h1>
          <p className="dashboard__subtitle">
            Everyone who has signed in with Google. Approved users can use the site;
            rejected and revoked users keep seeing the “being reviewed” screen.
          </p>
        </div>
      </header>

      <div className="filter-pills" role="tablist" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={filter === f.value}
            className={`filter-pills__item${filter === f.value ? " filter-pills__item--active" : ""}`}
            onClick={() => setFilter(f.value)}
          >
            {f.label} <span className="filter-pills__count">{counts[f.value]}</span>
          </button>
        ))}
      </div>

      {(users.isError || action.isError) && (
        <div className="banner banner--error" role="alert">
          <strong>
            {action.isError ? "That change didn’t go through." : "Couldn’t load users."}
          </strong>{" "}
          {(() => {
            const err = action.error ?? users.error;
            return err instanceof ApiError ? err.message : String(err);
          })()}
          <button
            type="button"
            onClick={() => {
              action.reset();
              void users.refetch();
            }}
          >
            Retry
          </button>
        </div>
      )}

      {users.isPending ? (
        <div className="banner">Loading users…</div>
      ) : shown.length === 0 ? (
        <div className="banner">
          {filter === "pending" ? "No one is waiting for approval." : "No users here."}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="coverage-table users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Status</th>
                <th>Requested</th>
                <th>Last sign-in</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {shown.map((u) => {
                const isMe = u.email === me?.email;
                const busy = action.isPending && action.variables?.id === u.id;
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="user-cell">
                        <Avatar user={u} />
                        <div>
                          <div className="user-cell__name">
                            {u.name ?? u.email}
                            {u.role === "admin" && <span className="status-chip">admin</span>}
                          </div>
                          <div className="user-cell__email">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`status-chip status-chip--${u.status}`}>{u.status}</span>
                    </td>
                    <td>{fmt(u.created_at)}</td>
                    <td>{fmt(u.last_login_at)}</td>
                    <td className="users-table__actions">
                      {isMe ? (
                        <span className="user-cell__email">you</span>
                      ) : (
                        ACTIONS[u.status].map((act) => (
                          <button
                            key={act}
                            type="button"
                            disabled={busy}
                            className={`action-btn action-btn--${act}`}
                            onClick={() => {
                              if (
                                act === "revoke" &&
                                !window.confirm(`Revoke access for ${u.email}?`)
                              )
                                return;
                              action.mutate({ id: u.id, act });
                            }}
                          >
                            {ACTION_LABEL[act]}
                          </button>
                        ))
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function Avatar({
  user,
  size = 28,
}: {
  user: { name: string | null; email: string; picture_url: string | null };
  size?: number;
}) {
  const [broken, setBroken] = useState(false);
  const initial = (user.name ?? user.email).charAt(0).toUpperCase();
  return user.picture_url && !broken ? (
    <img
      className="avatar"
      src={user.picture_url}
      alt=""
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
    />
  ) : (
    <span className="avatar avatar--initial" style={{ width: size, height: size }} aria-hidden="true">
      {initial}
    </span>
  );
}
