import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserBase(BaseModel):
    """Base user properties."""

    email: EmailStr = Field(..., description="Unique email address for user login")
    full_name: Optional[str] = Field(None, max_length=255, description="Full name of user")


class UserCreate(UserBase):
    """Payload for user registration."""

    password: str = Field(
        ...,
        min_length=8,
        max_length=128,
        description="Plaintext password (minimum 8 characters)",
    )


class UserLogin(BaseModel):
    """Payload for JSON-based login."""

    email: EmailStr = Field(..., description="Registered user email")
    password: str = Field(..., description="Account password")


class UserUpdate(BaseModel):
    """Payload for updating user profile."""

    full_name: Optional[str] = Field(None, max_length=255)
    email: Optional[EmailStr] = None


class PasswordChange(BaseModel):
    """Payload for updating user password."""

    current_password: str = Field(..., description="Current password")
    new_password: str = Field(..., min_length=8, max_length=128, description="New password")


class UserResponse(UserBase):
    """Public user response schema."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID = Field(..., description="Unique user identifier")
    is_active: bool = Field(..., description="Whether user account is active")
    is_superuser: bool = Field(..., description="Whether user has administrative privileges")
    created_at: datetime = Field(..., description="Creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")


class Token(BaseModel):
    """JWT Bearer token response."""

    access_token: str = Field(..., description="Signed JWT access token")
    token_type: str = Field(default="bearer", description="Token authentication type")
    expires_in: int = Field(..., description="Expiration lifetime in seconds")


class TokenPayload(BaseModel):
    """Validated claims extracted from JWT."""

    sub: str = Field(..., description="Subject identifier (User UUID)")
    exp: int = Field(..., description="Expiration timestamp (Unix epoch)")
