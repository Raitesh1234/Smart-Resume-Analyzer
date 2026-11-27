"""Resume upload, retrieval, update, and deletion API endpoints.

This module handles:
1. POST /api/v1/resumes/upload: Upload, validate, parse, and score a PDF/DOCX resume.
2. GET /api/v1/resumes/: List all resumes for the authenticated user.
3. GET /api/v1/resumes/{resume_id}: Retrieve detailed resume metadata, score, text, and analysis.
4. PATCH /api/v1/resumes/{resume_id}: Rename a resume and/or replace its file with re-parsing and re-scoring.
5. DELETE /api/v1/resumes/{resume_id}: Delete a resume and its associated files and analysis records.
"""

import os
import uuid
from pathlib import Path
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, File, Request, UploadFile, status
from starlette.datastructures import UploadFile as StarletteUploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.core.exceptions import BadRequestError, NotFoundError
from app.core.logging import get_logger
from app.models.analysis import Analysis
from app.models.resume import Resume
from app.models.user import User
from app.schemas.resume import (
    ResumeListItem,
    ResumeResponse,
    ResumeUploadResponse,
)
from app.services.resume_parser import extract_text, get_parsing_summary
from app.services.resume_scorer import score_resume

logger = get_logger(__name__)

router = APIRouter()

# ──────────────────────────────────────────────────────────────────────
# Allowed file types — both extensions and MIME types
# ──────────────────────────────────────────────────────────────────────
ALLOWED_EXTENSIONS = {"pdf", "docx"}
ALLOWED_MIME_TYPES = {
    "application/pdf",  # PDF
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",  # DOCX
}


def _get_file_extension(filename: str) -> str:
    """Extract and normalize the file extension from a filename.

    Example: "resume.PDF" → "pdf", "cv.DOCX" → "docx"
    """
    if not filename or "." not in filename:
        return ""
    return filename.rsplit(".", 1)[-1].lower()


def _validate_upload_file(file: UploadFile) -> str:
    """Validate the uploaded file before processing."""
    if not file.filename:
        raise BadRequestError("Uploaded file must have a filename")

    extension = _get_file_extension(file.filename)
    if extension not in ALLOWED_EXTENSIONS:
        raise BadRequestError(
            f"File type '.{extension}' is not supported. Only PDF and DOCX files are accepted.",
            details={"allowed_extensions": list(ALLOWED_EXTENSIONS)},
        )

    if file.content_type and file.content_type not in ALLOWED_MIME_TYPES:
        raise BadRequestError(
            f"Invalid MIME type '{file.content_type}'. "
            "Expected 'application/pdf' or Word document MIME type.",
            details={
                "received_mime_type": file.content_type,
                "allowed_mime_types": list(ALLOWED_MIME_TYPES),
            },
        )

    return extension


def _validate_file_size(file_bytes: bytes) -> None:
    """Check that the file does not exceed the maximum allowed size."""
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(file_bytes) > max_bytes:
        size_mb = round(len(file_bytes) / (1024 * 1024), 2)
        raise BadRequestError(
            f"File size ({size_mb} MB) exceeds the maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB",
            details={
                "file_size_mb": size_mb,
                "max_size_mb": settings.MAX_UPLOAD_SIZE_MB,
            },
        )

    if len(file_bytes) == 0:
        raise BadRequestError("Uploaded file is empty (0 bytes)")


def _save_file_to_disk(file_bytes: bytes, user_id: uuid.UUID, extension: str) -> tuple[str, str]:
    """Save the uploaded file to disk with a unique filename."""
    unique_filename = f"{uuid.uuid4()}.{extension}"
    user_upload_dir = Path(settings.UPLOAD_DIR) / str(user_id)
    user_upload_dir.mkdir(parents=True, exist_ok=True)

    file_path = user_upload_dir / unique_filename
    file_path.write_bytes(file_bytes)

    logger.info("Saved upload to %s (%d bytes)", file_path, len(file_bytes))
    return unique_filename, str(file_path)


