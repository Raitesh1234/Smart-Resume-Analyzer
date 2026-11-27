"""ATS Job Description Matching and Analysis endpoints.

This module provides routes to:
1. Match a candidate resume against a job description (POST /api/v1/analysis/match).
2. Retrieve the authenticated user's analysis history (GET /api/v1/analysis/history).
3. Retrieve detailed analysis results by ID (GET /api/v1/analysis/{analysis_id}).
4. Generate AI-tailored resume optimizations (POST /api/v1/analysis/{analysis_id}/optimize).
"""

import uuid
from typing import Annotated, List

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.core.logging import get_logger
from app.models.analysis import Analysis
from app.models.job_description import JobDescription
from app.models.resume import Resume
from app.models.user import User
from app.schemas.analysis import (
    AnalysisHistoryItem,
    AnalysisResponse,
    JobMatchRequest,
    JobMatchResponse,
)
from app.schemas.optimization import ResumeOptimizationResponse
from app.services.ai_optimizer import optimize_resume_for_job
from app.services.job_matcher import match_resume_to_job
from app.services.resume_parser import extract_skills

logger = get_logger(__name__)

router = APIRouter()


@router.post(
    "/match",
    response_model=JobMatchResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Match resume against job description",
    description=(
        "Compare an uploaded candidate resume against a job description. "
        "Extracts required technical skills, identifies matches and gaps, "
        "calculates a transparent ATS match percentage, and saves the analysis record. "
        "Requires Bearer authentication and ownership of the target resume."
    ),
)
async def match_job_description(
    match_in: JobMatchRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> JobMatchResponse:
    """Analyze resume skills against a job description and persist results."""
    # ── Step 1: Verify resume exists and belongs to authenticated user ──
    resume_stmt = select(Resume).where(
        Resume.id == match_in.resume_id,
        Resume.user_id == current_user.id,
    )
    resume_result = await db.execute(resume_stmt)
    resume = resume_result.scalar_one_or_none()

    if not resume:
        logger.warning(
            "User %s attempted to match non-existent or unowned resume %s",
            current_user.id,
            match_in.resume_id,
        )
        raise NotFoundError("Resume not found or does not belong to the authenticated user")

    # ── Step 2: Extract candidate skills ──
    candidate_skills: List[str] = []
    if isinstance(resume.parsed_data, dict):
        candidate_skills = (
            resume.parsed_data.get("skills")
            or resume.parsed_data.get("matched_skills")
            or []
        )

    # Fallback: re-extract from raw_text if parsed_data has no skills
    if not candidate_skills and resume.raw_text:
        candidate_skills = extract_skills(resume.raw_text)

    # ── Step 3: Run matching algorithm ──
    match_result = match_resume_to_job(
        resume_skills=candidate_skills,
        job_description_text=match_in.job_description,
    )

    # ── Step 4: Save JobDescription in database ──
    job_desc = JobDescription(
        user_id=current_user.id,
        title=match_in.job_title,
        company=match_in.company,
        raw_text=match_in.job_description,
        required_skills=match_result["job_skills"],
    )
    db.add(job_desc)
    await db.flush()  # Populates job_desc.id without committing

    # ── Step 5: Save Analysis record in database ──
    analysis = Analysis(
        user_id=current_user.id,
        resume_id=resume.id,
        job_description_id=job_desc.id,
        overall_score=match_result["match_score"],
        ats_score=match_result["match_score"],
        matching_skills=match_result["matching_skills"],
        missing_skills=match_result["missing_skills"],
        recommendations=match_result["recommendations"],
        detailed_breakdown=match_result["detailed_breakdown"],
    )
    db.add(analysis)
    await db.commit()
    await db.refresh(analysis)

    logger.info(
        "Job match complete: analysis_id=%s, resume_id=%s, match_score=%.1f%%, matched=%d, missing=%d",
        analysis.id,
        resume.id,
        match_result["match_score"],
        len(match_result["matching_skills"]),
        len(match_result["missing_skills"]),
    )

    # ── Step 6: Return structured response ──
    return JobMatchResponse(
        analysis_id=analysis.id,
        resume_id=resume.id,
        job_description_id=job_desc.id,
        job_title=job_desc.title,
        company=job_desc.company,
        match_score=analysis.ats_score,
        total_job_skills=len(match_result["job_skills"]),
        total_resume_skills=len(match_result["candidate_skills"]),
        matching_skills=analysis.matching_skills,
        missing_skills=analysis.missing_skills,
        additional_skills=match_result["additional_skills"],
        recommendations=analysis.recommendations,
        detailed_breakdown=analysis.detailed_breakdown,
        created_at=analysis.created_at,
    )


@router.post(
    "/{analysis_id}/optimize",
    response_model=ResumeOptimizationResponse,
    status_code=status.HTTP_200_OK,
    summary="Generate AI resume optimization recommendations",
    description=(
        "Use AI (Google Gemini with deterministic offline fallback) to optimize a resume "
        "for a specific job match analysis. Provides an improved summary, action-oriented bullet "
        "rewrites, and ethical keyword guidance strictly without inventing false experiences. "
        "Requires Bearer authentication and ownership of the analysis."
    ),
)
async def optimize_analysis(
    analysis_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ResumeOptimizationResponse:
    """Generate tailored resume improvements based on a completed job match analysis."""
    # ── Step 1: Fetch analysis with linked resume and job description ──
    stmt = (
        select(Analysis)
        .options(
            selectinload(Analysis.resume),
            selectinload(Analysis.job_description),
        )
        .where(
            Analysis.id == analysis_id,
            Analysis.user_id == current_user.id,
        )
    )
    result = await db.execute(stmt)
    analysis = result.scalar_one_or_none()

    if not analysis:
        raise NotFoundError("Analysis not found or does not belong to the authenticated user")

    if not analysis.resume:
        raise NotFoundError("Associated candidate resume no longer exists")

    # ── Step 2: Extract context parameters ──
    job_title = analysis.job_description.title if analysis.job_description else "Target Position"
    company = analysis.job_description.company if analysis.job_description else None
    resume_text = analysis.resume.raw_text
    matching_skills = analysis.matching_skills or []
    missing_skills = analysis.missing_skills or []

    # ── Step 3: Run AI Optimizer service ──
    optimization_data = await optimize_resume_for_job(
        resume_text=resume_text,
        job_title=job_title,
        company=company,
        matching_skills=matching_skills,
        missing_skills=missing_skills,
    )

    # ── Step 4: Persist optimization metadata in detailed_breakdown ──
    breakdown = dict(analysis.detailed_breakdown or {})
    breakdown["optimization"] = {
        "source": optimization_data.get("source", "template-fallback"),
        "has_improvements": bool(optimization_data.get("bullet_point_improvements")),
    }
    analysis.detailed_breakdown = breakdown
    await db.commit()

    logger.info(
        "Optimization generated: analysis_id=%s, source=%s, bullets=%d",
        analysis.id,
        optimization_data.get("source"),
        len(optimization_data.get("bullet_point_improvements", [])),
    )

    # ── Step 5: Return structured response ──
    return ResumeOptimizationResponse(
        analysis_id=analysis.id,
        resume_id=analysis.resume_id,
        job_title=job_title,
        target_company=company,
        match_score=analysis.ats_score,
        optimized_summary=optimization_data["optimized_summary"],
        bullet_point_improvements=optimization_data.get("bullet_point_improvements", []),
        skills_gap_guidance=optimization_data.get("skills_gap_guidance", []),
        general_tips=optimization_data.get("general_tips", []),
        source=optimization_data.get("source", "template-fallback"),
    )


@router.get(
    "/history",
    response_model=List[AnalysisHistoryItem],
    summary="Get user's analysis history",
    description="Retrieve all past ATS analyses performed by the authenticated user.",
)
async def get_analysis_history(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> List[AnalysisHistoryItem]:
    """Return past analysis runs ordered from newest to oldest."""
    stmt = (
        select(Analysis)
        .where(Analysis.user_id == current_user.id)
        .order_by(Analysis.created_at.desc())
    )
    result = await db.execute(stmt)
    analyses = result.scalars().all()
    return list(analyses)


@router.get(
    "/{analysis_id}",
    response_model=AnalysisResponse,
    summary="Get analysis details by ID",
    description="Retrieve full details for a specific analysis run owned by the user.",
)
async def get_analysis_by_id(
    analysis_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AnalysisResponse:
    """Fetch specific analysis result."""
    stmt = select(Analysis).where(
        Analysis.id == analysis_id,
        Analysis.user_id == current_user.id,
    )
    result = await db.execute(stmt)
    analysis = result.scalar_one_or_none()

    if not analysis:
        raise NotFoundError("Analysis not found")

    return AnalysisResponse.model_validate(analysis)
