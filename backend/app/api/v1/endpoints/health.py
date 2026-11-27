from datetime import datetime, timezone

from fastapi import APIRouter, status

from app.core.config import settings
from app.core.database import check_database_connection
from app.schemas.common import DatabaseHealthStatus, HealthCheckResponse

router = APIRouter()


@router.get(
    "/health",
    response_model=HealthCheckResponse,
    status_code=status.HTTP_200_OK,
    summary="Service Health Check",
    description="Check the operational health of the API and its underlying database connectivity.",
)
async def get_health() -> HealthCheckResponse:
    """Return application runtime status and dependencies health."""
    db_result = await check_database_connection()

    db_status = DatabaseHealthStatus(
        status=db_result.get("status", "disconnected"),
        latency_ms=db_result.get("latency_ms"),
        error=db_result.get("error"),
    )

    overall_status = "healthy" if db_status.status == "connected" else "degraded"

    return HealthCheckResponse(
        status=overall_status,
        version=settings.VERSION,
        environment=settings.ENVIRONMENT,
        timestamp=datetime.now(timezone.utc),
        database=db_status,
    )
