from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from decimal import Decimal
from datetime import datetime

from app.database.connection import get_db
from app.models.order import Order, OrderItem
from app.models.customer import Customer
from app.models.product import Product
from app.models.payment import Payment
from app.models.reminder import Reminder
from app.models.user import User
from app.schemas.order import (
    OrderCreate,
    OrderUpdate,
    OrderResponse
)
from app.utils.dependencies import get_current_user


router = APIRouter(
    prefix="/api/orders",
    tags=["Order Management"]
)


# HELPER: SYNCHRONIZE LOW-STOCK REMINDERS
def sync_low_stock_reminder(
    db: Session,
    product: Product,
    user_id: int
):
    reminder_title = f"Low stock alert: {product.product_name}"

    existing_reminder = db.query(Reminder).filter(
        Reminder.user_id == user_id,
        Reminder.reminder_type == "Low Stock",
        Reminder.title == reminder_title,
        Reminder.status == "Pending"
    ).first()

    if product.stock_quantity <= product.low_stock_threshold:

        if existing_reminder:
            existing_reminder.description = (
                f"Only {product.stock_quantity} units of "
                f"{product.product_name} are available. "
                f"Minimum stock threshold is "
                f"{product.low_stock_threshold}."
            )
            existing_reminder.priority = "High"

        else:
            new_reminder = Reminder(
                user_id=user_id,
                title=reminder_title,
                description=(
                    f"Only {product.stock_quantity} units of "
                    f"{product.product_name} are available. "
                    f"Minimum stock threshold is "
                    f"{product.low_stock_threshold}."
                ),
                reminder_type="Low Stock",
                due_date=datetime.now(),
                status="Pending",
                priority="High"
            )
            db.add(new_reminder)

    else:
        if existing_reminder:
            existing_reminder.status = "Completed"


# HELPER: ADD PAYMENT DETAILS TO AN ORDER
def add_payment_details(
    db: Session,
    order: Order,
    user_id: int
):
    paid_amount = db.query(
        func.coalesce(func.sum(Payment.amount), 0)
    ).filter(
        Payment.order_id == order.id,
        Payment.user_id == user_id,
        Payment.payment_status == "Completed"
    ).scalar()

    paid_amount = Decimal(str(paid_amount or 0))
    order_amount = Decimal(str(order.total_amount or 0))

    balance = max(
        order_amount - paid_amount,
        Decimal("0.00")
    )

    if paid_amount <= 0:
        payment_status = "Unpaid"
    elif balance <= 0:
        payment_status = "Paid"
    else:
        payment_status = "Partially Paid"

    return {
        "paid_amount": paid_amount,
        "balance_amount": balance,
        "payment_status": payment_status
    }


# HELPER: BUILD COMPLETE ORDER RESPONSE
def build_order_response(
    db: Session,
    order: Order,
    user_id: int
):
    order_data = {
        "id": order.id,
        "user_id": order.user_id,
        "customer_id": order.customer_id,
        "total_amount": order.total_amount,
        "status": order.status,
        "order_date": order.order_date,
        "delivery_date": order.delivery_date,
        "notes": order.notes,
        "created_at": order.created_at,
        "items": order.items
    }

    order_data.update(
        add_payment_details(
            db,
            order,
            user_id
        )
    )

    return order_data


# 1. CREATE ORDER
@router.post(
    "/",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED
)
def create_order(
    order_data: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = db.query(Customer).filter(
        Customer.id == order_data.customer_id,
        Customer.user_id == current_user.id
    ).first()

    if not customer:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    new_order = Order(
        user_id=current_user.id,
        customer_id=order_data.customer_id,
        status=order_data.status,
        delivery_date=order_data.delivery_date,
        notes=order_data.notes,
        total_amount=Decimal("0.00")
    )

    total_amount = Decimal("0.00")
    affected_products = {}

    try:
        for item_data in order_data.items:
            product = db.query(Product).filter(
                Product.id == item_data.product_id,
                Product.user_id == current_user.id
            ).with_for_update().first()

            if not product:
                raise HTTPException(
                    status_code=404,
                    detail=f"Product ID {item_data.product_id} not found"
                )

            if product.stock_quantity < item_data.quantity:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Insufficient stock for {product.product_name}. "
                        f"Available: {product.stock_quantity}"
                    )
                )

            line_total = (
                Decimal(item_data.quantity) *
                product.selling_price
            )

            order_item = OrderItem(
                product_id=product.id,
                item_name=product.product_name,
                quantity=item_data.quantity,
                unit_price=product.selling_price,
                unit_cost=product.cost_price,
                line_total=line_total
            )

            new_order.items.append(order_item)

            product.stock_quantity -= item_data.quantity
            affected_products[product.id] = product

            total_amount += line_total

        new_order.total_amount = total_amount

        db.add(new_order)

        for product in affected_products.values():
            sync_low_stock_reminder(
                db,
                product,
                current_user.id
            )

        db.commit()
        db.refresh(new_order)

        saved_order = db.query(Order).options(
            joinedload(Order.items)
        ).filter(
            Order.id == new_order.id,
            Order.user_id == current_user.id
        ).first()

        return build_order_response(
            db,
            saved_order,
            current_user.id
        )

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create order"
        )


# 2. VIEW ALL ORDERS
@router.get("/", response_model=list[OrderResponse])
def get_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    orders = db.query(Order).options(
        joinedload(Order.items)
    ).filter(
        Order.user_id == current_user.id
    ).order_by(
        Order.id.desc()
    ).all()

    result = []

    for order in orders:
        result.append(
            build_order_response(
                db,
                order,
                current_user.id
            )
        )

    return result


# 3. VIEW ONE ORDER
@router.get("/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    order = db.query(Order).options(
        joinedload(Order.items)
    ).filter(
        Order.id == order_id,
        Order.user_id == current_user.id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    return build_order_response(
        db,
        order,
        current_user.id
    )


# 4. UPDATE ORDER
@router.put("/{order_id}", response_model=OrderResponse)
def update_order(
    order_id: int,
    order_data: OrderUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == current_user.id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    update_data = order_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="Please provide at least one field to update"
        )

    for field, value in update_data.items():
        setattr(order, field, value)

    try:
        db.commit()
        db.refresh(order)

        updated_order = db.query(Order).options(
            joinedload(Order.items)
        ).filter(
            Order.id == order.id,
            Order.user_id == current_user.id
        ).first()

        return build_order_response(
            db,
            updated_order,
            current_user.id
        )

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update order"
        )


# 5. DELETE ORDER
@router.delete("/{order_id}")
def delete_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == current_user.id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    existing_payment = db.query(Payment).filter(
        Payment.order_id == order_id,
        Payment.user_id == current_user.id
    ).first()

    if existing_payment:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete an order with payment records"
        )

    try:
        affected_products = {}

        for item in order.items:
            if item.product_id is not None:
                product = db.query(Product).filter(
                    Product.id == item.product_id,
                    Product.user_id == current_user.id
                ).with_for_update().first()

                if product:
                    product.stock_quantity += item.quantity
                    affected_products[product.id] = product

        for product in affected_products.values():
            sync_low_stock_reminder(
                db,
                product,
                current_user.id
            )

        db.delete(order)
        db.commit()

        return {
            "message": "Order deleted and inventory restored successfully",
            "order_id": order_id
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete order"
        )
