"""Job Description ATS matching service.

This module provides business logic to compare candidate resume skills
against technical skill requirements extracted from a job description.

Key features:
1. Extracts required technical skills from job description text.
2. Normalizes skill aliases and casing (e.g., 'React.js' -> 'React', 'Postgres' -> 'PostgreSQL').
3. Eliminates duplicate skills.
4. Calculates a transparent match percentage: (matched_skills / job_skills) * 100.
5. Identifies matched, missing, and additional candidate skills.
6. Generates actionable recommendations.
"""

from typing import Any, Dict, List, Set
from app.services.resume_parser import extract_skills

# Canonical mapping for common skill name variations and aliases
SKILL_ALIASES: Dict[str, str] = {
    # Web & Frontend
    "react": "React",
    "react.js": "React",
    "reactjs": "React",
    "node": "Node.js",
    "node.js": "Node.js",
    "nodejs": "Node.js",
    "express": "Express.js",
    "express.js": "Express.js",
    "expressjs": "Express.js",
    "html": "HTML",
    "html5": "HTML",
    "css": "CSS",
    "css3": "CSS",
    "tailwind": "Tailwind CSS",
    "tailwind css": "Tailwind CSS",
    "tailwindcss": "Tailwind CSS",
    "bootstrap": "Bootstrap",
    
    # Languages
    "python": "Python",
    "java": "Java",
    "javascript": "JavaScript",
    "js": "JavaScript",
    "typescript": "TypeScript",
    "ts": "TypeScript",
    "c++": "C++",
    "cpp": "C++",
    "c": "C",
    
    # Databases
    "postgres": "PostgreSQL",
    "postgresql": "PostgreSQL",
    "sql": "SQL",
    "mysql": "MySQL",
    "mongo": "MongoDB",
    "mongodb": "MongoDB",
    "redis": "Redis",
    
    # Backend Frameworks
    "fastapi": "FastAPI",
    "flask": "Flask",
    "django": "Django",
    "rest api": "REST API",
    "rest": "REST API",
    "restful": "REST API",
    "restful api": "REST API",
    
    # AI / ML / Data Science
    "machine learning": "Machine Learning",
    "ml": "Machine Learning",
    "deep learning": "Deep Learning",
    "dl": "Deep Learning",
    "artificial intelligence": "Artificial Intelligence",
    "ai": "Artificial Intelligence",
    "nlp": "NLP",
    "natural language processing": "NLP",
    "tensorflow": "TensorFlow",
    "pytorch": "PyTorch",
    "scikit-learn": "Scikit-learn",
    "sklearn": "Scikit-learn",
    
    # DevOps & Cloud
    "docker": "Docker",
    "git": "Git",
    "github": "GitHub",
    "aws": "AWS",
    "amazon web services": "AWS",
    "azure": "Azure",
    "google cloud": "Google Cloud",
    "gcp": "Google Cloud",
    "linux": "Linux",
}


def normalize_skill(skill: str) -> str:
    """Normalize a skill string to its canonical display form.
    
    Examples:
        'react.js' -> 'React'
        'PYTHON'   -> 'Python'
        'postgres' -> 'PostgreSQL'
    """
    clean_skill = skill.strip().lower()
    return SKILL_ALIASES.get(clean_skill, skill.strip())


def normalize_skill_list(skills: List[str]) -> List[str]:
    """Normalize a list of skills, resolving aliases and removing duplicates.
    
    Preserves unique skills with proper casing.
    """
    seen: Set[str] = set()
    normalized: List[str] = []
    
    for s in skills:
        canonical = normalize_skill(s)
        canonical_key = canonical.lower()
        if canonical_key not in seen:
            seen.add(canonical_key)
            normalized.append(canonical)
            
    return normalized


def extract_job_skills(job_description_text: str) -> List[str]:
    """Extract and normalize all required technical skills from a job description."""
    raw_skills = extract_skills(job_description_text)
    return normalize_skill_list(raw_skills)


def calculate_match_score(matched_count: int, total_job_skills: int) -> float:
    """Calculate the transparent match percentage.
    
    Formula:
        (matched_skills / total_job_skills) * 100
        
    Returns 0.0 if the job description mentions no detectable skills.
    """
    if total_job_skills == 0:
        return 0.0
    return round((matched_count / total_job_skills) * 100.0, 1)


