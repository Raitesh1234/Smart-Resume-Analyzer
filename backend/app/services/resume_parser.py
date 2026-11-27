"""Resume file parsing service.

Extracts raw text from uploaded PDF and DOCX resume files.
- PDF parsing uses PyMuPDF (imported as 'pymupdf')
- DOCX parsing uses python-docx (imported as 'docx')

This module is a pure service — it knows nothing about HTTP requests
or the database. It simply receives file bytes and returns text.
"""

from typing import Dict
import re

import pymupdf  # PyMuPDF — reads PDF files
from docx import Document  # python-docx — reads Word .docx files

from app.core.logging import get_logger

logger = get_logger(__name__)


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract all text content from a PDF file.

    How it works (step by step):
    1. Open the PDF from raw bytes in memory (no temp file needed).
    2. Loop through every page in the document.
    3. Extract the text from each page.
    4. Join all pages with newlines and strip extra whitespace.

    Args:
        file_bytes: The raw binary content of the uploaded PDF file.

    Returns:
        The extracted text as a single string.

    Raises:
        ValueError: If the PDF cannot be opened or contains no extractable text.
    """
    try:
        # Open PDF directly from bytes — no need to save to disk first
        doc = pymupdf.open(stream=file_bytes, filetype="pdf")
    except Exception as e:
        logger.error("Failed to open PDF: %s", str(e))
        raise ValueError(f"Cannot open PDF file: {e}") from e

    text_parts = []
    for page_num in range(len(doc)):
        page = doc[page_num]
        page_text = page.get_text()  # Extracts text from this page
        if page_text:
            text_parts.append(page_text.strip())

    doc.close()

    full_text = "\n\n".join(text_parts).strip()
    if not full_text:
        raise ValueError("PDF file contains no extractable text (it may be scanned/image-only)")

    logger.info("Extracted %d characters from PDF (%d pages)", len(full_text), len(text_parts))
    return full_text


def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract all text content from a DOCX (Word) file.

    How it works (step by step):
    1. Load the DOCX document from an in-memory bytes stream.
    2. Loop through every paragraph in the document.
    3. Collect non-empty paragraph text.
    4. Join them with newlines and strip whitespace.

    Args:
        file_bytes: The raw binary content of the uploaded DOCX file.

    Returns:
        The extracted text as a single string.

    Raises:
        ValueError: If the DOCX cannot be opened or contains no text.
    """
    import io

    try:
        # BytesIO wraps raw bytes to act like a file — python-docx needs this
        doc = Document(io.BytesIO(file_bytes))
    except Exception as e:
        logger.error("Failed to open DOCX: %s", str(e))
        raise ValueError(f"Cannot open DOCX file: {e}") from e

    text_parts = []
    for paragraph in doc.paragraphs:
        text = paragraph.text.strip()
        if text:  # Skip empty paragraphs
            text_parts.append(text)

    full_text = "\n".join(text_parts).strip()
    if not full_text:
        raise ValueError("DOCX file contains no extractable text")

    logger.info("Extracted %d characters from DOCX (%d paragraphs)", len(full_text), len(text_parts))
    return full_text


def extract_text(file_bytes: bytes, file_type: str) -> str:
    """Route to the correct parser based on file type.

    This is the main entry point that the API endpoint calls.
    It picks the right parser (PDF or DOCX) based on the file extension.

    Args:
        file_bytes: The raw binary content of the uploaded file.
        file_type: The file extension, either "pdf" or "docx".

    Returns:
        The extracted text as a single string.

    Raises:
        ValueError: If the file type is unsupported or parsing fails.
    """
    file_type_lower = file_type.lower().strip(".")

    if file_type_lower == "pdf":
        return extract_text_from_pdf(file_bytes)
    elif file_type_lower == "docx":
        return extract_text_from_docx(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: '{file_type}'. Only PDF and DOCX are accepted.")


def get_parsing_summary(raw_text: str) -> Dict[str, object]:
    """Create a basic summary of the parsed text.

    This gives quick metadata about what was extracted, useful for
    the API response and future AI analysis.

    Args:
        raw_text: The full extracted text from the resume.

    Returns:
        A dictionary with word_count, char_count, line_count, and a preview.
    """
    lines = [line for line in raw_text.split("\n") if line.strip()]
    words = raw_text.split()

    return {
        "word_count": len(words),
        "char_count": len(raw_text),
        "line_count": len(lines),
        "preview": raw_text[:500] + ("..." if len(raw_text) > 500 else ""),
        "skills": extract_skills(raw_text),
    }


def extract_skills(raw_text: str) -> list[str]:
    """
    Identify technical skills mentioned in resume text.
    """

    skills_database = [
        "Python", "Java", "JavaScript", "TypeScript", "C++", "C",
        "HTML", "CSS", "React", "Node.js", "Express.js",
        "MongoDB", "MySQL", "PostgreSQL", "SQL",
        "FastAPI", "Flask", "Django",
        "Machine Learning", "Deep Learning",
        "Artificial Intelligence", "NLP",
        "TensorFlow", "PyTorch", "Scikit-learn",
        "Git", "GitHub", "Docker", "AWS",
        "Azure", "Google Cloud", "Linux",
        "REST API", "Redis", "Bootstrap", "Tailwind CSS"
    ]

    text = raw_text.lower()

    found_skills = []

    for skill in skills_database:
        pattern = r"(?<!\w)" + re.escape(skill.lower()) + r"(?!\w)"

        if re.search(pattern, text):
            found_skills.append(skill)

    return found_skills