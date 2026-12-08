from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.user import User
from app.models.customer import Customer
from app.models.order import Order, OrderItem
from app.models.payment import Payment
from app.models.product import Product
from app.models.expense import Expense
from app.models.reminder import Reminder
from app.utils.dependencies import get_current_user
from app.utils.security import hash_password, verify_password

router = APIRouter(
    prefix="/api/settings",
    tags=["Settings"]
)


class AccountDeletionRequest(BaseModel):
    current_password: str


# GET BUSINESS PROFILE
@router.get("/profile")
def get_profile(
    current_user: User = Depends(get_current_user)
):
    return {
        "business_name": current_user.business_name,
        "email": current_user.email,
        "created_at": current_user.created_at
    }


# UPDATE BUSINESS PROFILE
@router.put("/profile")
def update_profile(
    business_name: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    business_name = business_name.strip()

    if len(business_name) < 2 or len(business_name) > 150:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Business name must contain 2 to 150 characters"
        )

    current_user.business_name = business_name
    db.commit()
    db.refresh(current_user)

    return {
        "message": "Business profile updated successfully",
        "business_name": current_user.business_name,
        "email": current_user.email
    }


# CHANGE PASSWORD
@router.put("/password")
def change_password(
    current_password: str,
    new_password: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not verify_password(
        current_password,
        current_user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )

    if len(new_password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must contain at least 8 characters"
        )

    current_user.hashed_password = hash_password(new_password)

    db.commit()

    return {
        "message": "Password changed successfully"
    }


# DELETE ACCOUNT AND ASSOCIATED BUSINESS DATA
@router.delete("/account")
def delete_account(
    request: AccountDeletionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not verify_password(
        request.current_password,
        current_user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )

    try:
        user_id = current_user.id

        # Delete dependent records first.
        db.query(OrderItem).filter(
            OrderItem.order_id.in_(
                db.query(Order.id).filter(Order.user_id == user_id)
            )
        ).delete(synchronize_session=False)

        db.query(Payment).filter(
            Payment.user_id == user_id
        ).delete(synchronize_session=False)

        db.query(Order).filter(
            Order.user_id == user_id
        ).delete(synchronize_session=False)

        db.query(Customer).filter(
            Customer.user_id == user_id
        ).delete(synchronize_session=False)

        db.query(Product).filter(
            Product.user_id == user_id
        ).delete(synchronize_session=False)

        db.query(Expense).filter(
            Expense.user_id == user_id
        ).delete(synchronize_session=False)

        db.query(Reminder).filter(
            Reminder.user_id == user_id
        ).delete(synchronize_session=False)

        # Delete the user last.
        db.delete(current_user)

        db.commit()

        return {
            "message": "Your account and associated business data have been permanently deleted."
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Account deletion failed. Please try again."
        )
