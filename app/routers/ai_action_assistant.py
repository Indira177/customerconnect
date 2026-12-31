import os
import logging

from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from openai import OpenAI, OpenAIError

from app.database.connection import get_db
from app.utils.dependencies import get_current_user

from app.models.user import User
from app.models.customer import Customer
from app.models.order import Order
from app.models.payment import Payment
from app.models.product import Product


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/ai-action-assistant",
    tags=["AI Action Assistant"]
)


def money(value):
    return float(value or 0)


def active_order_filter():
    return func.lower(
        func.trim(Order.status)
    ) != "cancelled"


def generate_ai_draft(instructions, context):
    api_key = os.getenv("OPENAI_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="OpenAI API key is not configured."
        )

    try:
        client = OpenAI(api_key=api_key)

        model = os.getenv(
            "OPENAI_MODEL",
            "gpt-6-luna"
        )

        response = client.responses.create(
            model=model,
            instructions=instructions,
            input=str(context),
            max_output_tokens=700
        )

        return response.output_text

    except OpenAIError:
        logger.exception(
            "AI Action Assistant generation failed."
        )

        raise HTTPException(
            status_code=502,
            detail="Unable to generate the AI action draft."
        )


def get_customer(db, customer_id, user_id):
    customer = db.query(Customer).filter(
        Customer.id == customer_id,
        Customer.user_id == user_id
    ).first()

    if not customer:
        raise HTTPException(
            status_code=404,
            detail="Customer not found."
        )

    return customer


# --------------------------------------------------
# 1. PAYMENT REMINDER DRAFT
# --------------------------------------------------

@router.post("/payment-reminder/{customer_id}")
def create_payment_reminder_draft(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = get_customer(
        db,
        customer_id,
        current_user.id
    )

    order_total = db.query(
        func.coalesce(
            func.sum(Order.total_amount),
            0
        )
    ).filter(
        Order.user_id == current_user.id,
        Order.customer_id == customer_id,
        active_order_filter()
    ).scalar()

    completed_payments = db.query(
        func.coalesce(
            func.sum(Payment.amount),
            0
        )
    ).join(
        Order,
        Order.id == Payment.order_id
    ).filter(
        Payment.user_id == current_user.id,
        Order.user_id == current_user.id,
        Order.customer_id == customer_id,
        active_order_filter(),
        func.lower(
            func.trim(Payment.payment_status)
        ) == "completed"
    ).scalar()

    order_total = Decimal(str(order_total or 0))
    completed_payments = Decimal(
        str(completed_payments or 0)
    )

    outstanding = max(
        order_total - completed_payments,
        Decimal("0")
    )

    if outstanding <= 0:
        raise HTTPException(
            status_code=400,
            detail="This customer has no outstanding balance."
        )

    context = {
        "business_name": current_user.business_name,
        "customer_name": customer.name,
        "order_total": money(order_total),
        "completed_payments": money(completed_payments),
        "outstanding_amount": money(outstanding),
        "currency": "INR",
        "payment_due_dates_available": False
    }

    draft = generate_ai_draft(
        instructions=(
            "You are CustomerConnect AI Action Assistant. "
            "Prepare a polite and professional payment reminder. "
            "Use only the supplied customer and payment information. "
            "Mention the exact outstanding amount in INR. "
            "Do not invent invoice numbers, due dates or payment promises. "
            "Do not threaten or pressure the customer. "
            "Ask the customer to confirm payment status if already paid. "
            "Return only the ready-to-review message."
        ),
        context=context
    )

    return {
        "message": "Payment reminder draft generated.",
        "action_type": "payment_reminder",
        "customer_id": customer.id,
        "customer_name": customer.name,
        "outstanding_amount": money(outstanding),
        "currency": "INR",
        "draft": draft,
        "approval_required": True,
        "automatically_sent": False,
        "database_modified": False
    }


# --------------------------------------------------
# 2. CUSTOMER FOLLOW-UP DRAFT
# --------------------------------------------------

@router.post("/customer-follow-up/{customer_id}")
def create_customer_follow_up_draft(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = get_customer(
        db,
        customer_id,
        current_user.id
    )

    order_data = db.query(
        func.count(Order.id),
        func.coalesce(
            func.sum(Order.total_amount),
            0
        ),
        func.max(Order.order_date)
    ).filter(
        Order.user_id == current_user.id,
        Order.customer_id == customer_id,
        active_order_filter()
    ).first()

    order_count = order_data[0] or 0
    total_order_value = money(order_data[1])
    last_order_date = order_data[2]

    context = {
        "business_name": current_user.business_name,
        "customer_name": customer.name,
        "customer_notes": customer.notes or "No notes available",
        "total_orders": order_count,
        "total_order_value": total_order_value,
        "last_order_date": (
            last_order_date.isoformat()
            if last_order_date else None
        )
    }

    draft = generate_ai_draft(
        instructions=(
            "You are CustomerConnect AI Action Assistant. "
            "Prepare a friendly, personalized customer follow-up "
            "message for a small business. "
            "Use only the supplied information. "
            "Do not invent customer preferences, enquiries or purchases. "
            "If there is no order history, write a gentle introduction "
            "or check-in instead of assuming the customer wants to buy. "
            "Keep the message natural, respectful and concise. "
            "Return only the ready-to-review message."
        ),
        context=context
    )

    return {
        "message": "Customer follow-up draft generated.",
        "action_type": "customer_follow_up",
        "customer_id": customer.id,
        "customer_name": customer.name,
        "total_orders": order_count,
        "draft": draft,
        "approval_required": True,
        "automatically_sent": False,
        "database_modified": False
    }


# --------------------------------------------------
# 3. INVENTORY REVIEW DRAFT
# --------------------------------------------------

@router.post("/inventory-review/{product_id}")
def create_inventory_review_draft(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.user_id == current_user.id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found."
        )

    stock = int(product.stock_quantity or 0)
    threshold = int(product.low_stock_threshold or 0)

    if stock > threshold:
        raise HTTPException(
            status_code=400,
            detail="This product is currently above its low-stock threshold."
        )

    context = {
        "business_name": current_user.business_name,
        "product_name": product.product_name,
        "category": product.category,
        "current_stock": stock,
        "low_stock_threshold": threshold,
        "supplier": product.supplier,
        "cost_price": money(product.cost_price),
        "selling_price": money(product.selling_price)
    }

    draft = generate_ai_draft(
        instructions=(
            "You are CustomerConnect AI Action Assistant. "
            "Prepare a practical inventory review task for the business owner. "
            "Use only the supplied product information. "
            "Mention the current stock and threshold. "
            "Ask the owner to review recent sales, existing purchase orders "
            "and supplier lead time before deciding whether to reorder. "
            "Never invent demand, supplier delivery dates or reorder quantities. "
            "Do not claim that stock has been changed or ordered. "
            "Return a concise action task for owner review."
        ),
        context=context
    )

    return {
        "message": "Inventory review draft generated.",
        "action_type": "inventory_review",
        "product_id": product.id,
        "product_name": product.product_name,
        "current_stock": stock,
        "low_stock_threshold": threshold,
        "draft": draft,
        "approval_required": True,
        "automatically_ordered": False,
        "database_modified": False
    }
