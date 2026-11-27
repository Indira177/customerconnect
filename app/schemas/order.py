from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from decimal import Decimal


# ORDER ITEM CREATE
class OrderItemCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0)


# ORDER CREATE
class OrderCreate(BaseModel):
    customer_id: int = Field(gt=0)
    status: str = Field(default="Pending", min_length=2, max_length=30)
    delivery_date: datetime | None = None
    notes: str | None = Field(default=None, max_length=500)
    items: list[OrderItemCreate] = Field(min_length=1)


# ORDER ITEM RESPONSE
class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int | None
    item_name: str
    quantity: int
    unit_price: Decimal
    unit_cost: Decimal | None
    line_total: Decimal


# ORDER RESPONSE
class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    customer_id: int
    status: str
    total_amount: Decimal
    order_date: datetime
    delivery_date: datetime | None
    notes: str | None
    created_at: datetime
    items: list[OrderItemResponse]

    # PAYMENT DETAILS
    paid_amount: Decimal = Decimal("0.00")
    balance_amount: Decimal = Decimal("0.00")
    payment_status: str = "Unpaid"


# ORDER UPDATE
class OrderUpdate(BaseModel):
    status: str | None = Field(default=None, min_length=2, max_length=30)
    delivery_date: datetime | None = None
    notes: str | None = Field(default=None, max_length=500)
