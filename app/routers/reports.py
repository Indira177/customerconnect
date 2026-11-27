from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from decimal import Decimal

from app.database.connection import get_db
from app.models.order import Order
from app.models.payment import Payment
from app.models.expense import Expense
from app.utils.dependencies import get_current_user


router = APIRouter(
    prefix="/api/reports",
    tags=["Reports"]
)


@router.get("/summary")
def get_report_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    total_revenue = (
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter(
            Payment.user_id == current_user.id,
            Payment.payment_status == "Completed"
        )
        .scalar()
    )

    total_expenses = (
        db.query(func.coalesce(func.sum(Expense.amount), 0))
        .filter(Expense.user_id == current_user.id)
        .scalar()
    )

    total_orders = (
        db.query(func.count(Order.id))
        .filter(Order.user_id == current_user.id)
        .scalar()
    )

    net_profit = Decimal(str(total_revenue)) - Decimal(str(total_expenses))

    return {
        "total_revenue": float(total_revenue),
        "total_expenses": float(total_expenses),
        "net_profit": float(net_profit),
        "total_orders": total_orders
    }
