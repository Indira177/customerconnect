from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from decimal import Decimal


# PAYMENT CREATE
class PaymentCreate(BaseModel):
    order_id: int = Field(gt=0)

    amount: Decimal = Field(
        gt=0,
        max_digits=12,
        decimal_places=2
    )

    payment_method: str = Field(
        min_length=2,
        max_length=50
    )

    payment_status: str = Field(
        default="Completed",
        min_length=2,
        max_length=30
    )

    transaction_id: str | None = Field(
        default=None,
        max_length=150
    )

    notes: str | None = Field(
        default=None,
        max_length=500
    )


# PAYMENT RESPONSE
class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    order_id: int
    amount: Decimal
    payment_method: str
    payment_status: str
    transaction_id: str | None
    notes: str | None
    payment_date: datetime
    created_at: datetime
