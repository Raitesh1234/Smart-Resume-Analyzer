from fastapi import APIRouter

from app.api.v1.endpoints import health
from app.api.v1.router import api_v1_router
from app.core.config import settings

api_router = APIRouter()

# Root health check endpoint for cloud load balancers and container probes
api_router.include_router(health.router, tags=["Health"])

# Versioned API routes
api_router.include_router(api_v1_router, prefix=settings.API_V1_STR)
