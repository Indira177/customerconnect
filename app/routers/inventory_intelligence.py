from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database.connection import get_db
from app.utils.dependencies import get_current_user

from app.models.user import User
from app.models.product import Product
from app.models.order import Order, OrderItem


router = APIRouter(
    prefix="/api/inventory-intelligence",
    tags=["Inventory Intelligence"]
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
def inventory_intelligence_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.id

    # 1. Get this business owner's products
    products = db.query(Product).filter(
        Product.user_id == user_id
    ).all()

    now = datetime.now(timezone.utc)
    last_30_days = now - timedelta(days=30)

    # 2. Calculate units sold per product in the last 30 days
    sales_rows = db.query(
        OrderItem.product_id,
        func.coalesce(
            func.sum(OrderItem.quantity), 0
        ).label("units_sold")
    ).join(
        Order,
        Order.id == OrderItem.order_id
    ).filter(
        Order.user_id == user_id,
        OrderItem.product_id.isnot(None),
        Order.order_date >= last_30_days,
        active_order_filter()
    ).group_by(
        OrderItem.product_id
    ).all()

    units_sold_by_product = {
        row.product_id: int(row.units_sold or 0)
        for row in sales_rows
    }

    # 3. Inventory summary
    total_products = len(products)

    total_stock_units = sum(
        int(product.stock_quantity or 0)
        for product in products
    )

    inventory_cost_value = sum(
        (
            Decimal(str(product.cost_price or 0))
            * Decimal(str(product.stock_quantity or 0))
        )
        for product in products
    )

    inventory_selling_value = sum(
        (
            Decimal(str(product.selling_price or 0))
            * Decimal(str(product.stock_quantity or 0))
        )
        for product in products
    )

    # 4. Analyze each product
    product_analysis = []

    for product in products:

        stock = int(product.stock_quantity or 0)
        threshold = int(product.low_stock_threshold or 0)

        units_sold = units_sold_by_product.get(
            product.id, 0
        )

        cost_price = Decimal(
            str(product.cost_price or 0)
        )

        selling_price = Decimal(
            str(product.selling_price or 0)
        )

        stock_cost_value = cost_price * stock
        stock_selling_value = selling_price * stock

        # Stock status
        if stock == 0:
            stock_status = "Out of Stock"
        elif stock <= threshold:
            stock_status = "Low Stock"
        else:
            stock_status = "Healthy Stock"

        # Product movement
        created_at = normalize_datetime(
            product.created_at
        )

        if units_sold >= 5:
            movement_status = "Fast Moving"
        elif (
            units_sold == 0
            and created_at is not None
            and created_at <= last_30_days
        ):
            movement_status = "Slow Moving"
        else:
            movement_status = "Limited Movement"

        # Estimated stock coverage
        if units_sold > 0:
            daily_sales = Decimal(units_sold) / Decimal("30")

            stock_coverage_days = round(
                Decimal(stock) / daily_sales,
                1
            )
        else:
            stock_coverage_days = None

        # Suggested reorder quantity:
        # Target stock is twice the configured low-stock threshold.
        target_stock = threshold * 2

        suggested_reorder_quantity = max(
            target_stock - stock,
            0
        )

        product_analysis.append({
            "product_id": product.id,
            "product_name": product.product_name,
            "category": product.category,
            "supplier": product.supplier,

            "stock_quantity": stock,
            "low_stock_threshold": threshold,
            "stock_status": stock_status,

            "units_sold_last_30_days": units_sold,
            "movement_status": movement_status,
            "estimated_stock_coverage_days": (
                stock_coverage_days
            ),

            "cost_price": money(cost_price),
            "selling_price": money(selling_price),
            "stock_cost_value": money(stock_cost_value),
            "stock_selling_value": money(stock_selling_value),

            "suggested_reorder_quantity": (
                suggested_reorder_quantity
            )
        })

    # 5. Sort products by stock movement
    product_analysis.sort(
        key=lambda item: item["units_sold_last_30_days"],
        reverse=True
    )

    # 6. Identify low-stock products
    low_stock_products = [
        product for product in product_analysis
        if product["stock_status"] == "Low Stock"
    ]

    # 7. Identify out-of-stock products
    out_of_stock_products = [
        product for product in product_analysis
        if product["stock_status"] == "Out of Stock"
    ]

    # 8. Identify fast-moving products
    fast_moving_products = [
        product for product in product_analysis
        if product["movement_status"] == "Fast Moving"
    ]

    # 9. Identify slow-moving products
    slow_moving_products = [
        product for product in product_analysis
        if product["movement_status"] == "Slow Moving"
    ]

    # 10. Final response
    return {
        "business_name": current_user.business_name,
        "currency": "INR",

        "inventory_summary": {
            "total_products": total_products,
            "total_stock_units": total_stock_units,
            "low_stock_count": len(low_stock_products),
            "out_of_stock_count": len(out_of_stock_products),
            "fast_moving_count": len(fast_moving_products),
            "slow_moving_count": len(slow_moving_products),
            "inventory_cost_value": money(
                inventory_cost_value
            ),
            "inventory_selling_value": money(
                inventory_selling_value
            )
        },

        "product_analysis": product_analysis,

        "low_stock_products": low_stock_products,
        "out_of_stock_products": out_of_stock_products,
        "fast_moving_products": fast_moving_products,
        "slow_moving_products": slow_moving_products,

        "notes": [
            "Cancelled orders are excluded from product movement calculations.",
            "Product movement uses the last 30 days of linked order-item history.",
            "Fast Moving means at least 5 units sold in the last 30 days.",
            "Slow Moving means zero units sold in the last 30 days and the product was created at least 30 days ago.",
            "Limited Movement includes products with fewer than 5 sales or insufficient history.",
            "Stock coverage is an estimate based on the last 30 days of sales.",
            "Suggested reorder quantity targets twice the configured low-stock threshold.",
            "Reorder suggestions are estimates and do not create purchase orders.",
            "Historical order items without a linked product ID are not included in product movement.",
            "Inventory cost value uses current stock multiplied by current cost price."
        ]
    }
