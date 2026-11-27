from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.user import User
from app.utils.dependencies import get_current_user
from app.utils.security import hash_password, verify_password

router = APIRouter(
    prefix="/api/settings",
    tags=["Settings"]
)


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
