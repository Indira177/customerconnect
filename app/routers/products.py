from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime

from app.database.connection import get_db
from app.models.product import Product
from app.models.reminder import Reminder
from app.models.user import User
from app.schemas.product import (
    ProductCreate,
    ProductUpdate,
    ProductResponse
)
from app.utils.dependencies import get_current_user


router = APIRouter(
    prefix="/api/products",
    tags=["Inventory Management"]
)


# HELPER: AUTOMATICALLY SYNCHRONIZE LOW-STOCK REMINDER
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


# 1. ADD PRODUCT
@router.post(
    "/",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED
)
def create_product(
    product_data: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_product = Product(
        user_id=current_user.id,
        **product_data.model_dump()
    )

    try:
        db.add(new_product)
        db.flush()

        sync_low_stock_reminder(
            db,
            new_product,
            current_user.id
        )

        db.commit()
        db.refresh(new_product)
        return new_product

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to add product"
        )


# 2. VIEW ALL PRODUCTS
@router.get("/", response_model=list[ProductResponse])
def get_products(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Product).filter(
        Product.user_id == current_user.id
    ).order_by(
        Product.id.desc()
    ).all()


# 3. VIEW SINGLE PRODUCT
@router.get("/{product_id}", response_model=ProductResponse)
def get_product(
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
            detail="Product not found"
        )

    return product


# 4. UPDATE PRODUCT AND SYNCHRONIZE REMINDERS
@router.put("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    product_data: ProductUpdate,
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
            detail="Product not found"
        )

    update_data = product_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="Please provide at least one field to update"
        )

    for field, value in update_data.items():
        setattr(product, field, value)

    try:
        sync_low_stock_reminder(
            db,
            product,
            current_user.id
        )

        db.commit()
        db.refresh(product)
        return product

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update product"
        )


# 5. DELETE PRODUCT
@router.delete("/{product_id}")
def delete_product(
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
            detail="Product not found"
        )

    try:
        reminder_title = f"Low stock alert: {product.product_name}"

        pending_reminders = db.query(Reminder).filter(
            Reminder.user_id == current_user.id,
            Reminder.reminder_type == "Low Stock",
            Reminder.title == reminder_title,
            Reminder.status == "Pending"
        ).all()

        for reminder in pending_reminders:
            reminder.status = "Completed"

        db.delete(product)
        db.commit()

        return {
            "message": "Product deleted successfully",
            "product_id": product_id
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete product"
        )


# 6. LOW STOCK ALERTS
@router.get("/alerts/low-stock")
def get_low_stock_products(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    products = db.query(Product).filter(
        Product.user_id == current_user.id,
        Product.stock_quantity <= Product.low_stock_threshold
    ).all()

    return {
        "total_low_stock_products": len(products),
        "products": products
    }
