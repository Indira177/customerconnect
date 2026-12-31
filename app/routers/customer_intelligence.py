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


router = APIRouter(
    prefix="/api/customer-intelligence",
    tags=["Customer Intelligence"]
)


def money(value):
    return float(value or 0)


def active_order_filter():
    return func.lower(func.trim(Order.status)) != "cancelled"


@router.get("/overview")
def customer_intelligence_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.id

    # 1. Get customers belonging to the logged-in business owner
    customers = db.query(Customer).filter(
        Customer.user_id == user_id
    ).all()

    # 2. Get all non-cancelled orders
    orders = db.query(Order).filter(
        Order.user_id == user_id,
        active_order_filter()
    ).all()

    # 3. Get completed payments grouped by order
    payment_rows = db.query(
        Payment.order_id,
        func.coalesce(
            func.sum(Payment.amount), 0
        ).label("paid_amount")
    ).filter(
        Payment.user_id == user_id,
        Payment.payment_status == "Completed"
    ).group_by(
        Payment.order_id
    ).all()

    paid_by_order = {
        row.order_id: Decimal(str(row.paid_amount or 0))
        for row in payment_rows
    }

    # 4. Group orders by customer
    customer_orders = {}

    for order in orders:
        customer_orders.setdefault(
            order.customer_id, []
        ).append(order)

    # 5. Calculate customer performance
    customer_data = []

    now = datetime.now(timezone.utc)
    inactive_cutoff = now - timedelta(days=90)

    for customer in customers:
        customer_order_list = customer_orders.get(
            customer.id, []
        )

        total_sales = Decimal("0")
        total_collections = Decimal("0")
        outstanding = Decimal("0")

        last_order_date = None

        for order in customer_order_list:
            order_total = Decimal(
                str(order.total_amount or 0)
            )

            paid_amount = paid_by_order.get(
                order.id, Decimal("0")
            )

            total_sales += order_total
            total_collections += paid_amount

            outstanding += max(
                order_total - paid_amount,
                Decimal("0")
            )

            if order.order_date:
                order_date = order.order_date

                if order_date.tzinfo is None:
                    order_date = order_date.replace(
                        tzinfo=timezone.utc
                    )

                if (
                    last_order_date is None
                    or order_date > last_order_date
                ):
                    last_order_date = order_date

        if not customer_order_list:
            customer_status = "Never Ordered"
        elif (
            last_order_date is not None
            and last_order_date < inactive_cutoff
        ):
            customer_status = "Inactive"
        else:
            customer_status = "Active"

        customer_data.append({
            "customer_id": customer.id,
            "customer_name": customer.name,
            "phone": customer.phone,
            "email": customer.email,
            "total_orders": len(customer_order_list),
            "total_sales": money(total_sales),
            "total_collections": money(total_collections),
            "outstanding_payments": money(outstanding),
            "last_order_date": (
                last_order_date.isoformat()
                if last_order_date else None
            ),
            "customer_status": customer_status
        })

    # 6. Top 5 customers by sales
    top_customers = sorted(
        customer_data,
        key=lambda item: item["total_sales"],
        reverse=True
    )[:5]

    # 7. Repeat customers
    repeat_customers = [
        customer for customer in customer_data
        if customer["total_orders"] >= 2
    ]

    repeat_customers.sort(
        key=lambda item: item["total_orders"],
        reverse=True
    )

    # 8. Inactive customers
    inactive_customers = [
        customer for customer in customer_data
        if customer["customer_status"] == "Inactive"
    ]

    # 9. Customers who never ordered
    never_ordered_customers = [
        customer for customer in customer_data
        if customer["customer_status"] == "Never Ordered"
    ]

    # 10. Customers with outstanding payments
    customers_with_pending_payments = [
        customer for customer in customer_data
        if customer["outstanding_payments"] > 0
    ]

    customers_with_pending_payments.sort(
        key=lambda item: item["outstanding_payments"],
        reverse=True
    )

    # 11. Summary
    total_customers = len(customer_data)

    total_repeat_customers = len(repeat_customers)
    total_inactive_customers = len(inactive_customers)
    total_never_ordered = len(never_ordered_customers)

    total_outstanding = sum(
        (
            Decimal(str(customer["outstanding_payments"]))
            for customer in customer_data
        ),
        Decimal("0")
    )

    return {
        "business_name": current_user.business_name,
        "currency": "INR",

        "summary": {
            "total_customers": total_customers,
            "repeat_customers": total_repeat_customers,
            "inactive_customers": total_inactive_customers,
            "never_ordered_customers": total_never_ordered,
            "customers_with_pending_payments": len(
                customers_with_pending_payments
            ),
            "total_customer_outstanding": money(
                total_outstanding
            )
        },

        "top_customers": top_customers,
        "repeat_customers": repeat_customers,
        "inactive_customers": inactive_customers,
        "never_ordered_customers": never_ordered_customers,
        "customers_with_pending_payments": (
            customers_with_pending_payments
        ),

        "notes": [
            "Cancelled orders are excluded from customer sales and order counts.",
            "Only completed payments are counted as collections.",
            "Outstanding payments are calculated per active order.",
            "Inactive means no active order in the last 90 days.",
            "Customers who have never ordered are listed separately.",
            "Customer sales represent order value, not collected cash."
        ]
    }
