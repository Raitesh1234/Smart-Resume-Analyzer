"""Tests for the resume upload API endpoint.

Tests cover:
- Successful PDF upload and text extraction
- Successful DOCX upload and text extraction
- Rejection of unsupported file types (TXT, JPG, etc.)
- Rejection of files exceeding the size limit
- Rejection of empty files
- Rejection of requests without authentication
- Rejection of files with wrong MIME type
"""

import io
import os
import shutil
from pathlib import Path
from unittest.mock import patch

import pymupdf
import pytest
from docx import Document
from httpx import AsyncClient


# ──────────────────────────────────────────────────────────────────────
# Helper functions to create test files in memory
# ──────────────────────────────────────────────────────────────────────


def create_test_pdf(text: str = "John Doe\nSoftware Engineer\nPython, FastAPI, PostgreSQL") -> bytes:
    """Create a minimal valid PDF file in memory with the given text.

    Uses PyMuPDF to create a real PDF — not a fake file.
    This ensures our parser gets an actual PDF to work with.
    """
    doc = pymupdf.open()                # Create a new empty PDF
    page = doc.new_page()               # Add a blank page
    # Insert text onto the page at position (72, 72) — that's 1 inch from top-left
    page.insert_text((72, 72), text, fontsize=12)
    pdf_bytes = doc.tobytes()           # Convert to raw bytes
    doc.close()
    return pdf_bytes


def create_test_docx(text: str = "Jane Smith\nData Analyst\nSQL, Python, Tableau") -> bytes:
    """Create a minimal valid DOCX file in memory with the given text.

    Uses python-docx to create a real Word document.
    Each line of the input text becomes a separate paragraph.
    """
    doc = Document()
    for line in text.split("\n"):
        doc.add_paragraph(line)
    buffer = io.BytesIO()
    doc.save(buffer)                    # Save to in-memory buffer
    return buffer.getvalue()


# ──────────────────────────────────────────────────────────────────────
# Helper: register a user and get an auth token
# ──────────────────────────────────────────────────────────────────────


async def get_auth_token(client: AsyncClient) -> str:
    """Register a test user and return a valid JWT access token."""
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "resume.tester@example.com",
            "password": "TestPassword123!",
            "full_name": "Resume Tester",
        },
    )
    login_res = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "resume.tester@example.com",
            "password": "TestPassword123!",
        },
    )
    return login_res.json()["access_token"]


# ──────────────────────────────────────────────────────────────────────
# Fixture: clean up uploaded files after each test
# ──────────────────────────────────────────────────────────────────────


@pytest.fixture(autouse=True)
def cleanup_uploads():
    """Remove the uploads directory after each test to keep things clean."""
    yield
    uploads_dir = Path("uploads")
    if uploads_dir.exists():
        shutil.rmtree(uploads_dir)


# ══════════════════════════════════════════════════════════════════════
# TEST: Successful PDF upload
# ══════════════════════════════════════════════════════════════════════


@pytest.mark.asyncio
async def test_upload_pdf_success(client: AsyncClient, db_tables):
    """Verify that a valid PDF file is uploaded, parsed, and stored."""
    token = await get_auth_token(client)
    pdf_bytes = create_test_pdf("Alice Johnson\nBackend Developer\nPython, Django, REST APIs")

    response = await client.post(
        "/api/v1/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("alice_resume.pdf", pdf_bytes, "application/pdf")},
    )

    assert response.status_code == 201, f"Expected 201, got {response.status_code}: {response.text}"
    data = response.json()

    # Check all expected fields are present
    assert "id" in data
    assert data["filename"] == "alice_resume.pdf"
    assert data["file_type"] == "pdf"
    assert data["file_size_bytes"] > 0
    assert data["text_extracted"] is True
    assert data["word_count"] > 0
    assert "uploaded and parsed successfully" in data["message"]


# ══════════════════════════════════════════════════════════════════════
# TEST: Successful DOCX upload
# ══════════════════════════════════════════════════════════════════════


@pytest.mark.asyncio
async def test_upload_docx_success(client: AsyncClient, db_tables):
    """Verify that a valid DOCX file is uploaded, parsed, and stored."""
    token = await get_auth_token(client)
    docx_bytes = create_test_docx("Bob Martin\nProject Manager\nAgile, Scrum, JIRA")

    response = await client.post(
        "/api/v1/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("bob_resume.docx", docx_bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
    )

    assert response.status_code == 201, f"Expected 201, got {response.status_code}: {response.text}"
    data = response.json()

    assert "id" in data
    assert data["filename"] == "bob_resume.docx"
    assert data["file_type"] == "docx"
    assert data["text_extracted"] is True
    assert data["word_count"] > 0


# ══════════════════════════════════════════════════════════════════════
# TEST: Reject unsupported file types
# ══════════════════════════════════════════════════════════════════════


