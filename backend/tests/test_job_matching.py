"""Tests for ATS Job Description Matching API endpoint.

Tests cover:
1. Full skill match (100% score, 0 missing skills).
2. Partial skill match (accurate percentage, missing skills, additional skills).
3. Zero skill match (0% score, all skills missing).
4. Job description with no detectable skills (handled gracefully with 0.0%).
5. Case-insensitivity and skill alias normalization (React.js -> React, Postgres -> PostgreSQL).
6. Security & Authorization: User B cannot match User A's resume (returns 404).
7. Unauthenticated request rejection (returns 401).
8. Non-existent resume ID rejection (returns 404).
9. Validation error for short job title or short description (returns 422).
10. Database persistence & retrieval via history and details endpoints.
"""

import uuid
import pytest
from httpx import AsyncClient

from app.models.resume import Resume
from app.core.database import AsyncSessionLocal


# ──────────────────────────────────────────────────────────────────────
# Helper: Create test user and obtain auth token
# ──────────────────────────────────────────────────────────────────────
async def create_user_and_token(client: AsyncClient, email: str = "matcher@example.com") -> tuple[str, str]:
    """Register and log in a user, returning (token, user_id)."""
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "Password123!",
            "full_name": "Matcher Tester",
        },
    )
    user_id = reg_res.json()["id"]

    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "Password123!"},
    )
    token = login_res.json()["access_token"]
    return token, user_id


# ──────────────────────────────────────────────────────────────────────
# Helper: Insert a test resume directly into the database
# ──────────────────────────────────────────────────────────────────────
async def create_test_resume(
    user_id: uuid.UUID,
    raw_text: str,
    skills: list[str],
    filename: str = "test_resume.pdf",
) -> uuid.UUID:
    """Insert a Resume record with predefined skills and text."""
    async with AsyncSessionLocal() as session:
        resume = Resume(
            user_id=user_id,
            filename=filename,
            file_path=f"/tmp/{filename}",
            file_type="pdf",
            file_size_bytes=1024,
            raw_text=raw_text,
            parsed_data={"skills": skills, "word_count": len(raw_text.split())},
        )
        session.add(resume)
        await session.commit()
        await session.refresh(resume)
        return resume.id


# ══════════════════════════════════════════════════════════════════════
# TESTS
# ══════════════════════════════════════════════════════════════════════

@pytest.mark.asyncio
async def test_full_skill_match_100_percent(client: AsyncClient, db_tables):
    """Verify 100% match when resume contains all skills requested in job description."""
    token, user_id = await create_user_and_token(client, "full_match@example.com")
    resume_skills = ["Python", "FastAPI", "PostgreSQL", "Docker"]
    resume_id = await create_test_resume(
        user_id=uuid.UUID(user_id),
        raw_text="Experienced developer with Python, FastAPI, PostgreSQL, and Docker.",
        skills=resume_skills,
    )

    response = await client.post(
        "/api/v1/analysis/match",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "resume_id": str(resume_id),
            "job_title": "Backend Python Engineer",
            "company": "Tech Corp",
            "job_description": (
                "We are looking for a Backend Engineer with strong expertise in "
                "Python, FastAPI, PostgreSQL, and Docker."
            ),
        },
    )

    assert response.status_code == 201
    data = response.json()

    assert data["job_title"] == "Backend Python Engineer"
    assert data["company"] == "Tech Corp"
    assert data["match_score"] == 100.0
    assert data["total_job_skills"] == 4
    assert data["missing_skills"] == []
    assert sorted(data["matching_skills"]) == ["Docker", "FastAPI", "PostgreSQL", "Python"]
    assert any("Outstanding match" in rec for rec in data["recommendations"])


