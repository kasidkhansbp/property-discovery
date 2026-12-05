"""Approvals routes (admins only): list users and approve / reject / revoke.

  * ``GET  /admin/users[?status=pending]`` — users, pending first.
  * ``POST /admin/users/{id}/approve`` — pending/rejected/revoked -> approved
  * ``POST /admin/users/{id}/reject``  — pending -> rejected (user isn't told)
  * ``POST /admin/users/{id}/revoke``  — approved -> revoked

An admin can't change their own status (so they can't lock themselves out).
"""

from __future__ import annotations

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from psycopg_pool import ConnectionPool

from ..auth import require_admin
from ..db import get_pool
from ..schemas import AdminUser
from ..users_repo import TransitionError, apply_action, list_users

router = APIRouter(
    prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)]
)

Status = Literal["pending", "approved", "rejected", "revoked"]
Action = Literal["approve", "reject", "revoke"]


@router.get("/users", response_model=list[AdminUser], summary="List users")
def admin_list_users(
    pool: Annotated[ConnectionPool, Depends(get_pool)],
    status: Annotated[Status | None, Query()] = None,
) -> list[AdminUser]:
    return [AdminUser(**u) for u in list_users(pool, status)]


@router.post(
    "/users/{user_id}/{action}",
    response_model=AdminUser,
    summary="Approve, reject or revoke a user",
)
def admin_user_action(
    user_id: int,
    action: Action,
    pool: Annotated[ConnectionPool, Depends(get_pool)],
    admin: Annotated[dict, Depends(require_admin)],
) -> AdminUser:
    if user_id == admin["id"]:
        raise HTTPException(status_code=409, detail="you can't change your own access")
    try:
        user = apply_action(pool, user_id=user_id, action=action, admin_id=admin["id"])
    except TransitionError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    if user is None:
        raise HTTPException(status_code=404, detail="user not found")
    return AdminUser(**user)
