from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.ai_decision_memory import AIDecisionMemory
from app.utils.dependencies import get_current_user


router = APIRouter(
    prefix="/api/ai-decision-memory",
    tags=["AI Decision Memory"]
)


# REQUEST SCHEMAS

class DecisionCreate(BaseModel):
    recommendation_title: str = Field(min_length=1, max_length=255)
    recommendation_details: Optional[str] = None
    priority: Optional[str] = None


class GeneratedRecommendationSave(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    priority: Optional[str] = None
    problem: Optional[str] = None
    reason: Optional[str] = None
    suggested_action: Optional[str] = None
    expected_benefit: Optional[str] = None


class DecisionUpdate(BaseModel):
    owner_decision: Literal[
        "pending",
        "accepted",
        "rejected"
    ]


class OutcomeUpdate(BaseModel):
    action_taken: Optional[str] = None
    outcome_notes: Optional[str] = None
    outcome_status: Literal[
        "improved",
        "no_change",
        "worsened"
    ]


# COMMON SAVE FUNCTION

def save_decision(
    db: Session,
    user_id: int,
    title: str,
    details: Optional[str],
    priority: Optional[str]
):
    decision = AIDecisionMemory(
        user_id=user_id,
        recommendation_title=title,
        recommendation_details=details,
        priority=priority,
        owner_decision="pending",
        outcome_status="not_recorded"
    )

    db.add(decision)
    db.commit()
    db.refresh(decision)

    return decision


# CREATE MANUAL DECISION

@router.post("/create")
def create_decision(
    data: DecisionCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    decision = save_decision(
        db,
        current_user.id,
        data.recommendation_title,
        data.recommendation_details,
        data.priority
    )

    return {
        "message": "AI recommendation saved successfully",
        "decision_id": decision.id,
        "recommendation_title": decision.recommendation_title,
        "owner_decision": decision.owner_decision,
        "outcome_status": decision.outcome_status
    }


# SAVE GENERATED AI RECOMMENDATION WITH DUPLICATE CHECK

@router.post("/save-generated")
def save_generated_recommendation(
    data: GeneratedRecommendationSave,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    cleaned_title = " ".join(data.title.split())

    existing_decisions = (
        db.query(AIDecisionMemory)
        .filter(
            AIDecisionMemory.user_id == current_user.id,
            AIDecisionMemory.owner_decision.in_(
                ["pending", "accepted"]
            )
        )
        .order_by(AIDecisionMemory.created_at.desc())
        .all()
    )

    normalized_title = cleaned_title.casefold()

    for existing in existing_decisions:
        existing_title = " ".join(
            existing.recommendation_title.split()
        ).casefold()

        if existing_title == normalized_title:
            return {
                "message": "Duplicate recommendation detected. Existing record returned.",
                "duplicate": True,
                "decision_id": existing.id,
                "recommendation_title": existing.recommendation_title,
                "owner_decision": existing.owner_decision,
                "outcome_status": existing.outcome_status
            }

    details = (
        f"Problem: {data.problem or 'Not specified'}\n"
        f"Reason: {data.reason or 'Not specified'}\n"
        f"Suggested action: {data.suggested_action or 'Not specified'}\n"
        f"Expected benefit: {data.expected_benefit or 'Not specified'}"
    )

    decision = save_decision(
        db,
        current_user.id,
        cleaned_title,
        details,
        data.priority
    )

    return {
        "message": "Generated AI recommendation saved successfully",
        "duplicate": False,
        "decision_id": decision.id,
        "recommendation_title": decision.recommendation_title,
        "owner_decision": decision.owner_decision,
        "outcome_status": decision.outcome_status
    }


# LIST ALL DECISIONS

@router.get("/list")
def list_decisions(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    decisions = (
        db.query(AIDecisionMemory)
        .filter(
            AIDecisionMemory.user_id == current_user.id
        )
        .order_by(AIDecisionMemory.created_at.desc())
        .all()
    )

    return {
        "total_decisions": len(decisions),
        "decisions": [
            {
                "id": item.id,
                "recommendation_title": item.recommendation_title,
                "recommendation_details": item.recommendation_details,
                "priority": item.priority,
                "owner_decision": item.owner_decision,
                "action_taken": item.action_taken,
                "outcome_notes": item.outcome_notes,
                "outcome_status": item.outcome_status,
                "created_at": item.created_at,
                "updated_at": item.updated_at
            }
            for item in decisions
        ]
    }


# ACCEPT / REJECT / PENDING DECISION

@router.patch("/{decision_id}/decision")
def update_decision(
    decision_id: int,
    data: DecisionUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    decision = (
        db.query(AIDecisionMemory)
        .filter(
            AIDecisionMemory.id == decision_id,
            AIDecisionMemory.user_id == current_user.id
        )
        .first()
    )

    if not decision:
        raise HTTPException(
            status_code=404,
            detail="Decision not found"
        )

    decision.owner_decision = data.owner_decision

    db.commit()
    db.refresh(decision)

    return {
        "message": "Owner decision updated successfully",
        "decision_id": decision.id,
        "owner_decision": decision.owner_decision
    }


# RECORD BUSINESS OUTCOME

@router.patch("/{decision_id}/outcome")
def update_outcome(
    decision_id: int,
    data: OutcomeUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    decision = (
        db.query(AIDecisionMemory)
        .filter(
            AIDecisionMemory.id == decision_id,
            AIDecisionMemory.user_id == current_user.id
        )
        .first()
    )

    if not decision:
        raise HTTPException(
            status_code=404,
            detail="Decision not found"
        )

    if decision.owner_decision != "accepted":
        raise HTTPException(
            status_code=400,
            detail="Only accepted decisions can have an outcome recorded"
        )

    decision.action_taken = data.action_taken
    decision.outcome_notes = data.outcome_notes
    decision.outcome_status = data.outcome_status

    db.commit()
    db.refresh(decision)

    return {
        "message": "Business outcome recorded successfully",
        "decision_id": decision.id,
        "outcome_status": decision.outcome_status
    }
