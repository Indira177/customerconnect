from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database.connection import get_db
from app.utils.dependencies import get_current_user

from app.models.user import User
from app.models.order import Order, OrderItem


router = APIRouter(
    prefix="/api/sales-intelligence",
    tags=["Sales Intelligence"]
)


def money(value):
    return float(value or 0)


def active_order_filter():
    return func.lower(func.trim(Order.status)) != "cancelled"


def normalize_datetime(value):
    if value is None:
        return None

    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value


@router.get("/overview")
def sales_intelligence_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.id

    # 1. Get all active orders for this business
    orders = db.query(Order).filter(
        Order.user_id == user_id,
        active_order_filter()
    ).all()

    total_sales = Decimal("0")
    order_count = len(orders)

    order_dates = {}

    for order in orders:
        total_sales += Decimal(
            str(order.total_amount or 0)
        )

        order_dates[order.id] = normalize_datetime(
            order.order_date
        )

    # 2. Average order value
    average_order_value = (
        total_sales / order_count
        if order_count else Decimal("0")
    )

    # 3. Get items belonging to active orders
    order_items = db.query(
        OrderItem,
        Order.order_date
    ).join(
        Order,
        Order.id == OrderItem.order_id
    ).filter(
        Order.user_id == user_id,
        active_order_filter()
    ).all()

    product_summary = {}

    for item, order_date in order_items:
        name = item.item_name

        if name not in product_summary:
            product_summary[name] = {
                "product_name": name,
                "units_sold": 0,
                "sales_value": Decimal("0"),
                "cost_value": Decimal("0"),
                "cost_units": 0,
                "total_units": 0
            }

        product = product_summary[name]

        quantity = int(item.quantity or 0)

        line_total = Decimal(
            str(item.line_total or 0)
        )

        product["units_sold"] += quantity
        product["total_units"] += quantity
        product["sales_value"] += line_total

        if item.unit_cost is not None:
            product["cost_value"] += (
                Decimal(str(item.unit_cost)) * quantity
            )
            product["cost_units"] += quantity

    # 4. Prepare product performance
    product_performance = []

    for product in product_summary.values():

        profit_complete = (
            product["cost_units"] == product["total_units"]
            and product["total_units"] > 0
        )

        gross_profit = (
            product["sales_value"] - product["cost_value"]
            if profit_complete else None
        )

        product_performance.append({
            "product_name": product["product_name"],
            "units_sold": product["units_sold"],
            "sales_value": money(product["sales_value"]),
            "gross_profit": (
                money(gross_profit)
                if gross_profit is not None else None
            ),
            "profit_data_complete": profit_complete
        })

    product_performance.sort(
        key=lambda item: item["sales_value"],
        reverse=True
    )

    # 5. Best-selling products
    best_selling_products = product_performance[:5]

    # 6. Monthly sales for the last 6 calendar months
    now = datetime.now(timezone.utc)

    monthly_data = {}

    for offset in range(5, -1, -1):

        month_index = (
            now.year * 12 + now.month - 1 - offset
        )

        year = month_index // 12
        month = month_index % 12 + 1

        month_key = f"{year:04d}-{month:02d}"

        monthly_data[month_key] = {
            "month": month_key,
            "orders": 0,
            "sales_value": Decimal("0")
        }

    for order in orders:

        order_date = order_dates.get(order.id)

        if order_date is None:
            continue

        month_key = order_date.strftime("%Y-%m")

        if month_key in monthly_data:
            monthly_data[month_key]["orders"] += 1

            monthly_data[month_key]["sales_value"] += Decimal(
                str(order.total_amount or 0)
            )

    monthly_sales = [
        {
            "month": item["month"],
            "orders": item["orders"],
            "sales_value": money(item["sales_value"])
        }
        for item in monthly_data.values()
    ]

    # 7. Compare the last 30 days with the previous 30 days
    current_period_start = now - timedelta(days=30)
    previous_period_start = now - timedelta(days=60)

    current_period_sales = Decimal("0")
    previous_period_sales = Decimal("0")

    for order in orders:

        order_date = order_dates.get(order.id)

        if order_date is None:
            continue

        amount = Decimal(
            str(order.total_amount or 0)
        )

        if current_period_start <= order_date <= now:
            current_period_sales += amount

        elif previous_period_start <= order_date < current_period_start:
            previous_period_sales += amount

    if previous_period_sales > 0:

        sales_growth_percentage = (
            (
                current_period_sales - previous_period_sales
            ) / previous_period_sales
        ) * Decimal("100")

        growth_status = (
            "Increased"
            if sales_growth_percentage > 0
            else "Decreased"
            if sales_growth_percentage < 0
            else "No Change"
        )

        growth_percentage = money(
            sales_growth_percentage
        )

    elif current_period_sales > 0:

        growth_percentage = None
        growth_status = "No Previous Period Sales"

    else:

        growth_percentage = 0
        growth_status = "No Sales"

    # 8. Final response
    return {
        "business_name": current_user.business_name,
        "currency": "INR",

        "sales_summary": {
            "total_sales_value": money(total_sales),
            "total_orders": order_count,
            "average_order_value": money(
                average_order_value
            )
        },

        "sales_comparison": {
            "current_30_days_sales": money(
                current_period_sales
            ),
            "previous_30_days_sales": money(
                previous_period_sales
            ),
            "growth_percentage": growth_percentage,
            "growth_status": growth_status
        },

        "best_selling_products": best_selling_products,

        "product_performance": product_performance,

        "monthly_sales": monthly_sales,

        "notes": [
            "Cancelled orders are excluded from sales calculations.",
            "Sales value represents order value, not collected cash.",
            "Average order value equals total active order value divided by active order count.",
            "Sales comparison uses the last 30 days against the preceding 30 days.",
            "Monthly sales include the current partial month.",
            "Gross profit is shown only when historical unit cost data is complete."
        ]
    }
