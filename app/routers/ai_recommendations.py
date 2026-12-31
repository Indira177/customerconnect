import os
import json
import logging

from datetime import datetime, timedelta, timezone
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
from app.models.expense import Expense


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/ai-recommendations",
    tags=["AI Business Recommendations"]
)


def money(value):
    return float(value or 0)


def active_order_filter():
    return func.lower(
        func.trim(Order.status)
    ) != "cancelled"


@router.post("/generate")
def generate_ai_recommendations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    api_key = os.getenv("OPENAI_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="OpenAI API key is not configured."
        )

    user_id = current_user.id

    now = datetime.now(timezone.utc)
    last_30_days = now - timedelta(days=30)

    # 1. Sales in the last 30 days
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

    # 2. Completed collections
    collections = db.query(
        func.coalesce(func.sum(Payment.amount), 0)
    ).join(
        Order,
        Order.id == Payment.order_id
    ).filter(
        Payment.user_id == user_id,
        func.lower(
            func.trim(Payment.payment_status)
        ) == "completed",
        Order.order_date >= last_30_days,
        active_order_filter()
    ).scalar()

    # 3. Expenses in the last 30 days
    expenses = db.query(
        func.coalesce(func.sum(Expense.amount), 0)
    ).filter(
        Expense.user_id == user_id,
        Expense.expense_date >= last_30_days
    ).scalar()

    sales = Decimal(str(sales or 0))
    collections = Decimal(str(collections or 0))
    expenses = Decimal(str(expenses or 0))

    outstanding = max(
        sales - collections,
        Decimal("0")
    )

    net_cash_flow = collections - expenses

    # 4. Customer information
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

    never_ordered_customers = max(
        total_customers - customers_with_orders,
        0
    )

    # 5. Inventory information
    products = db.query(Product).filter(
        Product.user_id == user_id
    ).all()

    low_stock_products = []
    out_of_stock_products = []

    for product in products:
        stock = int(product.stock_quantity or 0)
        threshold = int(product.low_stock_threshold or 0)

        product_data = {
            "product_id": product.id,
            "product_name": product.product_name,
            "category": product.category,
            "stock_quantity": stock,
            "low_stock_threshold": threshold,
            "supplier": product.supplier,
            "cost_price": money(product.cost_price),
            "selling_price": money(product.selling_price)
        }

        if stock == 0:
            out_of_stock_products.append(product_data)

        elif stock <= threshold:
            low_stock_products.append(product_data)

    # 6. Prepare verified business information
    business_context = {
        "business_name": current_user.business_name,
        "currency": "INR",
        "reporting_period": "Last 30 days",

        "financial_metrics": {
            "sales_value": money(sales),
            "collections": money(collections),
            "outstanding_payments": money(outstanding),
            "expenses": money(expenses),
            "net_cash_flow": money(net_cash_flow)
        },

        "sales_metrics": {
            "active_orders": order_count
        },

        "customer_metrics": {
            "total_customers": total_customers,
            "customers_with_orders": customers_with_orders,
            "never_ordered_customers": never_ordered_customers
        },

        "inventory_metrics": {
            "total_products": len(products),
            "low_stock_products": low_stock_products,
            "out_of_stock_products": out_of_stock_products
        }
    }

    # 7. Generate AI recommendations
    try:
        client = OpenAI(api_key=api_key)

        model = os.getenv(
            "OPENAI_MODEL",
            "gpt-6-luna"
        )

        response = client.responses.create(
            model=model,

            instructions=(
                "You are CustomerConnect AI Business Decision Assistant. "
                "Analyze the supplied small-business information. "
                "Generate practical, specific recommendations based only "
                "on the supplied data. "
                "Never invent figures, customers, products or events. "
                "Use Indian Rupees (INR). "
                "Do not claim to have changed database records. "
                "Do not automatically create orders, payments or stock changes. "
                "Explain why each recommendation matters. "
                "Prioritize actions that can improve cash flow, collections, "
                "sales, customer relationships and inventory management. "
                "If information is insufficient, clearly mention the limitation. "
                "Return valid JSON only, using this structure: "
                "{"
                '"business_summary":"short summary",'
                '"overall_observation":"main business observation",'
                '"recommendations":['
                "{"
                '"title":"recommendation title",'
                '"priority":"Critical, High, Medium or Low",'
                '"problem":"problem identified",'
                '"reason":"why it matters",'
                '"suggested_action":"specific action to take",'
                '"expected_benefit":"possible business benefit"'
                "}"
                "],"
                '"limitations":["data limitations"]'
                "}. "
                "Provide up to five useful recommendations. "
                "Do not promise guaranteed financial results."
            ),

            input=(
                "Analyze this verified business information:\n"
                + json.dumps(
                    business_context,
                    indent=2,
                    default=str
                )
            ),

            max_output_tokens=1200
        )

        ai_text = response.output_text

        try:
            recommendations = json.loads(ai_text)

        except (json.JSONDecodeError, TypeError):
            logger.warning(
                "AI recommendation response was not valid JSON."
            )

            recommendations = {
                "business_summary": (
                    "AI generated a response, but it could not "
                    "be converted into structured recommendations."
                ),
                "overall_observation": ai_text,
                "recommendations": [],
                "limitations": [
                    "AI response was not returned in the expected JSON format."
                ]
            }

        return {
            "business_name": current_user.business_name,
            "currency": "INR",
            "period": "Last 30 days",
            "business_metrics": business_context,
            "ai_recommendations": recommendations,
            "database_modified": False
        }

    except OpenAIError:
        logger.exception(
            "OpenAI recommendation generation failed."
        )

        raise HTTPException(
            status_code=502,
            detail=(
                "AI recommendation generation failed. "
                "Please check the backend logs."
            )
        )
