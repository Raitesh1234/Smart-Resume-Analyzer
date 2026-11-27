import os
from alembic.config import Config
from alembic import command
import pytest


def test_alembic_migration_offline():
    """Verify that Alembic can render offline SQL upgrade script without database socket."""
    alembic_cfg = Config("alembic.ini")
    alembic_cfg.set_main_option("sqlalchemy.url", "sqlite:///test_offline.db")

    # Generate offline SQL to stdout buffer or verify command runs cleanly
    try:
        command.upgrade(alembic_cfg, "head", sql=True)
    except Exception as exc:
        pytest.fail(f"Alembic offline upgrade failed: {exc}")
