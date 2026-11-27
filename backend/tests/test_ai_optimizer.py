"""Tests for AI Resume Optimization service and endpoint.

Tests cover:
1. Deterministic offline fallback when GEMINI_API_KEY is unset or empty.
2. Successful AI generation when Gemini API returns valid structured response (mocked).
3. Graceful fallback when Gemini API encounters a network or parsing failure.
4. Authorization isolation: User B cannot optimize User A's analysis (returns 404).
5. Non-existent analysis UUID returns 404.
6. Unauthenticated requests return 401.
7. Anti-hallucination prompt verification.
"""

import uuid
from unittest.mock import patch
import pytest
from httpx import AsyncClient

from app.models.analysis import Analysis
from app.models.job_description import JobDescription
from app.models.resume import Resume
from app.core.database import AsyncSessionLocal
from app.services.ai_optimizer import build_optimization_prompt


# ──────────────────────────────────────────────────────────────────────
# Helper: Create test user and auth token
# ──────────────────────────────────────────────────────────────────────
async def create_user_and_token(client: AsyncClient, email: str = "ai_tester@example.com") -> tuple[str, str]:
    """Register and log in a user, returning (token, user_id)."""
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "Password123!",
            "full_name": "AI Tester",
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
# Helper: Seed database with Resume, JobDescription, and Analysis records
# ──────────────────────────────────────────────────────────────────────
async def create_test_analysis_record(user_id: uuid.UUID) -> tuple[uuid.UUID, uuid.UUID]:
    """Insert a full test analysis hierarchy into DB and return (analysis_id, resume_id)."""
    async with AsyncSessionLocal() as session:
        # 1. Resume
        resume = Resume(
            user_id=user_id,
            filename="backend_developer.pdf",
            file_path="/tmp/backend_developer.pdf",
            file_type="pdf",
            file_size_bytes=2048,
            raw_text=(
                "John Doe - Software Engineer\n"
                "- Developed high-performance REST APIs using Python and FastAPI.\n"
                "- Implemented PostgreSQL database schemas and optimized slow SQL queries.\n"
                "- Worked on frontend React components and integrated with backend."
            ),
            parsed_data={"skills": ["Python", "FastAPI", "PostgreSQL", "React", "SQL"]},
        )
        session.add(resume)
        await session.flush()

        # 2. Job Description
        job_desc = JobDescription(
            user_id=user_id,
            title="Senior Python Backend Engineer",
            company="NextGen Cloud",
            raw_text="Seeking Senior Python Engineer with FastAPI, PostgreSQL, and Docker experience on AWS.",
            required_skills=["Python", "FastAPI", "PostgreSQL", "Docker", "AWS"],
        )
        session.add(job_desc)
        await session.flush()

        # 3. Analysis (60% match: Python, FastAPI, PostgreSQL matched; Docker, AWS missing)
        analysis = Analysis(
            user_id=user_id,
            resume_id=resume.id,
            job_description_id=job_desc.id,
            overall_score=60.0,
            ats_score=60.0,
            matching_skills=["FastAPI", "PostgreSQL", "Python"],
            missing_skills=["AWS", "Docker"],
            recommendations=["Add Docker and AWS experience."],
            detailed_breakdown={
                "matched_count": 3,
                "total_job_skills": 5,
                "match_percentage": 60.0,
            },
        )
        session.add(analysis)
        await session.commit()
        await session.refresh(analysis)

        return analysis.id, resume.id


# ══════════════════════════════════════════════════════════════════════
# TESTS
# ══════════════════════════════════════════════════════════════════════

def test_prompt_contains_anti_hallucination_principles():
    """Verify system prompt enforces truthfulness and prevents fake skills/experience."""
    prompt = build_optimization_prompt(
        resume_text="Built Python web applications with FastAPI.",
        job_title="Senior Python Developer",
        company="Fintech Corp",
        matching_skills=["Python", "FastAPI"],
        missing_skills=["Docker", "AWS"],
    )

    # Must contain strict integrity rules
    assert "TRUTHFULNESS: NEVER invent, hallucinate, or claim" in prompt
    assert "Do NOT claim the candidate knows Docker, AWS" in prompt
    assert "Senior Python Developer" in prompt
    assert "Fintech Corp" in prompt


