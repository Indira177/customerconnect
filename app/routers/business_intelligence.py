from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, case

from app.database.connection import get_db
from app.utils.dependencies import get_current_user

from app.models.user import User
from app.models.customer import Customer
from app.models.order import Order, OrderItem
from app.models.payment import Payment
from app.models.product import Product
from app.models.expense import Expense


router = APIRouter(
    prefix="/api/business-intelligence",
    tags=["Business Intelligence"]
)


def money(value):
    return float(value or 0)


def active_order_filter():
    return func.lower(func.trim(Order.status)) != "cancelled"


@router.get("/overview")
def business_intelligence_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.id

    # 1. Total orders (including cancelled orders)
    total_orders = db.query(
        func.count(Order.id)
    ).filter(
        Order.user_id == user_id
    ).scalar() or 0

    # 2. Sales value (excluding cancelled orders)
    total_sales = db.query(
        func.coalesce(func.sum(Order.total_amount), 0)
    ).filter(
        Order.user_id == user_id,
        active_order_filter()
    ).scalar()

    # 3. Completed collections (excluding cancelled orders)
    total_collections = db.query(
        func.coalesce(func.sum(Payment.amount), 0)
    ).join(
        Order,
        Order.id == Payment.order_id
    ).filter(
        Payment.user_id == user_id,
        Payment.payment_status == "Completed",
        Order.user_id == user_id,
        active_order_filter()
    ).scalar()

    # 4. Outstanding payments (excluding cancelled orders)
    payment_totals = db.query(
        Order.id,
        Order.total_amount,
        func.coalesce(
            func.sum(Payment.amount), 0
        ).label("paid_amount")
    ).outerjoin(
        Payment,
        (Payment.order_id == Order.id)
        & (Payment.user_id == user_id)
        & (Payment.payment_status == "Completed")
    ).filter(
        Order.user_id == user_id,
        active_order_filter()
    ).group_by(
        Order.id,
        Order.total_amount
    ).all()

    outstanding = Decimal("0")

    for row in payment_totals:
        order_total = Decimal(str(row.total_amount or 0))
        paid_amount = Decimal(str(row.paid_amount or 0))

        outstanding += max(
            order_total - paid_amount,
            Decimal("0")
        )

    # 5. Total expenses
    total_expenses = db.query(
        func.coalesce(func.sum(Expense.amount), 0)
    ).filter(
        Expense.user_id == user_id
    ).scalar()

    # 6. Net cash flow
    net_cash_flow = (
        Decimal(str(total_collections or 0))
        - Decimal(str(total_expenses or 0))
    )

    # 7. Customer count
    total_customers = db.query(
        func.count(Customer.id)
    ).filter(
        Customer.user_id == user_id
    ).scalar() or 0

    # 8. Inventory analysis
    products = db.query(Product).filter(
        Product.user_id == user_id
    ).all()

    total_products = len(products)

    low_stock_products = [
        {
            "product_id": product.id,
            "product_name": product.product_name,
            "stock_quantity": product.stock_quantity,
            "low_stock_threshold": product.low_stock_threshold
        }
        for product in products
        if product.stock_quantity <= product.low_stock_threshold
    ]

    inventory_cost_value = sum(
        (
            Decimal(str(product.cost_price or 0))
            * Decimal(str(product.stock_quantity or 0))
        )
        for product in products
    )

    # 9. Product sales and gross profit
    # Cancelled orders are excluded.
    product_sales = db.query(
        OrderItem.item_name,
        func.coalesce(
            func.sum(OrderItem.quantity), 0
        ).label("units_sold"),
        func.coalesce(
            func.sum(OrderItem.line_total), 0
        ).label("sales_value"),
        func.coalesce(
            func.sum(
                OrderItem.quantity * OrderItem.unit_cost
            ), 0
        ).label("cost_value"),
        func.coalesce(
            func.sum(
                case(
                    (
                        OrderItem.unit_cost.isnot(None),
                        OrderItem.quantity
                    ),
                    else_=0
                )
            ), 0
        ).label("cost_units")
    ).join(
        Order,
        Order.id == OrderItem.order_id
    ).filter(
        Order.user_id == user_id,
        active_order_filter()
    ).group_by(
        OrderItem.item_name
    ).all()

    product_performance = []

    for item in product_sales:
        units = int(item.units_sold or 0)
        sales = Decimal(str(item.sales_value or 0))
        cost = Decimal(str(item.cost_value or 0))
        cost_units = int(item.cost_units or 0)

        profit_complete = (
            cost_units == units and units > 0
        )

        product_performance.append({
            "product_name": item.item_name,
            "units_sold": units,
            "sales_value": money(sales),
            "gross_profit": (
                money(sales - cost)
                if profit_complete
                else None
            ),
            "profit_data_complete": profit_complete
        })

    return {
        "business_name": current_user.business_name,
        "currency": "INR",

        "financial_summary": {
            "total_sales_value": money(total_sales),
            "total_collections": money(total_collections),
            "outstanding_payments": money(outstanding),
            "total_expenses": money(total_expenses),
            "net_cash_flow": money(net_cash_flow)
        },

        "business_summary": {
            "total_orders": total_orders,
            "total_customers": total_customers,
            "total_products": total_products,
            "low_stock_count": len(low_stock_products)
        },

        "inventory": {
            "inventory_cost_value": money(inventory_cost_value),
            "low_stock_products": low_stock_products
        },

        "product_performance": product_performance,

        "notes": [
            "Total order count includes cancelled orders.",
            "Sales, collections, outstanding balances and product performance exclude cancelled orders.",
            "Payments on cancelled orders are excluded from collections but are not automatically treated as refunded.",
            "Net cash flow equals eligible completed payment collections minus recorded expenses.",
            "Net cash flow is not the same as net profit.",
            "Gross profit is shown only when historical unit cost data is complete."
        ]
    }
