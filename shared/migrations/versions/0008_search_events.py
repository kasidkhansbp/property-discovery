"""search_events table (what users search for)

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-10

Creates ``search_events``: one row per search a person typed and submitted. See
``shared/db/models/search_events.py``.

On a fresh database, 0001 already builds every current model (including this
table) from the metadata, so the create is skipped when the table exists.
"""
from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0008"
down_revision: str | None = "0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    if sa.inspect(op.get_bind()).has_table("search_events"):
        return

    op.create_table(
        "search_events",
        sa.Column("id", sa.BigInteger, sa.Identity(always=True), primary_key=True),
        sa.Column(
            "user_id",
            sa.BigInteger,
            sa.ForeignKey(
                "users.id", name="search_events_user_id_fkey", ondelete="CASCADE"
            ),
            nullable=False,
        ),
        sa.Column(
            "searched_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("query", sa.Text, nullable=False),
        sa.Column("mode", sa.Text),
        sa.Column("outcome", sa.Text, nullable=False),
        sa.Column("result_count", sa.Integer),
        sa.Column("has_more", sa.Boolean),
        sa.Column("duration_ms", sa.Integer, nullable=False),
        sa.CheckConstraint(
            "outcome IN ('ok', 'invalid', 'too_broad', 'error')",
            name="search_events_outcome_check",
        ),
    )
    op.create_index(
        "search_events_user_searched_idx", "search_events", ["user_id", "searched_at"]
    )


def downgrade() -> None:
    op.drop_table("search_events")
