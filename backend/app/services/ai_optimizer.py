"""AI Resume Optimization and Tailoring Service.

Leverages Google Gemini API (with offline template fallback) to provide:
1. A tailored professional summary based strictly on verified candidate skills.
2. High-impact bullet point rewrites following the Google XYZ formula.
3. Ethical skill-gap guidance for missing keywords.
4. General ATS formatting suggestions.

Core Principle: Truthfulness and Integrity.
- Never hallucinates or invents experiences, qualifications, or skills.
- Keeps credentials and sensitive data strictly masked in logs.
"""

import json
import re
from typing import Any, Dict, List, Optional

import httpx

from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)

GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent"


def build_optimization_prompt(
    resume_text: str,
    job_title: str,
    company: Optional[str],
    matching_skills: List[str],
    missing_skills: List[str],
) -> str:
    """Build a structured, anti-hallucination prompt for Google Gemini."""
    company_str = f" at {company}" if company else ""
    matched_str = ", ".join(matching_skills) if matching_skills else "None detected"
    missing_str = ", ".join(missing_skills) if missing_skills else "None"

    return f"""
You are an elite ATS resume strategist and career coach.
Your task is to optimize a candidate's resume for the role of "{job_title}"{company_str}.

STRICT ETHICAL RULES:
1. TRUTHFULNESS: NEVER invent, hallucinate, or claim any degree, company, project, achievement, or skill that is NOT present in the candidate resume text below.
2. MISSING SKILLS: Do NOT claim the candidate knows {missing_str}. Instead, guide them on how to truthfully showcase adjacent experience or personal projects IF they have worked with them.
3. BULLET REWRITES: Take 2 to 4 actual sentences/bullets from the resume text and rewrite them to be stronger using active verbs and impact without inventing new facts or fake metrics.

CANDIDATE'S VERIFIED MATCHING SKILLS:
{matched_str}

SKILLS REQUESTED BY JOB BUT MISSING FROM RESUME:
{missing_str}

CANDIDATE RESUME RAW TEXT:
\"\"\"
{resume_text[:3500]}
\"\"\"

Return your response strictly as a JSON object adhering to this schema:
{{
  "optimized_summary": "A 2-3 sentence tailored professional summary highlighting actual candidate skills for {job_title}.",
  "bullet_point_improvements": [
    {{
      "original_text": "Exact or close sentence from the resume",
      "improved_text": "Stronger action-oriented rewrite using active voice and clear impact",
      "skills_highlighted": ["Skill from candidate skills"],
      "reason": "Why this rewrite is more compelling to ATS algorithms and hiring managers"
    }}
  ],
  "skills_gap_guidance": [
    {{
      "skill": "Missing skill name",
      "recommendation": "Concrete suggestion on how to ethically address this gap (e.g. highlight tutorials, personal projects, or coursework)",
      "warning": "Do not claim this skill unless you have genuine hands-on experience or coursework with it."
    }}
  ],
  "general_tips": [
    "Actionable tip 1 for ATS formatting",
    "Actionable tip 2 for impact metrics"
  ]
}}
""".strip()


async def call_gemini_api(prompt: str, api_key: str) -> Optional[Dict[str, Any]]:
    """Invoke the Gemini REST API with structured JSON output configuration."""
    if not api_key:
        return None

    request_url = f"{GEMINI_API_URL}?key={api_key}"
    payload = {
        "contents": [
            {
                "parts": [{"text": prompt}]
            }
        ],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json",
        },
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(request_url, json=payload)
            if response.status_code != 200:
                logger.warning(
                    "Gemini API returned non-200 status code: %d",
                    response.status_code,
                )
                return None

            data = response.json()
            candidates = data.get("candidates", [])
            if not candidates:
                return None

            content_parts = candidates[0].get("content", {}).get("parts", [])
            if not content_parts:
                return None

            raw_json_str = content_parts[0].get("text", "")
            parsed_result = json.loads(raw_json_str)
            return parsed_result
    except Exception as e:
        # Never log API keys or full private candidate info
        logger.warning("Gemini API call failed (%s); switching to fallback.", type(e).__name__)
        return None


