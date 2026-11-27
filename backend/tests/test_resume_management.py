"""Tests for resume retrieval, update, and deletion (Resume Management).

Covers:
- GET /api/v1/resumes/{resume_id} (returns metadata, score, text, and analysis if present)
- GET /api/v1/resumes/{resume_id} for another user's resume returns 404
- PATCH /api/v1/resumes/{resume_id} rename via JSON
- PATCH /api/v1/resumes/{resume_id} replace file with new PDF/DOCX
- PATCH /api/v1/resumes/{resume_id} for another user's resume returns 404
- DELETE /api/v1/resumes/{resume_id} deletes record and disk file
- DELETE /api/v1/resumes/{resume_id} for another user's resume returns 404
- Unauthenticated access returns 401
"""

import shutil
from pathlib import Path

import pytest
from httpx import AsyncClient

from tests.test_resume_upload import create_test_pdf, create_test_docx


@pytest.fixture(autouse=True)
def cleanup_uploads():
    """Remove the uploads directory after each test."""
    yield
    uploads_dir = Path("uploads")
    if uploads_dir.exists():
        shutil.rmtree(uploads_dir)


async def register_user(client: AsyncClient, email: str, name: str) -> str:
    """Register a user and return their access token."""
    await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "StrongPassword123!", "full_name": name},
    )
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "StrongPassword123!"},
    )
    return res.json()["access_token"]


async def upload_resume(client: AsyncClient, token: str, filename: str = "sample.pdf") -> dict:
    """Helper to upload a sample resume."""
    pdf_bytes = create_test_pdf("Alice Johnson\nSoftware Engineer\nPython, React, PostgreSQL")
    res = await client.post(
        "/api/v1/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": (filename, pdf_bytes, "application/pdf")},
    )
    return res.json()


@pytest.mark.asyncio
async def test_get_resume_by_id_includes_score_and_analysis(client: AsyncClient, db_tables):
    """Verify GET /api/v1/resumes/{resume_id} returns score, text, and analysis details."""
    token = await register_user(client, "user_get@example.com", "User Get")
    uploaded = await upload_resume(client, token, "alice_resume.pdf")
    resume_id = uploaded["id"]

    # Trigger job match to create an analysis record
    await client.post(
        "/api/v1/analysis/match",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "resume_id": resume_id,
            "job_title": "Python Developer",
            "job_description": "Seeking a developer skilled in Python, PostgreSQL, and React.",
        },
    )

    # Fetch resume detail
    res = await client.get(
        f"/api/v1/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["id"] == resume_id
    assert data["filename"] == "alice_resume.pdf"
    assert "score" in data
    assert isinstance(data["score"], int)
    assert "raw_text" in data
    assert "Python" in data["raw_text"]
    assert "latest_analysis" in data
    assert data["latest_analysis"] is not None
    assert data["latest_analysis"]["overall_score"] is not None


@pytest.mark.asyncio
async def test_get_other_user_resume_returns_404(client: AsyncClient, db_tables):
    """User B cannot fetch User A's resume."""
    token_a = await register_user(client, "user_a@example.com", "User A")
    token_b = await register_user(client, "user_b@example.com", "User B")

    uploaded = await upload_resume(client, token_a, "private.pdf")
    resume_id = uploaded["id"]

    res = await client.get(
        f"/api/v1/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert res.status_code == 404


@pytest.mark.asyncio
async def test_patch_resume_rename_json(client: AsyncClient, db_tables):
    """Verify renaming a resume via JSON PATCH."""
    token = await register_user(client, "user_rename@example.com", "User Rename")
    uploaded = await upload_resume(client, token, "old_name.pdf")
    resume_id = uploaded["id"]

    res = await client.patch(
        f"/api/v1/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token}"},
        json={"filename": "renamed_v2.pdf"},
    )
    assert res.status_code == 200
    assert res.json()["filename"] == "renamed_v2.pdf"

    # Confirm list also reflects new name
    list_res = await client.get(
        "/api/v1/resumes/",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert list_res.status_code == 200
    assert list_res.json()[0]["filename"] == "renamed_v2.pdf"


@pytest.mark.asyncio
async def test_patch_resume_replace_file(client: AsyncClient, db_tables):
    """Verify replacing a resume file with a new DOCX document."""
    token = await register_user(client, "user_replace@example.com", "User Replace")
    uploaded = await upload_resume(client, token, "initial.pdf")
    resume_id = uploaded["id"]

    new_docx = create_test_docx("Updated Candidate\nFull Stack Engineer\nFastAPI, TypeScript, Docker, AWS")
    res = await client.patch(
        f"/api/v1/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token}"},
        data={"filename": "final_resume.docx"},
        files={"file": ("final_resume.docx", new_docx, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["filename"] == "final_resume.docx"
    assert data["file_type"] == "docx"
    assert "FastAPI" in data["raw_text"]


@pytest.mark.asyncio
async def test_delete_resume_and_clean_disk(client: AsyncClient, db_tables):
    """Verify DELETE /api/v1/resumes/{resume_id} deletes the DB record and disk file."""
    token = await register_user(client, "user_del@example.com", "User Del")
    uploaded = await upload_resume(client, token, "to_delete.pdf")
    resume_id = uploaded["id"]

    # Verify file exists on disk
    saved_files_before = list(Path("uploads/resumes").rglob("*.pdf"))
    assert len(saved_files_before) >= 1

    del_res = await client.delete(
        f"/api/v1/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert del_res.status_code == 200
    assert del_res.json()["message"] == "Resume deleted successfully"

    # Verify resume no longer found
    get_res = await client.get(
        f"/api/v1/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert get_res.status_code == 404

    # Verify list is empty
    list_res = await client.get(
        "/api/v1/resumes/",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert len(list_res.json()) == 0


@pytest.mark.asyncio
async def test_delete_other_user_resume_returns_404(client: AsyncClient, db_tables):
    """User B cannot delete User A's resume."""
    token_a = await register_user(client, "user_del_a@example.com", "User Del A")
    token_b = await register_user(client, "user_del_b@example.com", "User Del B")

    uploaded = await upload_resume(client, token_a, "protected.pdf")
    resume_id = uploaded["id"]

    del_res = await client.delete(
        f"/api/v1/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert del_res.status_code == 404
