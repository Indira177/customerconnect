from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timezone

from app.database.connection import get_db
from app.models.reminder import Reminder
from app.models.product import Product
from app.models.user import User
from app.schemas.reminder import (
    ReminderCreate,
    ReminderUpdate,
    ReminderResponse
)
from app.utils.dependencies import get_current_user


router = APIRouter(
    prefix="/api/reminders",
    tags=["Reminder Management"]
)


# 1. CREATE REMINDER
@router.post(
    "/",
    response_model=ReminderResponse,
    status_code=status.HTTP_201_CREATED
)
def create_reminder(
    reminder_data: ReminderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_reminder = Reminder(
        user_id=current_user.id,
        title=reminder_data.title,
        description=reminder_data.description,
        reminder_type=reminder_data.reminder_type,
        due_date=reminder_data.due_date,
        priority=reminder_data.priority,
        status="Pending"
    )

    try:
        db.add(new_reminder)
        db.commit()
        db.refresh(new_reminder)
        return new_reminder
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create reminder"
        )


# 2. VIEW ALL REMINDERS
@router.get("/", response_model=list[ReminderResponse])
def get_reminders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Reminder).filter(
        Reminder.user_id == current_user.id
    ).order_by(Reminder.due_date.asc()).all()


# 3. VIEW ONE REMINDER
@router.get("/{reminder_id}", response_model=ReminderResponse)
def get_reminder(
    reminder_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    reminder = db.query(Reminder).filter(
        Reminder.id == reminder_id,
        Reminder.user_id == current_user.id
    ).first()

    if not reminder:
        raise HTTPException(
            status_code=404,
            detail="Reminder not found"
        )

    return reminder


# 4. UPDATE REMINDER
@router.put("/{reminder_id}", response_model=ReminderResponse)
def update_reminder(
    reminder_id: int,
    reminder_data: ReminderUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    reminder = db.query(Reminder).filter(
        Reminder.id == reminder_id,
        Reminder.user_id == current_user.id
    ).first()

    if not reminder:
        raise HTTPException(
            status_code=404,
            detail="Reminder not found"
        )

    update_data = reminder_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="Please provide at least one field to update"
        )

    for field, value in update_data.items():
        setattr(reminder, field, value)

    try:
        db.commit()
        db.refresh(reminder)
        return reminder
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update reminder"
        )


# 5. DELETE REMINDER
@router.delete("/{reminder_id}")
def delete_reminder(
    reminder_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    reminder = db.query(Reminder).filter(
        Reminder.id == reminder_id,
        Reminder.user_id == current_user.id
    ).first()

    if not reminder:
        raise HTTPException(
            status_code=404,
            detail="Reminder not found"
        )

    try:
        db.delete(reminder)
        db.commit()

        return {
            "message": "Reminder deleted successfully",
            "reminder_id": reminder_id
        }
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete reminder"
        )


# 6. VIEW PENDING REMINDERS
@router.get("/pending/list", response_model=list[ReminderResponse])
def get_pending_reminders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Reminder).filter(
        Reminder.user_id == current_user.id,
        Reminder.status == "Pending"
    ).order_by(Reminder.due_date.asc()).all()


# 7. VIEW OVERDUE REMINDERS
@router.get("/overdue/list", response_model=list[ReminderResponse])
def get_overdue_reminders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    now = datetime.now(timezone.utc).replace(tzinfo=None)

    return db.query(Reminder).filter(
        Reminder.user_id == current_user.id,
        Reminder.status == "Pending",
        Reminder.due_date < now
    ).order_by(Reminder.due_date.asc()).all()


# 8. GENERATE LOW-STOCK REMINDERS
@router.post("/generate/low-stock")
def generate_low_stock_reminders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    products = db.query(Product).filter(
        Product.user_id == current_user.id,
        Product.stock_quantity <= Product.low_stock_threshold
    ).all()

    created_reminders = []

    try:
        for product in products:
            reminder_title = f"Low stock alert: {product.product_name}"

            existing_reminder = db.query(Reminder).filter(
                Reminder.user_id == current_user.id,
                Reminder.reminder_type == "Low Stock",
                Reminder.title == reminder_title,
                Reminder.status == "Pending"
            ).first()

            if existing_reminder:
                continue

            new_reminder = Reminder(
                user_id=current_user.id,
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

            created_reminders.append({
                "product_id": product.id,
                "product_name": product.product_name,
                "stock_quantity": product.stock_quantity
            })

        db.commit()

        return {
            "message": "Low-stock reminders generated successfully",
            "total_low_stock_products": len(products),
            "new_reminders_created": len(created_reminders),
            "reminders": created_reminders
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to generate low-stock reminders"
        )
