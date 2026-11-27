"""Pydantic schemas package."""

from app.schemas.analysis import (
    AnalysisCreate,
    AnalysisHistoryItem,
    AnalysisResponse,
    JobMatchRequest,
    JobMatchResponse,
)
from app.schemas.auth import (
    PasswordChange,
    Token,
    TokenPayload,
    UserCreate,
    UserLogin,
    UserResponse,
    UserUpdate,
)
from app.schemas.common import (
    ApiResponse,
    DatabaseHealthStatus,
    ErrorDetail,
    HealthCheckResponse,
    RootResponse,
)
from app.schemas.job_description import (
    JobDescriptionCreate,
    JobDescriptionResponse,
)
from app.schemas.optimization import (
    OptimizedBulletPoint,
    ResumeOptimizationResponse,
    SkillGuidance,
)
from app.schemas.resume import (
    ResumeListItem,
    ResumeResponse,
    ResumeUpdate,
    ResumeUploadResponse,
)

__all__ = [
    "RootResponse",
    "HealthCheckResponse",
    "DatabaseHealthStatus",
    "ErrorDetail",
    "ApiResponse",
    "UserCreate",
    "UserLogin",
    "UserResponse",
    "UserUpdate",
    "PasswordChange",
    "Token",
    "TokenPayload",
    "ResumeResponse",
    "ResumeListItem",
    "ResumeUpdate",
    "ResumeUploadResponse",
    "JobDescriptionCreate",
    "JobDescriptionResponse",
    "AnalysisCreate",
    "AnalysisResponse",
    "AnalysisHistoryItem",
    "JobMatchRequest",
    "JobMatchResponse",
    "OptimizedBulletPoint",
    "SkillGuidance",
    "ResumeOptimizationResponse",
]
