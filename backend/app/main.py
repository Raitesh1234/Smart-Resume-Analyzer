from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.router import api_router
from app.core.config import settings
from app.core.database import async_engine
from app.db.base import Base
import app.models.user  # noqa: F401
import app.models.resume  # noqa: F401
from app.core.exceptions import (
    AppException,
    app_exception_handler,
    http_exception_handler,
    unhandled_exception_handler,
    validation_exception_handler,
)
from app.core.logging import get_logger, setup_logging
from app.schemas.common import RootResponse

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Manage application lifespan: startup and graceful shutdown."""
    # Startup
    setup_logging(settings.LOG_LEVEL)
    logger.info(
        "Starting %s v%s [Environment: %s, Debug: %s]",
        settings.PROJECT_NAME,
        settings.VERSION,
        settings.ENVIRONMENT,
        settings.DEBUG,
    )
    async with async_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    # Shutdown
    logger.info("Shutting down %s - closing database connections", settings.PROJECT_NAME)
    await async_engine.dispose()
    logger.info("Application shutdown complete.")


def create_app() -> FastAPI:
    """FastAPI application factory."""
    app = FastAPI(
        title=f"{settings.PROJECT_NAME} API",
        description=(
            "Production-grade SaaS backend for intelligent resume parsing, "
            "ATS scoring, skill gap detection, and AI optimization."
        ),
        version=settings.VERSION,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    # 1. CORS Middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.BACKEND_CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # 2. Centralized Exception Handlers
    app.add_exception_handler(AppException, app_exception_handler)
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(StarletteHTTPException, http_exception_handler)
    app.add_exception_handler(Exception, unhandled_exception_handler)

    # 3. Mount Routers
    app.include_router(api_router)

    # 4. Root Endpoint (Preserves legacy functionality with structured SaaS response)
    @app.get(
        "/",
        response_model=RootResponse,
        status_code=status.HTTP_200_OK,
        tags=["Root"],
        summary="API Root Information",
        description="Returns API status, version, and links to interactive OpenAPI documentation.",
    )
    async def root() -> RootResponse:
        return RootResponse(
            message="Smart Resume Analyzer API is running!",
            status="online",
            version=settings.VERSION,
            docs_url="/docs",
            api_v1=settings.API_V1_STR,
        )

    return app


# Application instance for ASGI servers (uvicorn)
app = create_app()
