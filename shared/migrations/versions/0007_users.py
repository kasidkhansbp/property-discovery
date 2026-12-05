"""users table (Google sign-in + access approval)

Revision ID: 0007
Revises: 0006
Create Date: 2026-12-05

Creates ``users``: one row per Google account that has signed in, with its
approval ``status`` (pending / approved / rejected / revoked) and ``role``
(user / admin). See ``shared/db/models/users.py``.

On a fresh database, 0001 already builds every current model (including this
table) from the metadata, so the create is skipped when the table exists.
"""
from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0007"
down_revision: str | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    if sa.inspect(op.get_bind()).has_table("users"):
        return

    op.create_table(
        "users",
        sa.Column("id", sa.BigInteger, sa.Identity(always=True), primary_key=True),
        sa.Column("google_sub", sa.Text, nullable=False),
        sa.Column("email", sa.Text, nullable=False),
        sa.Column("name", sa.Text),
        sa.Column("picture_url", sa.Text),
        sa.Column("status", sa.Text, nullable=False, server_default=sa.text("'pending'")),
        sa.Column("role", sa.Text, nullable=False, server_default=sa.text("'user'")),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("last_login_at", sa.DateTime(timezone=True)),
        sa.Column("status_changed_at", sa.DateTime(timezone=True)),
        sa.Column(
            "status_changed_by",
            sa.BigInteger,
            sa.ForeignKey("users.id", name="users_status_changed_by_fkey"),
        ),
        sa.UniqueConstraint("google_sub", name="users_google_sub_key"),
        sa.CheckConstraint(
            "status IN ('pending', 'approved', 'rejected', 'revoked')",
            name="users_status_check",
        ),
        sa.CheckConstraint("role IN ('user', 'admin')", name="users_role_check"),
    )
    op.create_index("users_status_idx", "users", ["status"])
    op.create_index("users_email_lower_idx", "users", [sa.text("lower(email)")])


def downgrade() -> None:
    op.drop_table("users")
