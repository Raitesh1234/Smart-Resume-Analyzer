"""Application entry module.

Re-exports the migrated FastAPI application from app.main for backward compatibility.
"""

from app.main import app, create_app

__all__ = ["app", "create_app"]