async def _build_resume_response(resume: Resume, db: AsyncSession) -> ResumeResponse:
    """Build a complete ResumeResponse object with scores and latest analysis."""
    # 1. Scoring details
    scoring_result = {"score": 0, "breakdown": {}, "matched_skills": [], "suggestions": []}
    if resume.raw_text:
        try:
            scoring_result = score_resume(resume.raw_text)
        except Exception:
            pass

    # 2. Latest ATS analysis if available
    analysis_stmt = (
        select(Analysis)
        .where(Analysis.resume_id == resume.id, Analysis.user_id == resume.user_id)
        .order_by(Analysis.created_at.desc())
    )
    analysis_res = await db.execute(analysis_stmt)
    latest_analysis = analysis_res.scalars().first()

    analysis_data = None
    if latest_analysis:
        analysis_data = {
            "id": str(latest_analysis.id),
            "overall_score": latest_analysis.overall_score,
            "ats_score": latest_analysis.ats_score,
            "matching_skills": latest_analysis.matching_skills,
            "missing_skills": latest_analysis.missing_skills,
            "recommendations": latest_analysis.recommendations,
            "detailed_breakdown": latest_analysis.detailed_breakdown,
            "created_at": latest_analysis.created_at.isoformat() if latest_analysis.created_at else None,
        }

    return ResumeResponse(
        id=resume.id,
        user_id=resume.user_id,
        filename=resume.filename,
        file_type=resume.file_type,
        file_size_bytes=resume.file_size_bytes,
        raw_text=resume.raw_text,
        parsed_data=resume.parsed_data or {},
        created_at=resume.created_at,
        updated_at=resume.updated_at,
        score=scoring_result.get("score"),
        score_breakdown=scoring_result.get("breakdown"),
        matched_skills=scoring_result.get("matched_skills"),
        suggestions=scoring_result.get("suggestions"),
        latest_analysis=analysis_data,
    )


