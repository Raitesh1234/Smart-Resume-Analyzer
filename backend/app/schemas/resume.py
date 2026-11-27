import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


class ResumeBase(BaseModel):
    """Base resume attributes."""

    filename: str = Field(..., description="Uploaded document filename")
    file_type: str = Field(..., description="MIME type or file extension (pdf, docx)")
    file_size_bytes: int = Field(..., description="File size in bytes")


class ResumeResponse(ResumeBase):
    """Resume metadata and parsed payload response."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID = Field(..., description="Unique resume identifier")
    user_id: uuid.UUID = Field(..., description="Owner user identifier")
    raw_text: str = Field(..., description="Extracted raw text content")
    parsed_data: Dict[str, Any] = Field(default_factory=dict, description="Parsed structured data")
    created_at: datetime = Field(..., description="Upload timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")

    # Extended attributes for complete resume management and inspection
    score: Optional[int] = Field(default=None, description="Resume score out of 100")
    score_breakdown: Optional[Dict[str, int]] = Field(default=None, description="Score breakdown by category")
    matched_skills: Optional[List[str]] = Field(default=None, description="Technical skills detected in the resume")
    suggestions: Optional[List[str]] = Field(default=None, description="Suggestions to improve the resume")
    latest_analysis: Optional[Dict[str, Any]] = Field(default=None, description="Most recent ATS analysis if available")


class ResumeListItem(ResumeBase):
    """Lightweight resume list item."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime
    score: Optional[int] = Field(default=None, description="Resume score out of 100")


class ResumeUpdate(BaseModel):
    """Payload to update an existing resume."""

    filename: Optional[str] = Field(None, min_length=1, max_length=255, description="Updated resume filename")


class ResumeUploadResponse(BaseModel):
    """Response returned after a successful resume upload.

    This is a focused response for the upload endpoint — it includes the
    resume ID, filename, file type, text extraction status, and a word count,
    but NOT the full raw text (which could be very large).
    """

    id: uuid.UUID = Field(..., description="Unique resume identifier")
    user_id: uuid.UUID = Field(..., description="Owner user identifier")
    filename: str = Field(..., description="Original uploaded filename")
    file_type: str = Field(..., description="File extension (pdf, docx)")
    file_size_bytes: int = Field(..., description="File size in bytes")
    text_extracted: bool = Field(..., description="Whether text was successfully extracted")
    word_count: int = Field(0, description="Number of words extracted from the resume")

    score: int = Field(0, description="Resume score out of 100")
    score_breakdown: dict[str, int] = Field(
        default_factory=dict,
        description="Score breakdown by category"
    )
    matched_skills: list[str] = Field(
        default_factory=list,
        description="Technical skills detected in the resume"
    )
    suggestions: list[str] = Field(
        default_factory=list,
        description="Suggestions to improve the resume"
    )
    message: str = Field(..., description="Human-readable upload status message")