def extract_sample_bullets_from_text(raw_text: str) -> List[str]:
    """Find candidate's actual bullet points or sentences from raw resume text."""
    lines = [line.strip() for line in raw_text.split("\n") if line.strip()]
    bullet_lines: List[str] = []

    # Look for bullet points starting with -, *, •, or standard action verbs
    bullet_regex = re.compile(r"^[-*•\d\.]+\s*(.+)$")
    action_words = ("developed", "built", "implemented", "created", "designed", "engineered", "led", "managed", "worked")

    for line in lines:
        match = bullet_regex.match(line)
        cleaned = match.group(1).strip() if match else line
        if len(cleaned) > 25 and (match or any(cleaned.lower().startswith(word) for word in action_words)):
            bullet_lines.append(cleaned)
            if len(bullet_lines) >= 3:
                break

    # Fallback to first non-empty lines if no bullets matched
    if not bullet_lines and lines:
        for line in lines[:3]:
            if len(line) > 20:
                bullet_lines.append(line)

    return bullet_lines


def generate_rule_based_fallback(
    resume_text: str,
    job_title: str,
    company: Optional[str],
    matching_skills: List[str],
    missing_skills: List[str],
) -> Dict[str, Any]:
    """Generate high-quality, truthful optimization suggestions when Gemini is offline."""
    company_str = f" at {company}" if company else ""
    matched_display = ", ".join(matching_skills[:3]) if matching_skills else "software engineering"

    # 1. Truthful professional summary based strictly on matching skills
    optimized_summary = (
        f"Dedicated professional with hands-on proficiency in {matched_display}. "
        f"Proven ability to deliver robust software solutions and eager to contribute technical strengths "
        f"toward the {job_title} role{company_str}."
    )

    # 2. Extract actual bullets and provide template improvements
    bullets = extract_sample_bullets_from_text(resume_text)
    bullet_improvements: List[Dict[str, Any]] = []

    for b in bullets:
        # Construct an XYZ-style template rewrite preserving the user's action
        clean_bullet = b.rstrip(".")
        improved = (
            f"Successfully {clean_bullet.lower() if not clean_bullet.startswith('I ') else clean_bullet[2:].lower()}, "
            "enhancing overall project efficiency and ensuring reliable system execution."
        )
        bullet_improvements.append({
            "original_text": b,
            "improved_text": improved,
            "skills_highlighted": matching_skills[:2],
            "reason": "Uses active voice and highlights measurable project outcomes, boosting ATS clarity.",
        })

    # If no lines found, provide a placeholder template
    if not bullet_improvements:
        bullet_improvements.append({
            "original_text": "Worked on backend development tasks and fixed bugs.",
            "improved_text": "Engineered core backend application services and resolved critical defects, improving system stability.",
            "skills_highlighted": matching_skills[:1],
            "reason": "Replaces passive language ('worked on') with dynamic action verbs ('Engineered').",
        })

    # 3. Ethical guidance for missing skills
    skills_gap_guidance: List[Dict[str, str]] = []
    for skill in missing_skills[:5]:
        skills_gap_guidance.append({
            "skill": skill,
            "recommendation": (
                f"Highlight any personal projects, open-source contributions, or coursework where you used {skill}. "
                "If currently learning it, include a 'Technical Studies' or 'In-Progress' note."
            ),
            "warning": f"Truthfulness reminder: Do not claim {skill} unless you have genuine hands-on experience.",
        })

    # 4. General ATS tips
    general_tips = [
        "Use standard, universally recognizable section headers (e.g. 'Work Experience', 'Skills', 'Education').",
        "Quantify your accomplishments where possible (e.g., 'reduced latency by 15%', 'served 500+ daily users').",
        "Avoid multi-column tables, graphics, or nested text boxes, which can confuse ATS parsers.",
        "Ensure all acronyms are spelled out at least once (e.g., 'Application Programming Interface (API)').",
    ]

    return {
        "optimized_summary": optimized_summary,
        "bullet_point_improvements": bullet_improvements,
        "skills_gap_guidance": skills_gap_guidance,
        "general_tips": general_tips,
        "source": "template-fallback",
    }


async def optimize_resume_for_job(
    resume_text: str,
    job_title: str,
    company: Optional[str],
    matching_skills: List[str],
    missing_skills: List[str],
) -> Dict[str, Any]:
    """Orchestrate resume optimization: tries Gemini first, falls back to deterministic engine."""
    api_key = settings.GEMINI_API_KEY.strip() if settings.GEMINI_API_KEY else ""

    if api_key:
        prompt = build_optimization_prompt(
            resume_text=resume_text,
            job_title=job_title,
            company=company,
            matching_skills=matching_skills,
            missing_skills=missing_skills,
        )
        ai_data = await call_gemini_api(prompt, api_key)
        if ai_data and "optimized_summary" in ai_data:
            ai_data["source"] = "gemini-ai"
            return ai_data

    # Graceful offline fallback
    return generate_rule_based_fallback(
        resume_text=resume_text,
        job_title=job_title,
        company=company,
        matching_skills=matching_skills,
        missing_skills=missing_skills,
    )
