from fastapi import APIRouter

from app.api.v1.endpoints import analysis, auth, health, resumes

api_v1_router = APIRouter()

# Register endpoint routers
api_v1_router.include_router(health.router, tags=["Health"])
api_v1_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_v1_router.include_router(resumes.router, prefix="/resumes", tags=["Resumes"])
api_v1_router.include_router(analysis.router, prefix="/analysis", tags=["Analysis"])