# ──────────────────────────────────────────────────────────────────────
# POST /api/v1/resumes/upload
# ──────────────────────────────────────────────────────────────────────
@router.post(
    "/upload",
    response_model=ResumeUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a resume (PDF or DOCX)",
    description=(
        "Upload a PDF or DOCX resume file. The file is validated, saved to disk, "
        "and its text content is extracted and stored in the database. "
        "Requires authentication via Bearer token."
    ),
)
async def upload_resume(
    file: Annotated[UploadFile, File(description="Resume file (PDF or DOCX, max 10 MB)")],
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ResumeUploadResponse:
    """Upload and process a resume file."""
    # Step 1: Validate file type
    extension = _validate_upload_file(file)

    # Step 2: Read file bytes
    try:
        file_bytes = await file.read()
    except Exception as e:
        logger.error("Failed to read uploaded file: %s", str(e))
        raise BadRequestError("Failed to read the uploaded file") from e
    finally:
        await file.close()

    # Step 3: Validate file size
    _validate_file_size(file_bytes)

    # Step 4: Save to disk with unique name
    unique_filename, file_path = _save_file_to_disk(
        file_bytes, current_user.id, extension
    )

    # Step 5: Extract text from the file
    text_extracted = True
    raw_text = ""
    try:
        raw_text = extract_text(file_bytes, extension)
    except ValueError as e:
        logger.warning("Text extraction failed for %s: %s", file.filename, str(e))
        text_extracted = False
        raw_text = ""

    # Step 5.5: Calculate resume score
    try:
        scoring_result = score_resume(raw_text)
    except Exception:
        scoring_result = {
            "score": 0,
            "breakdown": {},
            "matched_skills": [],
            "suggestions": [],
        }

    # Step 6: Get parsing summary and store scoring details
    summary = get_parsing_summary(raw_text) if text_extracted else {}
    summary["score"] = scoring_result["score"]
    summary["score_breakdown"] = scoring_result["breakdown"]
    summary["matched_skills"] = scoring_result["matched_skills"]
    summary["suggestions"] = scoring_result["suggestions"]

    # Step 7: Create database record
    resume = Resume(
        user_id=current_user.id,
        filename=file.filename or unique_filename,
        file_path=file_path,
        file_type=extension,
        file_size_bytes=len(file_bytes),
        raw_text=raw_text,
        parsed_data=summary,
    )
    db.add(resume)
    await db.commit()
    await db.refresh(resume)

    logger.info(
        "Resume uploaded: id=%s, user=%s, file=%s, words=%d",
        resume.id, current_user.id, file.filename, summary.get("word_count", 0),
    )

    # Step 8: Return response
    return ResumeUploadResponse(
        id=resume.id,
        user_id=current_user.id,
        filename=file.filename or unique_filename,
        file_type=extension,
        file_size_bytes=len(file_bytes),
        text_extracted=text_extracted,
        word_count=summary.get("word_count", 0),
        score=scoring_result["score"],
        score_breakdown=scoring_result["breakdown"],
        matched_skills=scoring_result["matched_skills"],
        suggestions=scoring_result["suggestions"],
        message=(
            f"Resume '{file.filename}' uploaded and parsed successfully"
            if text_extracted
            else f"Resume '{file.filename}' uploaded but text extraction failed"
        ),
    )


# ──────────────────────────────────────────────────────────────────────
# GET /api/v1/resumes/
# ──────────────────────────────────────────────────────────────────────
@router.get(
    "/",
    response_model=list[ResumeListItem],
    summary="Get all uploaded resumes",
)
async def get_my_resumes(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[ResumeListItem]:
    """Get all resumes belonging to the logged-in user."""
    result = await db.execute(
        select(Resume)
        .where(Resume.user_id == current_user.id)
        .order_by(Resume.created_at.desc())
    )

    resumes = result.scalars().all()
    items: list[ResumeListItem] = []
    for r in resumes:
        score = None
        if isinstance(r.parsed_data, dict) and "score" in r.parsed_data:
            score = r.parsed_data["score"]
        elif r.raw_text:
            try:
                score = score_resume(r.raw_text).get("score")
            except Exception:
                score = 0

        items.append(
            ResumeListItem(
                id=r.id,
                user_id=r.user_id,
                filename=r.filename,
                file_type=r.file_type,
                file_size_bytes=r.file_size_bytes,
                created_at=r.created_at,
                score=score,
            )
        )

    return items


# ──────────────────────────────────────────────────────────────────────
# GET /api/v1/resumes/{resume_id}
# ──────────────────────────────────────────────────────────────────────
@router.get(
    "/{resume_id}",
    response_model=ResumeResponse,
    summary="Get resume details",
    description="Retrieve full metadata, score, extracted text, and latest ATS analysis for a resume.",
)
async def get_resume_by_id(
    resume_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ResumeResponse:
    """Get one resume belonging to the logged-in user."""
    result = await db.execute(
        select(Resume).where(
            Resume.id == resume_id,
            Resume.user_id == current_user.id,
        )
    )

    resume = result.scalar_one_or_none()
    if resume is None:
        raise NotFoundError("Resume not found")

    return await _build_resume_response(resume, db)


# ──────────────────────────────────────────────────────────────────────
# PATCH /api/v1/resumes/{resume_id}
# ──────────────────────────────────────────────────────────────────────
@router.patch(
    "/{resume_id}",
    response_model=ResumeResponse,
    summary="Update a resume (rename and/or replace file)",
    description=(
        "Update an existing resume for the authenticated owner. "
        "Supports renaming the document and/or uploading a replacement PDF/DOCX file "
        "with re-extraction and updated score calculation."
    ),
    openapi_extra={
        "requestBody": {
            "content": {
                "multipart/form-data": {
                    "schema": {
                        "type": "object",
                        "properties": {
                            "filename": {"type": "string", "description": "Updated resume filename"},
                            "file": {"type": "string", "format": "binary", "description": "Replacement PDF or DOCX file"},
                        },
                    }
                },
                "application/json": {
                    "schema": {
                        "type": "object",
                        "properties": {
                            "filename": {"type": "string", "description": "Updated resume filename"},
                        },
                    }
                },
            }
        }
    },
)
async def update_resume(
    resume_id: uuid.UUID,
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ResumeResponse:
    """Update resume filename and/or replace uploaded file."""
    result = await db.execute(
        select(Resume).where(
            Resume.id == resume_id,
            Resume.user_id == current_user.id,
        )
    )
    resume = result.scalar_one_or_none()
    if resume is None:
        raise NotFoundError("Resume not found")

    content_type = request.headers.get("content-type", "")
    new_filename: Optional[str] = None
    new_file: Optional[UploadFile] = None

    if "application/json" in content_type:
        try:
            body = await request.json()
        except Exception:
            raise BadRequestError("Invalid JSON payload")
        if not isinstance(body, dict):
            raise BadRequestError("Request body must be a JSON object")
        new_filename = body.get("filename")
    elif "multipart/form-data" in content_type or "application/x-www-form-urlencoded" in content_type:
        form = await request.form()
        val = form.get("filename")
        if isinstance(val, str):
            new_filename = val
        uploaded_file = form.get("file")
        if (
            isinstance(uploaded_file, (UploadFile, StarletteUploadFile))
            or (hasattr(uploaded_file, "filename") and hasattr(uploaded_file, "read"))
        ) and getattr(uploaded_file, "filename", None):
            new_file = uploaded_file
    else:
        # Fallback inspection
        try:
            form = await request.form()
            val = form.get("filename")
            if isinstance(val, str):
                new_filename = val
            uploaded_file = form.get("file")
            if (
                isinstance(uploaded_file, (UploadFile, StarletteUploadFile))
                or (hasattr(uploaded_file, "filename") and hasattr(uploaded_file, "read"))
            ) and getattr(uploaded_file, "filename", None):
                new_file = uploaded_file
        except Exception:
            pass

    if not new_filename and not new_file:
        raise BadRequestError("Please provide an updated filename or a replacement file")

    if new_filename is not None:
        cleaned_name = new_filename.strip()
        if not cleaned_name:
            raise BadRequestError("Filename cannot be blank")
        resume.filename = cleaned_name

    if new_file is not None:
        extension = _validate_upload_file(new_file)
        try:
            file_bytes = await new_file.read()
        except Exception as e:
            logger.error("Failed to read replacement file: %s", str(e))
            raise BadRequestError("Failed to read replacement file") from e
        finally:
            await new_file.close()

        _validate_file_size(file_bytes)

        # Remove old physical file if exists
        if resume.file_path:
            try:
                old_p = Path(resume.file_path)
                if old_p.exists():
                    old_p.unlink()
            except Exception as e:
                logger.warning("Could not delete old file %s: %s", resume.file_path, str(e))

        unique_filename, file_path = _save_file_to_disk(file_bytes, current_user.id, extension)

        text_extracted = True
        raw_text = ""
        try:
            raw_text = extract_text(file_bytes, extension)
        except ValueError as e:
            logger.warning("Text extraction failed for %s: %s", new_file.filename, str(e))
            text_extracted = False
            raw_text = ""

        try:
            scoring_result = score_resume(raw_text)
        except Exception:
            scoring_result = {
                "score": 0,
                "breakdown": {},
                "matched_skills": [],
                "suggestions": [],
            }

        summary = get_parsing_summary(raw_text) if text_extracted else {}
        summary["score"] = scoring_result["score"]
        summary["score_breakdown"] = scoring_result["breakdown"]
        summary["matched_skills"] = scoring_result["matched_skills"]
        summary["suggestions"] = scoring_result["suggestions"]

        resume.file_path = file_path
        resume.file_type = extension
        resume.file_size_bytes = len(file_bytes)
        resume.raw_text = raw_text
        resume.parsed_data = summary

        if not new_filename:
            resume.filename = new_file.filename or unique_filename

    await db.commit()
    await db.refresh(resume)

    return await _build_resume_response(resume, db)


@router.put(
    "/{resume_id}",
    response_model=ResumeResponse,
    include_in_schema=False,
)
async def update_resume_put(
    resume_id: uuid.UUID,
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ResumeResponse:
    """Alias for PUT /api/v1/resumes/{resume_id}."""
    return await update_resume(resume_id, request, current_user, db)


# ──────────────────────────────────────────────────────────────────────
# DELETE /api/v1/resumes/{resume_id}
# ──────────────────────────────────────────────────────────────────────
@router.delete(
    "/{resume_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a resume",
    description="Delete a resume and remove its associated files and analysis records. Requires authentication and resume ownership.",
)
async def delete_resume(
    resume_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    """Delete a resume by ID."""
    result = await db.execute(
        select(Resume).where(
            Resume.id == resume_id,
            Resume.user_id == current_user.id,
        )
    )
    resume = result.scalar_one_or_none()
    if resume is None:
        raise NotFoundError("Resume not found")

    # Remove stored physical file on disk
    if resume.file_path:
        try:
            file_p = Path(resume.file_path)
            if file_p.exists():
                file_p.unlink()
        except Exception as e:
            logger.warning("Could not delete file from disk %s: %s", resume.file_path, str(e))

    await db.delete(resume)
    await db.commit()

    return {"message": "Resume deleted successfully", "id": str(resume_id)}
