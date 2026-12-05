"""Sign-in routes: ``POST /auth/google``, ``GET /auth/me``, ``POST /auth/logout``.

These are the only routes a signed-out (or pending) visitor can call; the
frontend uses ``/auth/me`` to decide whether to show the landing page, the
"being reviewed" screen, or the app.
"""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Response
from google.auth.exceptions import TransportError
from psycopg_pool import ConnectionPool

from .. import config
from ..auth import (
    clear_session_cookie,
    current_user,
    public_status,
    set_session_cookie,
    verify_google_id_token,
)
from ..db import get_pool
from ..notify import notify_new_access_request
from ..schemas import GoogleSignIn, Me
from ..users_repo import upsert_on_sign_in

router = APIRouter(prefix="/auth", tags=["auth"])


def _me(user: dict) -> Me:
    return Me(
        email=user["email"],
        name=user["name"],
        picture_url=user["picture_url"],
        status=public_status(user),
        role=user["role"],
    )


@router.post("/google", response_model=Me, summary="Sign in with a Google ID token")
def sign_in_with_google(
    body: GoogleSignIn,
    response: Response,
    background: BackgroundTasks,
    pool: Annotated[ConnectionPool, Depends(get_pool)],
) -> Me:
    """Verify the Google ID token, create/refresh the user, set the session cookie.

    A first-time user is created ``pending`` and the admin is notified.
    """
    try:
        profile = verify_google_id_token(body.credential)
    except ValueError as exc:  # bad, expired or wrong-audience token
        raise HTTPException(status_code=401, detail="invalid Google sign-in") from exc
    except TransportError as exc:  # couldn't fetch Google's signing keys
        raise HTTPException(
            status_code=503, detail="Google sign-in is unavailable, try again"
        ) from exc

    user, created = upsert_on_sign_in(
        pool,
        google_sub=profile["sub"],
        email=profile["email"],
        name=profile["name"],
        picture_url=profile["picture"],
        is_admin=profile["email"] in config.admin_emails(),
    )
    if created and user["status"] == "pending":
        background.add_task(notify_new_access_request, user["email"], user["name"])

    set_session_cookie(response, user["id"])
    return _me(user)


@router.get("/me", response_model=Me, summary="The signed-in user and their status")
def me(user: Annotated[dict, Depends(current_user)]) -> Me:
    return _me(user)


@router.post("/logout", status_code=204, summary="Sign out (clears the session cookie)")
def logout(response: Response) -> Response:
    clear_session_cookie(response)
    response.status_code = 204
    return response
