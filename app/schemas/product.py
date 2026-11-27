from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from decimal import Decimal


# PRODUCT CREATE
class ProductCreate(BaseModel):
    product_name: str = Field(min_length=2, max_length=200)

    category: str | None = Field(
        default=None,
        max_length=100
    )

    description: str | None = Field(
        default=None,
        max_length=500
    )

    cost_price: Decimal = Field(
        ge=0,
        max_digits=12,
        decimal_places=2
    )

    selling_price: Decimal = Field(
        ge=0,
        max_digits=12,
        decimal_places=2
    )

    stock_quantity: int = Field(ge=0)

    low_stock_threshold: int = Field(
        default=5,
        ge=0
    )

    supplier: str | None = Field(
        default=None,
        max_length=150
    )


# PRODUCT UPDATE
class ProductUpdate(BaseModel):
    product_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=200
    )

    category: str | None = Field(
        default=None,
        max_length=100
    )

    description: str | None = Field(
        default=None,
        max_length=500
    )

    cost_price: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2
    )

    selling_price: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2
    )

    stock_quantity: int | None = Field(
        default=None,
        ge=0
    )

    low_stock_threshold: int | None = Field(
        default=None,
        ge=0
    )

    supplier: str | None = Field(
        default=None,
        max_length=150
    )


# PRODUCT RESPONSE
class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    product_name: str
    category: str | None
    description: str | None
    cost_price: Decimal
    selling_price: Decimal
    stock_quantity: int
    low_stock_threshold: int
    supplier: str | None
    created_at: datetime
    updated_at: datetime