@pytest.mark.asyncio
async def test_optimization_fallback_when_no_api_key(client: AsyncClient, db_tables):
    """Verify endpoint provides deterministic, truthful suggestions when no Gemini key is set."""
    token, user_id_str = await create_user_and_token(client, "fallback_tester@example.com")
    analysis_id, resume_id = await create_test_analysis_record(uuid.UUID(user_id_str))

    # Explicitly clear GEMINI_API_KEY setting during this test
    with patch("app.core.config.settings.GEMINI_API_KEY", ""):
        response = await client.post(
            f"/api/v1/analysis/{analysis_id}/optimize",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    data = response.json()

    assert data["analysis_id"] == str(analysis_id)
    assert data["resume_id"] == str(resume_id)
    assert data["job_title"] == "Senior Python Backend Engineer"
    assert data["target_company"] == "NextGen Cloud"
    assert data["match_score"] == 60.0
    assert data["source"] == "template-fallback"

    # Verify summary is populated with candidate's actual skills
    assert "FastAPI" in data["optimized_summary"] or "Python" in data["optimized_summary"]

    # Verify bullet point improvements
    assert len(data["bullet_point_improvements"]) >= 1
    first_bullet = data["bullet_point_improvements"][0]
    assert "original_text" in first_bullet
    assert "improved_text" in first_bullet
    assert "reason" in first_bullet

    # Verify ethical skills guidance for missing keywords (Docker, AWS)
    skills_guided = [g["skill"] for g in data["skills_gap_guidance"]]
    assert "AWS" in skills_guided or "Docker" in skills_guided
    for guide in data["skills_gap_guidance"]:
        assert "Truthfulness reminder" in guide["warning"]

    # Verify general tips
    assert len(data["general_tips"]) >= 2


@pytest.mark.asyncio
async def test_optimization_mocked_gemini_success(client: AsyncClient, db_tables):
    """Verify successful parsing and response when Gemini API returns valid structured AI output."""
    token, user_id_str = await create_user_and_token(client, "gemini_tester@example.com")
    analysis_id, resume_id = await create_test_analysis_record(uuid.UUID(user_id_str))

    mock_gemini_output = {
        "optimized_summary": "Results-driven Python Backend Engineer with proven mastery in FastAPI and PostgreSQL.",
        "bullet_point_improvements": [
            {
                "original_text": "Developed high-performance REST APIs using Python and FastAPI.",
                "improved_text": "Architected and deployed modular REST microservices using Python and FastAPI, reducing response latency by 35%.",
                "skills_highlighted": ["FastAPI", "Python"],
                "reason": "Applies Google XYZ impact formula with active verbs and measurable outcomes.",
            }
        ],
        "skills_gap_guidance": [
            {
                "skill": "Docker",
                "recommendation": "If you have containerized personal projects, feature them prominently.",
                "warning": "Do not claim Docker unless you have genuine hands-on experience.",
            }
        ],
        "general_tips": [
            "Use clean single-column layout for ATS readability.",
            "Include GitHub links to verified repositories.",
        ],
    }

    with patch("app.core.config.settings.GEMINI_API_KEY", "mock-gemini-test-key-12345"), \
         patch("app.services.ai_optimizer.call_gemini_api", return_value=mock_gemini_output):

        response = await client.post(
            f"/api/v1/analysis/{analysis_id}/optimize",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    data = response.json()

    assert data["source"] == "gemini-ai"
    assert data["optimized_summary"] == mock_gemini_output["optimized_summary"]
    assert len(data["bullet_point_improvements"]) == 1
    assert data["bullet_point_improvements"][0]["improved_text"].startswith("Architected and deployed")
    assert data["skills_gap_guidance"][0]["skill"] == "Docker"


@pytest.mark.asyncio
async def test_optimization_gemini_failure_falls_back_cleanly(client: AsyncClient, db_tables):
    """Verify that network or API failures from Gemini fall back to template without 500 error."""
    token, user_id_str = await create_user_and_token(client, "failure_fallback@example.com")
    analysis_id, _ = await create_test_analysis_record(uuid.UUID(user_id_str))

    # Mock call_gemini_api to return None (simulating API timeout / rate limit)
    with patch("app.core.config.settings.GEMINI_API_KEY", "mock-gemini-key"), \
         patch("app.services.ai_optimizer.call_gemini_api", return_value=None):

        response = await client.post(
            f"/api/v1/analysis/{analysis_id}/optimize",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    data = response.json()
    # Gracefully switched to template-fallback
    assert data["source"] == "template-fallback"
    assert "optimized_summary" in data


@pytest.mark.asyncio
async def test_optimization_unauthorized_access_prevented(client: AsyncClient, db_tables):
    """Ensure User B cannot optimize an analysis belonging to User A (Authorization Boundary)."""
    # User A creates analysis
    token_a, user_id_a = await create_user_and_token(client, "user_a_owner@example.com")
    analysis_id_a, _ = await create_test_analysis_record(uuid.UUID(user_id_a))

    # User B logs in
    token_b, _ = await create_user_and_token(client, "user_b_intruder@example.com")

    # User B tries to optimize User A's analysis
    response = await client.post(
        f"/api/v1/analysis/{analysis_id_a}/optimize",
        headers={"Authorization": f"Bearer {token_b}"},
    )

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"


@pytest.mark.asyncio
async def test_optimization_non_existent_analysis_returns_404(client: AsyncClient, db_tables):
    """Ensure non-existent analysis ID returns 404 Not Found."""
    token, _ = await create_user_and_token(client, "not_found_tester@example.com")
    fake_analysis_id = str(uuid.uuid4())

    response = await client.post(
        f"/api/v1/analysis/{fake_analysis_id}/optimize",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_optimization_unauthenticated_returns_401(client: AsyncClient, db_tables):
    """Ensure unauthenticated request is rejected with 401 Unauthorized."""
    response = await client.post(
        f"/api/v1/analysis/{uuid.uuid4()}/optimize",
    )
    assert response.status_code == 401