def generate_recommendations(
    match_score: float,
    matched_skills: List[str],
    missing_skills: List[str],
    total_job_skills: int,
) -> List[str]:
    """Generate clear, actionable suggestions based on skill matching gaps."""
    suggestions: List[str] = []

    if total_job_skills == 0:
        suggestions.append(
            "No specific technical skills from our taxonomy were detected in the job description. "
            "Please ensure you provide the full job requirements section for more detailed matching."
        )
        return suggestions

    # Score-based overall feedback
    if match_score == 100.0:
        suggestions.append(
            "Outstanding match! Your resume covers 100% of the technical skills requested in this job description."
        )
        suggestions.append(
            "Ensure each of these skills is supported by concrete project examples and measurable impact in your work experience."
        )
    elif match_score >= 75.0:
        suggestions.append(
            f"Strong match ({match_score}%)! You meet the majority of technical requirements for this position."
        )
    elif match_score >= 50.0:
        suggestions.append(
            f"Moderate match ({match_score}%). You meet several requirements, but key skill gaps may reduce ATS ranking."
        )
    else:
        suggestions.append(
            f"Low match ({match_score}%). Significant skill gaps detected between your resume and this job description."
        )

    # Missing skill suggestions
    if missing_skills:
        top_missing = missing_skills[:5]
        missing_str = ", ".join(top_missing)
        suggestions.append(
            f"Missing required skills: {missing_str}. "
            "If you have experience with these technologies, explicitly add them to your skills section and project bullets."
        )
        if len(missing_skills) > 5:
            additional_count = len(missing_skills) - 5
            suggestions.append(
                f"There are {additional_count} additional skills requested by the job that are not found on your resume."
            )

    return suggestions


def match_resume_to_job(
    resume_skills: List[str],
    job_description_text: str,
) -> Dict[str, Any]:
    """Compare candidate resume skills with job description requirements.
    
    Args:
        resume_skills: List of skills extracted from candidate resume.
        job_description_text: Raw job description text.
        
    Returns:
        Dictionary containing:
        - job_skills: Normalized list of required skills found in job posting
        - candidate_skills: Normalized list of candidate's resume skills
        - matching_skills: Skills present in both resume and job description
        - missing_skills: Skills in job description but missing from resume
        - additional_skills: Skills on candidate resume not requested in job
        - match_score: Transparent match percentage (0.0 - 100.0)
        - recommendations: List of actionable improvement suggestions
        - detailed_breakdown: Numerical metrics summary
    """
    # 1. Normalize candidate skills (handles casing and aliases)
    candidate_skills = normalize_skill_list(resume_skills)
    candidate_set = {s.lower(): s for s in candidate_skills}

    # 2. Extract and normalize skills from job description
    job_skills = extract_job_skills(job_description_text)
    job_set = {s.lower(): s for s in job_skills}

    # 3. Compute matching, missing, and additional skills
    matching_skills: List[str] = []
    missing_skills: List[str] = []

    for lower_skill, display_name in job_set.items():
        if lower_skill in candidate_set:
            matching_skills.append(display_name)
        else:
            missing_skills.append(display_name)

    additional_skills: List[str] = [
        display_name
        for lower_skill, display_name in candidate_set.items()
        if lower_skill not in job_set
    ]

    # Sort alphabetically for consistent, clean presentation
    matching_skills.sort()
    missing_skills.sort()
    additional_skills.sort()

    # 4. Calculate match score
    match_score = calculate_match_score(
        matched_count=len(matching_skills),
        total_job_skills=len(job_skills),
    )

    # 5. Generate recommendations
    recommendations = generate_recommendations(
        match_score=match_score,
        matched_skills=matching_skills,
        missing_skills=missing_skills,
        total_job_skills=len(job_skills),
    )

    # 6. Detailed breakdown dictionary
    detailed_breakdown = {
        "matched_skills_count": len(matching_skills),
        "missing_skills_count": len(missing_skills),
        "total_job_skills": len(job_skills),
        "total_resume_skills": len(candidate_skills),
        "additional_skills_count": len(additional_skills),
        "match_percentage": match_score,
    }

    return {
        "job_skills": job_skills,
        "candidate_skills": candidate_skills,
        "matching_skills": matching_skills,
        "missing_skills": missing_skills,
        "additional_skills": additional_skills,
        "match_score": match_score,
        "recommendations": recommendations,
        "detailed_breakdown": detailed_breakdown,
    }
