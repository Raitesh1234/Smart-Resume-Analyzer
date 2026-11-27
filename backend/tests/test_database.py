import uuid
import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal, check_database_connection, get_db
from app.models.user import User


@pytest.mark.asyncio
async def test_database_connection_check():
    """Verify check_database_connection returns connected status on active DB."""
    result = await check_database_connection()
    assert result["status"] == "connected"
    assert "latency_ms" in result
    assert isinstance(result["latency_ms"], (int, float))


@pytest.mark.asyncio
async def test_user_model_crud(db_tables):
    """Verify User model creation, persistence, and querying with SQLAlchemy 2.0."""
    async with AsyncSessionLocal() as session:
        user = User(
            email="test.user@example.com",
            hashed_password="secure_hashed_password_sample",
            full_name="Test Candidate",
            is_active=True,
            is_superuser=False,
        )
        session.add(user)
        await session.commit()
        await session.refresh(user)

        user_id = user.id
        assert isinstance(user_id, uuid.UUID)
        assert user.email == "test.user@example.com"
        assert user.created_at is not None
        assert user.updated_at is not None

    # Query back in a new session
    async with AsyncSessionLocal() as session:
        stmt = select(User).where(User.email == "test.user@example.com")
        db_user = (await session.execute(stmt)).scalar_one_or_none()

        assert db_user is not None
        assert db_user.id == user_id
        assert db_user.full_name == "Test Candidate"
        assert repr(db_user) == "<User test.user@example.com>"


@pytest.mark.asyncio
async def test_get_db_dependency():
    """Verify get_db dependency yields a valid active AsyncSession."""
    async for session in get_db():
        assert isinstance(session, AsyncSession)
        assert session.is_active
