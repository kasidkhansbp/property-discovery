"""Google sign-in, the session cookie, and the access-gate dependencies.

Flow: the frontend's "Sign in with Google" button gets a Google **ID token**
and posts it to ``POST /auth/google``. We check it with Google's public keys
(``verify_google_id_token``), create/refresh the user, and set our own signed,
httpOnly session cookie holding only the user id. Every gated request reads
that cookie and re-loads the user from the database, so approving or revoking
someone takes effect on their very next request.

Dependencies for the routers:
    current_user     — any signed-in user (401 without a valid session)
    require_approved — approved users only (403 otherwise)
    require_admin    — approved admins only (403 otherwise)
"""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends, HTTPException, Request, Response
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from itsdangerous import BadSignature, URLSafeTimedSerializer
from psycopg_pool import ConnectionPool

from . import config
from .db import get_pool
from .users_repo import get_user

SESSION_COOKIE = "pd_session"
SESSION_MAX_AGE = 30 * 24 * 60 * 60  # 30 days; then sign in with Google again
_SALT = "pd-session-v1"

# Reused across sign-ins so the HTTP session (and its connection) is kept.
_google_request = google_requests.Request()


def verify_google_id_token(token: str) -> dict:
    """Check a Google ID token's signature, expiry, issuer and audience.

    Returns the claims we use (sub, email, name, picture). Raises ``ValueError`` for any invalid token, or one whose email Google
    hasn't verified.
    """
    claims = id_token.verify_oauth2_token(
        token, _google_request, audience=config.google_client_id()
    )
    if not claims.get("email") or not claims.get("email_verified"):
        raise ValueError("Google account email is not verified")
    return dict(
        sub=claims["sub"],
        email=claims["email"].lower(),
        name=claims.get("name"),
        picture=claims.get("picture"),
    )


# ---- session cookie ---------------------------------------------------------


def _serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(config.session_secret(), salt=_SALT)


def set_session_cookie(response: Response, user_id: int) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        _serializer().dumps({"uid": user_id}),
        max_age=SESSION_MAX_AGE,
        httponly=True,  # not readable from JavaScript
        secure=config.session_cookie_secure(),
        samesite="lax",  # not sent on cross-site POSTs (CSRF)
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        SESSION_COOKIE,
        httponly=True,
        secure=config.session_cookie_secure(),
        samesite="lax",
        path="/",
    )


def session_user_id(request: Request) -> int | None:
    """The user id in a valid, unexpired session cookie, else ``None``."""
    raw = request.cookies.get(SESSION_COOKIE)
    if not raw:
        return None
    try:
        data = _serializer().loads(raw, max_age=SESSION_MAX_AGE)
    except BadSignature:  # also covers SignatureExpired
        return None
    uid = data.get("uid") if isinstance(data, dict) else None
    return uid if isinstance(uid, int) else None


# ---- what a user is told about their status ---------------------------------


def public_status(user: dict) -> str:
    """Rejected and revoked users are never told; they just see "pending"."""
    return "approved" if user["status"] == "approved" else "pending"


# ---- dependencies -------------------------------------------------------------


def current_user(
    request: Request, pool: Annotated[ConnectionPool, Depends(get_pool)]
) -> dict:
    uid = session_user_id(request)
    user = get_user(pool, uid) if uid is not None else None
    if user is None:
        raise HTTPException(status_code=401, detail="not signed in")
    return user


def require_approved(user: Annotated[dict, Depends(current_user)]) -> dict:
    if user["status"] != "approved":
        raise HTTPException(status_code=403, detail="pending approval")
    return user


def require_admin(user: Annotated[dict, Depends(require_approved)]) -> dict:
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="admin only")
    return user
