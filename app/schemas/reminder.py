from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime


class ReminderCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str | None = None

    reminder_type: str = Field(
        default="Custom",
        max_length=50
    )

    due_date: datetime

    priority: str = Field(
        default="Medium",
        max_length=20
    )


class ReminderUpdate(BaseModel):
    title: str | None = Field(
        default=None,
        min_length=2,
        max_length=200
    )

    description: str | None = None
    reminder_type: str | None = Field(
        default=None,
        max_length=50
    )

    due_date: datetime | None = None

    status: str | None = Field(
        default=None,
        max_length=30
    )

    priority: str | None = Field(
        default=None,
        max_length=20
    )


class ReminderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str
    description: str | None
    reminder_type: str
    due_date: datetime
    status: str
    priority: str
    created_at: datetime
    updated_at: datetime | None
