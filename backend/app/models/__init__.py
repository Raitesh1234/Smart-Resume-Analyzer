"""SQLAlchemy models package. All models must be imported here for Alembic discovery."""

from app.db.base import Base
from app.models.analysis import Analysis
from app.models.job_description import JobDescription
from app.models.resume import Resume
from app.models.user import User

__all__ = [
    "Base",
    "User",
    "Resume",
    "JobDescription",
    "Analysis",
]
