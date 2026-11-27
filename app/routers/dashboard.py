from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from decimal import Decimal

from app.database.connection import get_db
from app.models.user import User
from app.models.payment import Payment
from app.models.order import Order, OrderItem
from app.models.customer import Customer
from app.models.product import Product
from app.models.expense import Expense
from app.utils.dependencies import get_current_user


router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard & Reports"]
)


# 1. DASHBOARD SUMMARY
@router.get("/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total_revenue = db.query(
        func.coalesce(func.sum(Payment.amount), 0)
    ).filter(
        Payment.user_id == current_user.id,
        Payment.payment_status == "Completed"
    ).scalar()

    total_expenses = db.query(
        func.coalesce(func.sum(Expense.amount), 0)
    ).filter(
        Expense.user_id == current_user.id
    ).scalar()

    total_orders = db.query(Order).filter(
        Order.user_id == current_user.id
    ).count()

    total_customers = db.query(Customer).filter(
        Customer.user_id == current_user.id
    ).count()

    total_products = db.query(Product).filter(
        Product.user_id == current_user.id
    ).count()

    total_payments = db.query(Payment).filter(
        Payment.user_id == current_user.id,
        Payment.payment_status == "Completed"
    ).count()

    net_cash_flow = total_revenue - total_expenses

    return {
        "total_revenue": total_revenue,
        "total_expenses": total_expenses,
        "net_cash_flow": net_cash_flow,
        "total_orders": total_orders,
        "total_customers": total_customers,
        "total_products": total_products,
        "total_payments": total_payments
    }


# 2. MONTHLY SALES AND EXPENSE REPORT
@router.get("/monthly-report")
def get_monthly_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from collections import defaultdict

    monthly_data = defaultdict(
        lambda: {
            "revenue": 0,
            "expenses": 0
        }
    )

    revenue_records = db.query(
        func.date_format(
            Payment.payment_date, "%Y-%m"
        ).label("month"),
        func.sum(Payment.amount).label("revenue")
    ).filter(
        Payment.user_id == current_user.id,
        Payment.payment_status == "Completed"
    ).group_by(
        func.date_format(Payment.payment_date, "%Y-%m")
    ).all()

    for record in revenue_records:
        monthly_data[record.month]["revenue"] = record.revenue

    expense_records = db.query(
        func.date_format(
            Expense.expense_date, "%Y-%m"
        ).label("month"),
        func.sum(Expense.amount).label("expenses")
    ).filter(
        Expense.user_id == current_user.id
    ).group_by(
        func.date_format(Expense.expense_date, "%Y-%m")
    ).all()

    for record in expense_records:
        monthly_data[record.month]["expenses"] = record.expenses

    report = []

    for month in sorted(monthly_data.keys()):
        revenue = monthly_data[month]["revenue"]
        expenses = monthly_data[month]["expenses"]

        report.append({
            "month": month,
            "revenue": revenue,
            "expenses": expenses,
            "net_cash_flow": revenue - expenses
        })

    return {
        "total_months": len(report),
        "monthly_reports": report
    }


# 3. EXPENSE CATEGORY REPORT
@router.get("/expense-category-report")
def get_expense_category_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    records = db.query(
        Expense.category,
        func.sum(Expense.amount).label("total_amount"),
        func.count(Expense.id).label("total_transactions")
    ).filter(
        Expense.user_id == current_user.id
    ).group_by(
        Expense.category
    ).order_by(
        func.sum(Expense.amount).desc()
    ).all()

    return {
        "total_categories": len(records),
        "expense_categories": [
            {
                "category": record.category,
                "total_amount": record.total_amount,
                "total_transactions": record.total_transactions
            }
            for record in records
        ]
    }


# 4. PROFIT ANALYSIS
@router.get("/profit-analysis")
def get_profit_analysis(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Only Completed orders are included in finalized profit.
    items = db.query(
        OrderItem
    ).join(
        Order,
        OrderItem.order_id == Order.id
    ).filter(
        Order.user_id == current_user.id,
        Order.status == "Completed"
    ).all()

    total_sales = Decimal("0.00")
    known_cost_sales = Decimal("0.00")
    total_cost = Decimal("0.00")
    gross_profit = Decimal("0.00")

    items_missing_cost = 0

    for item in items:
        total_sales += item.line_total

        if item.unit_cost is None:
            items_missing_cost += 1
            continue

        item_cost = item.unit_cost * item.quantity

        known_cost_sales += item.line_total
        total_cost += item_cost
        gross_profit += item.line_total - item_cost

    if known_cost_sales > 0:
        profit_margin = (
            gross_profit / known_cost_sales
        ) * Decimal("100")
    else:
        profit_margin = Decimal("0.00")

    total_orders = db.query(
        Order
    ).filter(
        Order.user_id == current_user.id
    ).count()

    pending_orders = db.query(
        Order
    ).filter(
        Order.user_id == current_user.id,
        Order.status == "Pending"
    ).count()

    processing_orders = db.query(
        Order
    ).filter(
        Order.user_id == current_user.id,
        Order.status == "Processing"
    ).count()

    pending_sales_value = db.query(
        func.coalesce(func.sum(Order.total_amount), 0)
    ).filter(
        Order.user_id == current_user.id,
        Order.status == "Pending"
    ).scalar()

    processing_sales_value = db.query(
        func.coalesce(func.sum(Order.total_amount), 0)
    ).filter(
        Order.user_id == current_user.id,
        Order.status == "Processing"
    ).scalar()

    return {
        "total_orders": total_orders,
        "pending_orders": pending_orders,
        "processing_orders": processing_orders,
        "pending_sales_value": pending_sales_value,
        "processing_sales_value": processing_sales_value,
        "total_ordered_sales_value": total_sales,
        "sales_value_with_known_cost": known_cost_sales,
        "total_cost_of_goods_sold": total_cost,
        "gross_profit": gross_profit,
        "gross_profit_margin_percentage": round(
            profit_margin, 2
        ),
        "items_missing_cost": items_missing_cost,
        "profit_calculation_complete": items_missing_cost == 0
    }
