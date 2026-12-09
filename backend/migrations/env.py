"""Alembic environment. Uses the connection the app passes in, or the app's engine."""

from alembic import context

from backend import db

config = context.config


def run_migrations(connection) -> None:
    context.configure(connection=connection, target_metadata=db.metadata, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()
        db.enable_row_level_security(connection)


connection = config.attributes.get("connection")
if connection is None:
    with db.engine.begin() as conn:
        run_migrations(conn)
else:
    run_migrations(connection)
