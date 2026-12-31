from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.sql import func

from app.database.connection import Base


class AIDecisionMemory(Base):
    __tablename__ = "ai_decision_memory"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    recommendation_title = Column(String(255), nullable=False)

    recommendation_details = Column(Text, nullable=True)

    priority = Column(String(50), nullable=True)

    owner_decision = Column(
        String(50),
        nullable=False,
        default="pending"
    )

    action_taken = Column(Text, nullable=True)

    outcome_notes = Column(Text, nullable=True)

    outcome_status = Column(
        String(50),
        nullable=False,
        default="not_recorded"
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )
