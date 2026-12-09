"""Record who added and who last changed each organization, contact, deal and activity.

Existing rows get "Sample data".

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-09 10:00:00
"""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None

TABLES = ("organizations", "contacts", "deals", "activities")
COLUMNS = ("created_by", "updated_by")


def upgrade() -> None:
    """Add the columns with a default. Only Postgres drops it afterwards.

    On SQLite, dropping a default recreates the table, and dropping a referenced table
    sets its children's links to null. The app always supplies both columns, so the
    leftover SQLite default is never used.
    """
    for table in TABLES:
        for column in COLUMNS:
            op.add_column(
                table,
                sa.Column(column, sa.String(), nullable=False, server_default="Sample data"),
            )
            if op.get_bind().dialect.name == "postgresql":
                op.alter_column(table, column, server_default=None)


def downgrade() -> None:
    for table in TABLES:
        with op.batch_alter_table(table) as batch:
            for column in COLUMNS:
                batch.drop_column(column)
