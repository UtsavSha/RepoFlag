from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.finding import Finding
from app.models.scan import Scan
from app.models.repository import Repository
from app.models.user import User
from app.api.auth import get_current_user

from app.ai.explainer import generate_finding_explanation
from app.ai.recommender import extract_code_snippet, generate_code_fix  # <-- NEW IMPORT

router = APIRouter(prefix="/api/ai", tags=["AI Assistant"])


@router.get("/explain/{finding_id}")
def explain_finding(
    finding_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Generates a human-readable explanation for a specific vulnerability."""
    finding = db.query(Finding).filter(Finding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found")

    explanation = generate_finding_explanation(
        finding_desc=finding.description,
        severity=finding.severity,
        filepath=finding.file_path
    )

    return {
        "finding_id": finding.id,
        "scanner": finding.scanner_name,
        "file_path": finding.file_path,
        "ai_explanation": explanation
    }


@router.get("/recommend/{finding_id}")
def recommend_fix(
    finding_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Extracts the vulnerable code snippet and generates an AI auto-remediation patch and Git diff.
    """
    finding = db.query(Finding).filter(Finding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found")

    scan = db.query(Scan).filter(Scan.id == finding.scan_id).first()
    repo = db.query(Repository).filter(Repository.id ==
                                       scan.repository_id).first() if scan else None
    repo_url = repo.url if repo else ""

    # Safely check if raw_data exists on the model; if not, fall back to GitHub/local fetch!
    raw_payload = getattr(finding, "raw_data", None)

    # 1. Extract the code surrounding the bug
    code_snippet = extract_code_snippet(
        repo_url=repo_url,
        file_path=finding.file_path,
        line_number=finding.line_number,
        raw_data=raw_payload
    )

    # 2. Generate the structured patch via Gemini
    patch_data = generate_code_fix(
        finding_desc=finding.description,
        severity=finding.severity,
        file_path=finding.file_path,
        line_number=finding.line_number,
        code_snippet=code_snippet
    )

    return {
        "finding_id": finding.id,
        "scanner": finding.scanner_name,
        "severity": finding.severity,
        "file_path": finding.file_path,
        "line_number": finding.line_number,
        "remediation": patch_data
    }
