from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey
)
from sqlalchemy.sql import func

from app.database.connection import Base


class Reminder(Base):
    __tablename__ = "reminders"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    title = Column(String(200), nullable=False)

    description = Column(Text, nullable=True)

    reminder_type = Column(
        String(50),
        nullable=False,
        default="Custom"
    )

    due_date = Column(DateTime, nullable=False)

    status = Column(
        String(30),
        nullable=False,
        default="Pending"
    )

    priority = Column(
        String(20),
        nullable=False,
        default="Medium"
    )

    created_at = Column(
        DateTime,
        server_default=func.now()
    )

    updated_at = Column(
        DateTime,
        server_default=func.now(),
        onupdate=func.now()
    )