@pytest.mark.asyncio
async def test_partial_skill_match_with_gaps(client: AsyncClient, db_tables):
    """Verify partial match calculates accurate percentage and identifies missing skills."""
    token, user_id = await create_user_and_token(client, "partial_match@example.com")
    # Candidate has Python and React
    resume_skills = ["Python", "React"]
    resume_id = await create_test_resume(
        user_id=uuid.UUID(user_id),
        raw_text="Frontend and backend developer skilled in Python and React.",
        skills=resume_skills,
    )

    # Job demands: Python, React, Docker, AWS (4 skills total)
    response = await client.post(
        "/api/v1/analysis/match",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "resume_id": str(resume_id),
            "job_title": "Full Stack Cloud Engineer",
            "company": "Cloud Innovators",
            "job_description": (
                "We require a Full Stack Developer experienced with Python and React. "
                "Must also have hands-on experience deploying with Docker on AWS."
            ),
        },
    )

    assert response.status_code == 201
    data = response.json()

    assert data["match_score"] == 50.0  # 2 matched out of 4 = 50.0%
    assert sorted(data["matching_skills"]) == ["Python", "React"]
    assert sorted(data["missing_skills"]) == ["AWS", "Docker"]
    assert any("Missing required skills" in rec for rec in data["recommendations"])


@pytest.mark.asyncio
async def test_zero_skill_match(client: AsyncClient, db_tables):
    """Verify 0% score when resume has none of the required technical skills."""
    token, user_id = await create_user_and_token(client, "zero_match@example.com")
    resume_skills = ["Java", "C++"]
    resume_id = await create_test_resume(
        user_id=uuid.UUID(user_id),
        raw_text="Systems programmer with Java and C++ background.",
        skills=resume_skills,
    )

    response = await client.post(
        "/api/v1/analysis/match",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "resume_id": str(resume_id),
            "job_title": "Python Web Developer",
            "company": "Startup Co",
            "job_description": "Looking for a Python developer proficient in Django and FastAPI.",
        },
    )

    assert response.status_code == 201
    data = response.json()

    assert data["match_score"] == 0.0
    assert data["matching_skills"] == []
    assert sorted(data["missing_skills"]) == ["Django", "FastAPI", "Python"]
    assert any("Low match" in rec for rec in data["recommendations"])


@pytest.mark.asyncio
async def test_no_detectable_skills_in_job_description(client: AsyncClient, db_tables):
    """Verify handling when job description mentions no detectable technical skills."""
    token, user_id = await create_user_and_token(client, "generic_jd@example.com")
    resume_id = await create_test_resume(
        user_id=uuid.UUID(user_id),
        raw_text="Software engineer with Python experience.",
        skills=["Python"],
    )

    response = await client.post(
        "/api/v1/analysis/match",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "resume_id": str(resume_id),
            "job_title": "Project Coordinator",
            "job_description": (
                "We need an enthusiastic individual who can communicate with clients "
                "and organize daily schedules and deliverables."
            ),
        },
    )

    assert response.status_code == 201
    data = response.json()

    assert data["match_score"] == 0.0
    assert data["total_job_skills"] == 0
    assert any("No specific technical skills" in rec for rec in data["recommendations"])


@pytest.mark.asyncio
async def test_case_insensitivity_and_alias_normalization(client: AsyncClient, db_tables):
    """Verify skill aliases (e.g. React.js, Postgres) and varied casing match accurately."""
    token, user_id = await create_user_and_token(client, "alias_user@example.com")
    # Resume contains aliases & lowercase
    resume_skills = ["react.js", "postgres", "python"]
    resume_id = await create_test_resume(
        user_id=uuid.UUID(user_id),
        raw_text="Skills: react.js, postgres, python.",
        skills=resume_skills,
    )

    # Job description uses standard canonical names with uppercase
    response = await client.post(
        "/api/v1/analysis/match",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "resume_id": str(resume_id),
            "job_title": "Frontend & DB Specialist",
            "job_description": "Requires React, PostgreSQL, and PYTHON expertise.",
        },
    )

    assert response.status_code == 201
    data = response.json()

    assert data["match_score"] == 100.0
    assert sorted(data["matching_skills"]) == ["PostgreSQL", "Python", "React"]
    assert data["missing_skills"] == []


