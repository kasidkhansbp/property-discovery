"""Reads and writes on the ``users`` table (see ``shared/db/models/users.py``).

Plain SQL over the gateway's psycopg pool, like the rest of the gateway. Each
function runs in its own pooled transaction; ``pool.connection()`` commits on a
clean exit and rolls back on an exception.
"""

from __future__ import annotations

from psycopg_pool import ConnectionPool

_COLUMNS = (
    "id, google_sub, email, name, picture_url, status, role, created_at, "
    "last_login_at, status_changed_at, status_changed_by"
)

# Which status an admin action moves a user to, and the statuses it may start
# from. Approve also re-admits rejected/revoked users; reject only applies to a
# fresh request; revoke only to someone currently approved.
TRANSITIONS: dict[str, tuple[str, frozenset[str]]] = {
    "approve": ("approved", frozenset({"pending", "rejected", "revoked"})),
    "reject": ("rejected", frozenset({"pending"})),
    "revoke": ("revoked", frozenset({"approved"})),
}


class TransitionError(ValueError):
    """The action doesn't apply to the user's current status."""


def upsert_on_sign_in(
    pool: ConnectionPool,
    *,
    google_sub: str,
    email: str,
    name: str | None,
    picture_url: str | None,
    is_admin: bool,
) -> tuple[dict, bool]:
    """Create or refresh the user for a verified Google sign-in.

    A new user starts ``pending`` (or ``approved`` admin when listed in
    ADMIN_EMAILS). An existing user gets their Google profile and
    ``last_login_at`` refreshed; their status is kept, except that a listed
    admin is always promoted to an approved admin. Returns ``(user, created)``.
    """
    role = "admin" if is_admin else "user"
    status = "approved" if is_admin else "pending"
    sql = f"""
        INSERT INTO users (google_sub, email, name, picture_url, status, role,
                           last_login_at, status_changed_at)
        VALUES (%(sub)s, %(email)s, %(name)s, %(picture)s, %(status)s, %(role)s,
                now(), CASE WHEN %(is_admin)s THEN now() END)
        ON CONFLICT (google_sub) DO UPDATE SET
            email = EXCLUDED.email,
            name = EXCLUDED.name,
            picture_url = EXCLUDED.picture_url,
            last_login_at = now(),
            role = CASE WHEN %(is_admin)s THEN 'admin' ELSE users.role END,
            status = CASE WHEN %(is_admin)s THEN 'approved' ELSE users.status END
        RETURNING {_COLUMNS}, (xmax = 0) AS created
    """
    params = {
        "sub": google_sub,
        "email": email,
        "name": name,
        "picture": picture_url,
        "status": status,
        "role": role,
        "is_admin": is_admin,
    }
    with pool.connection() as conn, conn.cursor() as cur:
        cur.execute(sql, params)
        row = cur.fetchone()
    created = bool(row.pop("created"))
    return row, created


def get_user(pool: ConnectionPool, user_id: int) -> dict | None:
    with pool.connection() as conn, conn.cursor() as cur:
        cur.execute(f"SELECT {_COLUMNS} FROM users WHERE id = %s", [user_id])
        return cur.fetchone()


def list_users(pool: ConnectionPool, status: str | None = None) -> list[dict]:
    """All users (optionally one status), pending first, then newest first."""
    where = "WHERE status = %s" if status else ""
    sql = f"""
        SELECT {_COLUMNS} FROM users {where}
        ORDER BY (status = 'pending') DESC, created_at DESC, id DESC
    """
    with pool.connection() as conn, conn.cursor() as cur:
        cur.execute(sql, [status] if status else [])
        return cur.fetchall()


def apply_action(
    pool: ConnectionPool, *, user_id: int, action: str, admin_id: int
) -> dict | None:
    """Approve / reject / revoke a user. Returns the updated user, ``None`` if
    there is no such user, or raises ``TransitionError`` if the action doesn't
    apply to their current status."""
    new_status, allowed_from = TRANSITIONS[action]
    with pool.connection() as conn, conn.cursor() as cur:
        cur.execute(f"SELECT {_COLUMNS} FROM users WHERE id = %s FOR UPDATE", [user_id])
        user = cur.fetchone()
        if user is None:
            return None
        if user["status"] not in allowed_from:
            raise TransitionError(f"cannot {action} a user who is {user['status']}")
        cur.execute(
            f"""
            UPDATE users
               SET status = %s, status_changed_at = now(), status_changed_by = %s
             WHERE id = %s
            RETURNING {_COLUMNS}
            """,
            [new_status, admin_id, user_id],
        )
        return cur.fetchone()
