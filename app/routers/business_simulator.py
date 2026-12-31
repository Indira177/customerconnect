from decimal import Decimal, InvalidOperation

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.utils.dependencies import get_current_user

from app.models.user import User
from app.models.product import Product
from app.models.order import Order
from app.models.payment import Payment
from app.models.expense import Expense


router = APIRouter(
    prefix="/api/business-simulator",
    tags=["Business Simulator"]
)


class PriceScenario(BaseModel):
    product_id: int
    new_selling_price: Decimal = Field(gt=0)


class SalesScenario(BaseModel):
    product_id: int
    additional_units: int = Field(gt=0, le=100000)


class ExpenseScenario(BaseModel):
    expense_reduction: Decimal = Field(gt=0)


class CollectionScenario(BaseModel):
    collection_amount: Decimal = Field(gt=0)


def get_product(db, user_id, product_id):
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.user_id == user_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found."
        )

    return product


def to_money(value):
    return round(float(value), 2)


# ==========================================
# 1. PRICE CHANGE SIMULATOR
# ==========================================

@router.post("/price-change")
def simulate_price_change(
    request: PriceScenario,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = get_product(
        db,
        current_user.id,
        request.product_id
    )

    current_price = Decimal(str(product.selling_price))
    cost_price = Decimal(str(product.cost_price))
    new_price = Decimal(str(request.new_selling_price))

    current_profit = current_price - cost_price
    new_profit = new_price - cost_price

    price_difference = new_price - current_price
    profit_difference = new_profit - current_profit

    return {
        "scenario": "Price Change",
        "product_name": product.product_name,
        "currency": "INR",

        "current_selling_price": to_money(current_price),
        "proposed_selling_price": to_money(new_price),

        "current_unit_profit": to_money(current_profit),
        "proposed_unit_profit": to_money(new_profit),

        "price_change": to_money(price_difference),
        "unit_profit_change": to_money(profit_difference),

        "profit_margin_percentage": (
            to_money((new_profit / new_price) * 100)
            if new_price > 0 else 0
        ),

        "note": (
            "This is a per-unit comparison. It assumes unit cost remains "
            "unchanged and does not predict changes in customer demand."
        ),

        "database_modified": False
    }


# ==========================================
# 2. ADDITIONAL SALES SIMULATOR
# ==========================================

@router.post("/additional-sales")
def simulate_additional_sales(
    request: SalesScenario,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = get_product(
        db,
        current_user.id,
        request.product_id
    )

    stock = int(product.stock_quantity or 0)

    if request.additional_units > stock:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Only {stock} units are currently available. "
                "The proposed quantity exceeds available stock."
            )
        )

    selling_price = Decimal(str(product.selling_price))
    cost_price = Decimal(str(product.cost_price))
    quantity = Decimal(request.additional_units)

    projected_revenue = selling_price * quantity
    projected_cost = cost_price * quantity
    projected_profit = projected_revenue - projected_cost

    return {
        "scenario": "Additional Sales",
        "product_name": product.product_name,
        "currency": "INR",

        "additional_units": request.additional_units,
        "available_stock": stock,
        "remaining_stock_after_scenario": (
            stock - request.additional_units
        ),

        "projected_revenue": to_money(projected_revenue),
        "projected_product_cost": to_money(projected_cost),
        "projected_gross_profit": to_money(projected_profit),

        "note": (
            "This is a hypothetical calculation, not a confirmed sale. "
            "It assumes all proposed units sell at the current price "
            "and cost. It excludes other operating expenses."
        ),

        "database_modified": False
    }


# ==========================================
# 3. EXPENSE REDUCTION SIMULATOR
# ==========================================

@router.post("/expense-reduction")
def simulate_expense_reduction(
    request: ExpenseScenario,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total_expenses = db.query(
        __import__("sqlalchemy").func.coalesce(
            __import__("sqlalchemy").func.sum(Expense.amount),
            0
        )
    ).filter(
        Expense.user_id == current_user.id
    ).scalar()

    current_expenses = Decimal(str(total_expenses or 0))
    reduction = Decimal(str(request.expense_reduction))

    if reduction > current_expenses:
        raise HTTPException(
            status_code=400,
            detail=(
                "Proposed expense reduction cannot exceed "
                "recorded total expenses."
            )
        )

    projected_expenses = current_expenses - reduction

    return {
        "scenario": "Expense Reduction",
        "currency": "INR",

        "recorded_total_expenses": to_money(current_expenses),
        "proposed_expense_reduction": to_money(reduction),
        "projected_total_expenses": to_money(projected_expenses),

        "potential_savings": to_money(reduction),

        "note": (
            "This scenario uses all recorded expenses, not only the last "
            "30 days. Savings are hypothetical until expenses actually change."
        ),

        "database_modified": False
    }


# ==========================================
# 4. OUTSTANDING COLLECTION SIMULATOR
# ==========================================

@router.post("/outstanding-collection")
def simulate_outstanding_collection(
    request: CollectionScenario,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    orders = db.query(Order).filter(
        Order.user_id == current_user.id,
        Order.status.isnot(None)
    ).all()

    outstanding_total = Decimal("0")

    for order in orders:
        if (order.status or "").strip().lower() == "cancelled":
            continue

        paid = db.query(
            __import__("sqlalchemy").func.coalesce(
                __import__("sqlalchemy").func.sum(Payment.amount),
                0
            )
        ).filter(
            Payment.order_id == order.id,
            Payment.user_id == current_user.id,
            __import__("sqlalchemy").func.lower(
                __import__("sqlalchemy").func.trim(
                    Payment.payment_status
                )
            ) == "completed"
        ).scalar()

        order_balance = (
            Decimal(str(order.total_amount or 0))
            - Decimal(str(paid or 0))
        )

        outstanding_total += max(
            order_balance,
            Decimal("0")
        )

    collection = Decimal(str(request.collection_amount))

    if collection > outstanding_total:
        raise HTTPException(
            status_code=400,
            detail=(
                "Proposed collection cannot exceed "
                "the currently calculated outstanding balance."
            )
        )

    remaining = outstanding_total - collection

    return {
        "scenario": "Outstanding Collection",
        "currency": "INR",

        "current_outstanding": to_money(outstanding_total),
        "hypothetical_collection": to_money(collection),
        "remaining_outstanding": to_money(remaining),

        "potential_cash_inflow": to_money(collection),

        "note": (
            "This is a hypothetical collection scenario. "
            "No payment record is created."
        ),

        "database_modified": False
    }