@pytest.mark.asyncio
async def test_cannot_match_another_users_resume(client: AsyncClient, db_tables):
    """Ensure User B cannot evaluate User A's resume (Authorization Isolation)."""
    # User A creates a resume
    token_a, user_id_a = await create_user_and_token(client, "user_a@example.com")
    resume_id_a = await create_test_resume(
        user_id=uuid.UUID(user_id_a),
        raw_text="User A resume text with Python.",
        skills=["Python"],
    )

    # User B logs in
    token_b, _ = await create_user_and_token(client, "user_b@example.com")

    # User B tries to match User A's resume
    response = await client.post(
        "/api/v1/analysis/match",
        headers={"Authorization": f"Bearer {token_b}"},
        json={
            "resume_id": str(resume_id_a),
            "job_title": "Python Dev",
            "job_description": "We need Python developers.",
        },
    )

    assert response.status_code == 404
    data = response.json()
    assert data["error"]["code"] == "NOT_FOUND"


@pytest.mark.asyncio
async def test_match_unauthenticated_rejected(client: AsyncClient, db_tables):
    """Ensure unauthenticated requests are rejected with 401."""
    response = await client.post(
        "/api/v1/analysis/match",
        json={
            "resume_id": str(uuid.uuid4()),
            "job_title": "Python Dev",
            "job_description": "Python job description.",
        },
    )
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_match_non_existent_resume_returns_404(client: AsyncClient, db_tables):
    """Ensure non-existent resume UUID returns 404."""
    token, _ = await create_user_and_token(client, "ghost_tester@example.com")
    fake_id = str(uuid.uuid4())

    response = await client.post(
        "/api/v1/analysis/match",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "resume_id": fake_id,
            "job_title": "Python Dev",
            "job_description": "Python job description.",
        },
    )
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_match_validation_error_on_short_inputs(client: AsyncClient, db_tables):
    """Ensure validation rules reject too-short job title or job description."""
    token, _ = await create_user_and_token(client, "validation_tester@example.com")

    # Job title too short (1 character)
    res_short_title = await client.post(
        "/api/v1/analysis/match",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "resume_id": str(uuid.uuid4()),
            "job_title": "A",
            "job_description": "Valid job description length here.",
        },
    )
    assert res_short_title.status_code == 422

    # Job description too short
    res_short_desc = await client.post(
        "/api/v1/analysis/match",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "resume_id": str(uuid.uuid4()),
            "job_title": "Backend Dev",
            "job_description": "Too short",
        },
    )
    assert res_short_desc.status_code == 422


@pytest.mark.asyncio
async def test_analysis_history_and_detail_persistence(client: AsyncClient, db_tables):
    """Verify that analysis runs are persisted and retrievable via history and detail endpoints."""
    token, user_id = await create_user_and_token(client, "history_tester@example.com")
    resume_id = await create_test_resume(
        user_id=uuid.UUID(user_id),
        raw_text="Developer with Python and FastAPI.",
        skills=["Python", "FastAPI"],
    )

    # 1. Run analysis
    match_res = await client.post(
        "/api/v1/analysis/match",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "resume_id": str(resume_id),
            "job_title": "FastAPI Specialist",
            "company": "API Solutions",
            "job_description": "We need Python and FastAPI developers.",
        },
    )
    assert match_res.status_code == 201
    analysis_id = match_res.json()["analysis_id"]

    # 2. Retrieve history list
    history_res = await client.get(
        "/api/v1/analysis/history",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert history_res.status_code == 200
    history_items = history_res.json()
    assert len(history_items) >= 1
    assert any(item["id"] == analysis_id for item in history_items)

    # 3. Retrieve single analysis detail
    detail_res = await client.get(
        f"/api/v1/analysis/{analysis_id}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert detail["id"] == analysis_id
    assert detail["overall_score"] == 100.0
    assert "FastAPI" in detail["matching_skills"]
    assert "Python" in detail["matching_skills"]
