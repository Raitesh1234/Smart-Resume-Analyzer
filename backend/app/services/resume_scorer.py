import re


def score_resume(raw_text: str) -> dict:
    """
    Calculate a basic resume score out of 100.
    This is a rule-based score, not an official ATS score.
    """

    text = raw_text.lower()

    score = 0
    breakdown = {}
    suggestions = []

    # 1. Contact Information — 15 points
    contact_score = 0

    if re.search(r'[\w.-]+@[\w.-]+\.\w+', text):
        contact_score += 5
    else:
        suggestions.append("Add a valid email address.")

    if re.search(r'\b\d{10}\b', text):
        contact_score += 5
    else:
        suggestions.append("Add your contact number.")

    if "linkedin.com" in text or "github.com" in text:
        contact_score += 5
    else:
        suggestions.append("Add your LinkedIn or GitHub profile.")

    breakdown["contact_information"] = contact_score

    # 2. Resume Sections — 25 points
    sections = {
        "summary": ["summary", "objective", "profile"],
        "education": ["education", "academic"],
        "skills": ["skills", "technical skills"],
        "projects": ["projects", "project experience"],
        "experience": ["experience", "internship", "employment"],
    }

    section_score = 0

    for section, keywords in sections.items():
        if any(keyword in text for keyword in keywords):
            section_score += 5
        else:
            suggestions.append(f"Add a clear {section} section.")

    breakdown["resume_sections"] = section_score

    # 3. Technical Skills — 20 points
    technical_skills = [
        "python", "java", "javascript", "react", "node.js",
        "html", "css", "sql", "mongodb", "postgresql",
        "machine learning", "fastapi", "django", "git"
    ]

    matched_skills = [
        skill for skill in technical_skills if skill in text
    ]

    skill_score = min(len(matched_skills) * 2, 20)

    breakdown["technical_skills"] = skill_score

    if len(matched_skills) < 5:
        suggestions.append(
            "Include relevant technical skills that match your target job."
        )

    # 4. Projects — 20 points
    project_score = 0

    if "projects" in text:
        project_score += 10

    if any(word in text for word in [
        "developed", "built", "implemented", "created"
    ]):
        project_score += 10
    else:
        suggestions.append(
            "Describe what you personally built or implemented."
        )

    breakdown["projects"] = project_score

    # 5. Education — 10 points
    education_score = 0

    if any(word in text for word in [
        "bachelor", "b.tech", "btech", "degree", "university", "college"
    ]):
        education_score = 10
    else:
        suggestions.append("Add your educational qualifications.")

    breakdown["education"] = education_score

    # 6. Experience — 10 points
    experience_score = 0

    if any(word in text for word in [
        "internship", "intern", "work experience", "employment"
    ]):
        experience_score = 10
    else:
        suggestions.append(
            "Add internship, work experience, or relevant practical experience."
        )

    breakdown["experience"] = experience_score

    # Calculate final score
    score = sum(breakdown.values())

    return {
        "score": score,
        "maximum_score": 100,
        "breakdown": breakdown,
        "matched_skills": matched_skills,
        "suggestions": suggestions
    }
    
    
    