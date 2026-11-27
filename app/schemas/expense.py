from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from decimal import Decimal


class ExpenseCreate(BaseModel):
    expense_title: str = Field(min_length=2, max_length=200)

    category: str = Field(min_length=2, max_length=100)

    amount: Decimal = Field(
        gt=0,
        max_digits=12,
        decimal_places=2
    )

    payment_method: str = Field(
        min_length=2,
        max_length=50
    )

    expense_date: datetime | None = None

    description: str | None = Field(
        default=None,
        max_length=500
    )


class ExpenseUpdate(BaseModel):
    expense_title: str | None = Field(
        default=None,
        min_length=2,
        max_length=200
    )

    category: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    amount: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=12,
        decimal_places=2
    )

    payment_method: str | None = Field(
        default=None,
        min_length=2,
        max_length=50
    )

    expense_date: datetime | None = None

    description: str | None = Field(
        default=None,
        max_length=500
    )


class ExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    expense_title: str
    category: str
    amount: Decimal
    payment_method: str
    expense_date: datetime
    description: str | None
    created_at: datetime
    updated_at: datetime
