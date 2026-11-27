import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


class JobMatchRequest(BaseModel):
    """Payload to match a resume against a target job description."""

    resume_id: uuid.UUID = Field(
        ...,
        description="UUID of the uploaded candidate resume to evaluate",
    )
    job_title: str = Field(
        ...,
        min_length=2,
        max_length=255,
        description="Target job title (e.g. 'Senior Python Backend Developer')",
    )
    company: Optional[str] = Field(
        None,
        max_length=255,
        description="Optional hiring company name",
    )
    job_description: str = Field(
        ...,
        min_length=10,
        description="Full text of the job posting or requirements section",
    )


class JobMatchResponse(BaseModel):
    """Structured response for ATS job description matching analysis."""

    model_config = ConfigDict(from_attributes=True)

    analysis_id: uuid.UUID = Field(..., description="Unique analysis record identifier")
    resume_id: uuid.UUID = Field(..., description="Evaluated resume identifier")
    job_description_id: uuid.UUID = Field(..., description="Stored job description identifier")
    job_title: str = Field(..., description="Job role evaluated")
    company: Optional[str] = Field(None, description="Hiring company")
    match_score: float = Field(
        ...,
        ge=0.0,
        le=100.0,
        description="ATS match percentage score (0.0 - 100.0)",
    )
    total_job_skills: int = Field(..., description="Number of required skills detected in job description")
    total_resume_skills: int = Field(..., description="Number of skills detected in candidate resume")
    matching_skills: List[str] = Field(
        default_factory=list,
        description="Skills present in both job description and resume",
    )
    missing_skills: List[str] = Field(
        default_factory=list,
        description="Skills required by the job but missing from the resume",
    )
    additional_skills: List[str] = Field(
        default_factory=list,
        description="Candidate skills not explicitly requested by this job",
    )
    recommendations: List[str] = Field(
        default_factory=list,
        description="Actionable improvement recommendations",
    )
    detailed_breakdown: Dict[str, Any] = Field(
        default_factory=dict,
        description="Category metrics and breakdown",
    )
    created_at: datetime = Field(..., description="Analysis creation timestamp")


class AnalysisCreate(BaseModel):
    """Payload to trigger an ATS and skill match analysis."""

    resume_id: uuid.UUID = Field(..., description="Target resume UUID")
    job_description_id: Optional[uuid.UUID] = Field(None, description="Optional target job description UUID")


class AnalysisResponse(BaseModel):
    """Full analysis result with score metrics and actionable recommendations."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    resume_id: uuid.UUID
    job_description_id: Optional[uuid.UUID] = None
    overall_score: float = Field(..., ge=0.0, le=100.0, description="Composite score (0-100)")
    ats_score: float = Field(..., ge=0.0, le=100.0, description="ATS compatibility score (0-100)")
    matching_skills: List[str] = Field(default_factory=list, description="Found matching skills")
    missing_skills: List[str] = Field(default_factory=list, description="Target skills not found in resume")
    recommendations: List[str] = Field(default_factory=list, description="Actionable improvement suggestions")
    detailed_breakdown: Dict[str, Any] = Field(default_factory=dict, description="Category-by-category scores")
    created_at: datetime
    updated_at: datetime


class AnalysisHistoryItem(BaseModel):
    """Lightweight summary item for analysis history view."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    resume_id: uuid.UUID
    job_description_id: Optional[uuid.UUID] = None
    overall_score: float
    ats_score: float
    created_at: datetime