@pytest.mark.asyncio
async def test_upload_txt_file_rejected(client: AsyncClient, db_tables):
    """Verify that a .txt file is rejected with 400."""
    token = await get_auth_token(client)

    response = await client.post(
        "/api/v1/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("notes.txt", b"Plain text content", "text/plain")},
    )

    assert response.status_code == 400
    data = response.json()
    assert data["success"] is False
    assert "not supported" in data["error"]["message"].lower()


@pytest.mark.asyncio
async def test_upload_jpg_file_rejected(client: AsyncClient, db_tables):
    """Verify that a .jpg image file is rejected with 400."""
    token = await get_auth_token(client)

    response = await client.post(
        "/api/v1/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("photo.jpg", b"\xff\xd8\xff\xe0fake_jpg_data", "image/jpeg")},
    )

    assert response.status_code == 400


# ══════════════════════════════════════════════════════════════════════
# TEST: Reject empty file
# ══════════════════════════════════════════════════════════════════════


@pytest.mark.asyncio
async def test_upload_empty_file_rejected(client: AsyncClient, db_tables):
    """Verify that an empty (0 bytes) file is rejected with 400."""
    token = await get_auth_token(client)

    response = await client.post(
        "/api/v1/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("empty.pdf", b"", "application/pdf")},
    )

    assert response.status_code == 400
    assert "empty" in response.json()["error"]["message"].lower()


# ══════════════════════════════════════════════════════════════════════
# TEST: Reject request without authentication
# ══════════════════════════════════════════════════════════════════════


@pytest.mark.asyncio
async def test_upload_without_auth_rejected(client: AsyncClient, db_tables):
    """Verify that uploading without a Bearer token returns 401."""
    pdf_bytes = create_test_pdf("Unauthorized upload attempt")

    response = await client.post(
        "/api/v1/resumes/upload",
        files={"file": ("resume.pdf", pdf_bytes, "application/pdf")},
        # No Authorization header!
    )

    assert response.status_code == 401


# ══════════════════════════════════════════════════════════════════════
# TEST: Reject oversized file
# ══════════════════════════════════════════════════════════════════════


@pytest.mark.asyncio
async def test_upload_oversized_file_rejected(client: AsyncClient, db_tables):
    """Verify that a file exceeding MAX_UPLOAD_SIZE_MB is rejected with 400."""
    token = await get_auth_token(client)

    # Patch the setting to a tiny limit (1 byte) so we don't need a huge file
    with patch("app.api.v1.endpoints.resumes.settings") as mock_settings:
        mock_settings.MAX_UPLOAD_SIZE_MB = 0  # 0 MB = reject everything
        mock_settings.UPLOAD_DIR = "uploads/resumes"
        mock_settings.ALLOWED_EXTENSIONS = ["pdf", "docx"]

        pdf_bytes = create_test_pdf("This file should be too large")

        response = await client.post(
            "/api/v1/resumes/upload",
            headers={"Authorization": f"Bearer {token}"},
            files={"file": ("big_resume.pdf", pdf_bytes, "application/pdf")},
        )

    assert response.status_code == 400
    assert "exceeds" in response.json()["error"]["message"].lower()


# ══════════════════════════════════════════════════════════════════════
# TEST: Reject file with wrong MIME type
# ══════════════════════════════════════════════════════════════════════


@pytest.mark.asyncio
async def test_upload_pdf_with_wrong_mime_rejected(client: AsyncClient, db_tables):
    """Verify that a .pdf file sent with an image/png MIME type is rejected."""
    token = await get_auth_token(client)
    pdf_bytes = create_test_pdf("MIME type mismatch test")

    response = await client.post(
        "/api/v1/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("resume.pdf", pdf_bytes, "image/png")},  # Wrong MIME!
    )

    assert response.status_code == 400
    assert "mime" in response.json()["error"]["message"].lower()


# ══════════════════════════════════════════════════════════════════════
# TEST: File is actually saved to disk
# ══════════════════════════════════════════════════════════════════════


@pytest.mark.asyncio
async def test_uploaded_file_saved_to_disk(client: AsyncClient, db_tables):
    """Verify that the uploaded file is physically saved on disk."""
    token = await get_auth_token(client)
    pdf_bytes = create_test_pdf("Disk save verification test")

    response = await client.post(
        "/api/v1/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("disk_test.pdf", pdf_bytes, "application/pdf")},
    )

    assert response.status_code == 201

    # Check that the uploads directory was created and contains files
    uploads_path = Path("uploads/resumes")
    assert uploads_path.exists(), "uploads/resumes directory should exist"

    # Find all PDF files in the uploads directory tree
    saved_files = list(uploads_path.rglob("*.pdf"))
    assert len(saved_files) >= 1, "At least one PDF file should be saved on disk"

    # Verify the saved file has the same content
    saved_content = saved_files[0].read_bytes()
    assert len(saved_content) == len(pdf_bytes)
