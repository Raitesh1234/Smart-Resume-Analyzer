from datetime import datetime
from typing import Any, Dict, Generic, Optional, TypeVar
from pydantic import BaseModel, Field

T = TypeVar("T")


class RootResponse(BaseModel):
    """Response model for the root endpoint."""

    message: str = Field(..., description="Service welcome and status string")
    status: str = Field(default="online", description="Service runtime state")
    version: str = Field(..., description="Application version")
    docs_url: str = Field(default="/docs", description="Interactive API documentation URL")
    api_v1: str = Field(default="/api/v1", description="API version 1 root path")


class DatabaseHealthStatus(BaseModel):
    """Database connectivity details."""

    status: str = Field(..., description="'connected' or 'disconnected'")
    latency_ms: Optional[float] = Field(None, description="Roundtrip query latency in milliseconds")
    error: Optional[str] = Field(None, description="Error message if disconnected")


class HealthCheckResponse(BaseModel):
    """Standard health check response."""

    status: str = Field(default="healthy", description="Overall service status")
    version: str = Field(..., description="Application version")
    environment: str = Field(..., description="Current running environment")
    timestamp: datetime = Field(..., description="Current UTC server timestamp")
    database: DatabaseHealthStatus = Field(..., description="Database connection health")


class ErrorDetail(BaseModel):
    """Standardized error structure."""

    code: str = Field(..., description="Machine-readable error code")
    message: str = Field(..., description="Human-readable error description")
    details: Optional[Any] = Field(None, description="Contextual error details or validation list")


class ApiResponse(BaseModel, Generic[T]):
    """Standard envelope for API responses."""

    success: bool = Field(..., description="Indicates operation success")
    data: Optional[T] = Field(None, description="Payload data")
    error: Optional[ErrorDetail] = Field(None, description="Error details if unsuccessful")
