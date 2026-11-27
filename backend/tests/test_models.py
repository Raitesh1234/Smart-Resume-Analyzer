import pytest
from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models.analysis import Analysis
from app.models.job_description import JobDescription
from app.models.resume import Resume
from app.models.user import User


@pytest.mark.asyncio
async def test_full_model_relationships_and_cascades(db_tables):
    """Verify relational integrity across User, Resume, JobDescription, and Analysis."""
    async with AsyncSessionLocal() as session:
        # 1. Create User
        user = User(
            email="candidate@example.com",
            hashed_password="SampleHashedPassword123!",
            full_name="Candidate Name",
        )
        session.add(user)
        await session.flush()

        # 2. Create Resume
        resume = Resume(
            user_id=user.id,
            filename="candidate_resume.pdf",
            file_path="/uploads/candidate_resume.pdf",
            file_type="application/pdf",
            file_size_bytes=1048576,
            raw_text="Experienced Python and React developer with 5 years in SaaS.",
            parsed_data={"skills": ["Python", "FastAPI", "React", "PostgreSQL"]},
        )
        session.add(resume)
        await session.flush()

        # 3. Create Job Description
        jd = JobDescription(
            user_id=user.id,
            title="Senior Full-Stack Engineer",
            company="TechCorp",
            raw_text="Seeking Senior Full-Stack Engineer with Python, React, and AWS expertise.",
            required_skills=["Python", "React", "AWS", "Docker"],
        )
        session.add(jd)
        await session.flush()

        # 4. Create Analysis
        analysis = Analysis(
            user_id=user.id,
            resume_id=resume.id,
            job_description_id=jd.id,
            overall_score=85.0,
            ats_score=88.5,
            matching_skills=["Python", "React"],
            missing_skills=["AWS", "Docker"],
            recommendations=["Add AWS cloud architecture projects to work experience."],
            detailed_breakdown={
                "formatting": 90.0,
                "keywords": 82.0,
                "experience": 85.0,
            },
        )
        session.add(analysis)
        await session.commit()

        analysis_id = analysis.id
        resume_id = resume.id
        jd_id = jd.id
        user_id = user.id

    # 5. Verify records persisted
    async with AsyncSessionLocal() as session:
        fetched_analysis = (
            await session.execute(select(Analysis).where(Analysis.id == analysis_id))
        ).scalar_one_or_none()

        assert fetched_analysis is not None
        assert fetched_analysis.overall_score == 85.0
        assert fetched_analysis.ats_score == 88.5
        assert "Python" in fetched_analysis.matching_skills
        assert "AWS" in fetched_analysis.missing_skills
        assert fetched_analysis.detailed_breakdown["formatting"] == 90.0

    # 6. Verify Cascade Delete on User deletion
    async with AsyncSessionLocal() as session:
        u = (await session.execute(select(User).where(User.id == user_id))).scalar_one()
        await session.delete(u)
        await session.commit()

    # Ensure Resume, JobDescription, and Analysis were cascaded
    async with AsyncSessionLocal() as session:
        remaining_resumes = (
            await session.execute(select(Resume).where(Resume.id == resume_id))
        ).scalar_one_or_none()
        remaining_jds = (
            await session.execute(select(JobDescription).where(JobDescription.id == jd_id))
        ).scalar_one_or_none()
        remaining_analyses = (
            await session.execute(select(Analysis).where(Analysis.id == analysis_id))
        ).scalar_one_or_none()

        assert remaining_resumes is None
        assert remaining_jds is None
        assert remaining_analyses is None
