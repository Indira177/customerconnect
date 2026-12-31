from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database.connection import get_db
from app.utils.dependencies import get_current_user

from app.models.user import User
from app.models.customer import Customer
from app.models.order import Order
from app.models.payment import Payment
from app.models.product import Product
from app.models.expense import Expense


router = APIRouter(
    prefix="/api/business-health",
    tags=["Business Health"]
)


def money(value):
    return float(value or 0)


def active_order_filter():
    return func.lower(func.trim(Order.status)) != "cancelled"


@router.get("/overview")
def business_health_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.id

    now = datetime.now(timezone.utc)
    last_30_days = now - timedelta(days=30)

    # 1. Active sales
    sales = db.query(
        func.coalesce(func.sum(Order.total_amount), 0)
    ).filter(
        Order.user_id == user_id,
        Order.order_date >= last_30_days,
        active_order_filter()
    ).scalar()

    order_count = db.query(
        func.count(Order.id)
    ).filter(
        Order.user_id == user_id,
        Order.order_date >= last_30_days,
        active_order_filter()
    ).scalar() or 0

    # 2. Collections
    collections = db.query(
        func.coalesce(func.sum(Payment.amount), 0)
    ).join(
        Order,
        Order.id == Payment.order_id
    ).filter(
        Payment.user_id == user_id,
        func.lower(func.trim(Payment.payment_status)) == "completed",
        Order.order_date >= last_30_days,
        active_order_filter()
    ).scalar()

    # 3. Expenses
    expenses = db.query(
        func.coalesce(func.sum(Expense.amount), 0)
    ).filter(
        Expense.user_id == user_id,
        Expense.expense_date >= last_30_days
    ).scalar()

    sales = Decimal(str(sales or 0))
    collections = Decimal(str(collections or 0))
    expenses = Decimal(str(expenses or 0))

    outstanding = max(sales - collections, Decimal("0"))
    net_cash_flow = collections - expenses

    # 4. Financial health score (40 points)
    if collections > 0 and expenses <= collections:
        financial_score = 40
    elif collections > 0:
        financial_score = 25
    elif sales > 0:
        financial_score = 15
    else:
        financial_score = 10

    # 5. Customer health score (20 points)
    total_customers = db.query(
        func.count(Customer.id)
    ).filter(
        Customer.user_id == user_id
    ).scalar() or 0

    customers_with_orders = db.query(
        func.count(func.distinct(Order.customer_id))
    ).filter(
        Order.user_id == user_id,
        Order.customer_id.isnot(None),
        active_order_filter()
    ).scalar() or 0

    if total_customers == 0:
        customer_score = 5
    else:
        customer_activity = (
            customers_with_orders / total_customers
        )

        customer_score = round(
            20 * customer_activity
        )

    # 6. Sales health score (20 points)
    if order_count >= 10:
        sales_score = 20
    elif order_count >= 5:
        sales_score = 15
    elif order_count > 0:
        sales_score = 10
    else:
        sales_score = 5

    # 7. Inventory health score (20 points)
    products = db.query(Product).filter(
        Product.user_id == user_id
    ).all()

    total_products = len(products)

    low_stock_count = sum(
        1 for product in products
        if int(product.stock_quantity or 0)
        <= int(product.low_stock_threshold or 0)
        and int(product.stock_quantity or 0) > 0
    )

    out_of_stock_count = sum(
        1 for product in products
        if int(product.stock_quantity or 0) == 0
    )

    if total_products == 0:
        inventory_score = 10
    else:
        unhealthy_ratio = (
            low_stock_count + out_of_stock_count
        ) / total_products

        inventory_score = round(
            20 * (1 - unhealthy_ratio)
        )

    # 8. Overall score
    total_score = (
        financial_score
        + customer_score
        + sales_score
        + inventory_score
    )

    total_score = max(0, min(100, total_score))

    if total_score >= 80:
        health_status = "Excellent"
    elif total_score >= 60:
        health_status = "Good"
    elif total_score >= 40:
        health_status = "Needs Attention"
    else:
        health_status = "Critical"

    # 9. Business observations
    strengths = []
    concerns = []
    recommendations = []

    if collections > 0:
        strengths.append(
            "Your business has recorded customer collections in the last 30 days."
        )

    if net_cash_flow > 0:
        strengths.append(
            "Recorded collections are higher than recorded expenses."
        )
    elif net_cash_flow < 0:
        concerns.append(
            "Recorded expenses are higher than customer collections."
        )
        recommendations.append(
            "Review expenses and prioritize collecting pending payments."
        )

    if outstanding > 0:
        concerns.append(
            "Some sales value remains outstanding."
        )
        recommendations.append(
            "Follow up with customers who have pending payments."
        )

    if low_stock_count > 0:
        concerns.append(
            f"{low_stock_count} product(s) have low stock."
        )
        recommendations.append(
            "Review low-stock products and plan replenishment."
        )

    if out_of_stock_count > 0:
        concerns.append(
            f"{out_of_stock_count} product(s) are out of stock."
        )
        recommendations.append(
            "Check out-of-stock products and decide whether to reorder."
        )

    if order_count == 0:
        concerns.append(
            "No active orders were recorded in the last 30 days."
        )
        recommendations.append(
            "Reach out to existing customers and review sales activity."
        )

    if not concerns:
        strengths.append(
            "No major financial or inventory warning was detected by this score."
        )

    return {
        "business_name": current_user.business_name,
        "currency": "INR",
        "period": "Last 30 days",

        "overall_health": {
            "score": total_score,
            "maximum_score": 100,
            "status": health_status
        },

        "category_scores": {
            "financial_health": {
                "score": financial_score,
                "maximum_score": 40
            },
            "customer_health": {
                "score": customer_score,
                "maximum_score": 20
            },
            "sales_health": {
                "score": sales_score,
                "maximum_score": 20
            },
            "inventory_health": {
                "score": inventory_score,
                "maximum_score": 20
            }
        },

        "business_metrics": {
            "sales_value": money(sales),
            "collections": money(collections),
            "outstanding_payments": money(outstanding),
            "expenses": money(expenses),
            "net_cash_flow": money(net_cash_flow),
            "active_orders": order_count,
            "total_customers": total_customers,
            "total_products": total_products,
            "low_stock_count": low_stock_count,
            "out_of_stock_count": out_of_stock_count
        },

        "strengths": strengths,
        "concerns": concerns,
        "recommendations": recommendations,

        "scoring_notes": [
            "Financial health contributes up to 40 points.",
            "Customer health contributes up to 20 points based on customers with active orders.",
            "Sales health contributes up to 20 points based on active orders in the last 30 days.",
            "Inventory health contributes up to 20 points based on low-stock and out-of-stock products.",
            "The score uses simple rule-based calculations, not an AI prediction.",
            "The score is an indicative business health measure, not an accounting or credit rating.",
            "Collections are completed payments linked to orders created in the last 30 days.",
            "Expenses are recorded expenses dated in the last 30 days.",
            "Historical customer activity is based on all active orders."
        ]
    }
