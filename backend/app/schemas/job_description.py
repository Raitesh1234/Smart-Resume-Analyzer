import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class JobDescriptionBase(BaseModel):
    """Base job description properties."""

    title: str = Field(..., max_length=255, description="Role title")
    company: Optional[str] = Field(None, max_length=255, description="Hiring company name")
    raw_text: str = Field(..., description="Job posting full text description")


class JobDescriptionCreate(JobDescriptionBase):
    """Payload to submit a new target job description."""

    pass


class JobDescriptionResponse(JobDescriptionBase):
    """Job description response with extracted skills."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    required_skills: List[str] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime
