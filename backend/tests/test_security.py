from datetime import timedelta
import pytest

from app.core.exceptions import UnauthorizedError
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_password_hashing_and_verification():
    """Verify bcrypt hash generation and validation."""
    password = "SuperSecretPassword123!"
    hashed = hash_password(password)

    assert hashed != password
    assert verify_password(password, hashed) is True
    assert verify_password("WrongPassword!", hashed) is False


def test_jwt_token_lifecycle():
    """Verify JWT access token creation and decoding."""
    subject = "123e4567-e89b-12d3-a456-426614174000"
    token = create_access_token(subject=subject, extra_claims={"role": "candidate"})

    payload = decode_access_token(token)
    assert payload["sub"] == subject
    assert payload["role"] == "candidate"
    assert "exp" in payload


def test_expired_token_raises_unauthorized():
    """Verify expired token raises 401 Unauthorized."""
    subject = "123e4567-e89b-12d3-a456-426614174000"
    # Negative delta implies expired in the past
    expired_token = create_access_token(subject=subject, expires_delta=timedelta(seconds=-10))

    with pytest.raises(UnauthorizedError) as exc_info:
        decode_access_token(expired_token)

    assert "expired" in exc_info.value.message.lower()


def test_tampered_token_raises_unauthorized():
    """Verify signature mismatch raises 401 Unauthorized."""
    token = create_access_token(subject="user_123")
    tampered = token[:-4] + "abcd"

    with pytest.raises(UnauthorizedError) as exc_info:
        decode_access_token(tampered)

    assert "invalid" in exc_info.value.message.lower()
