from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from decimal import Decimal

from app.database.connection import get_db
from app.models.payment import Payment
from app.models.order import Order
from app.models.user import User
from app.schemas.payment import PaymentCreate, PaymentResponse
from app.utils.dependencies import get_current_user


router = APIRouter(
    prefix="/api/payments",
    tags=["Payment Management"]
)


# 1. RECORD PAYMENT
@router.post(
    "/",
    response_model=PaymentResponse,
    status_code=status.HTTP_201_CREATED
)
def create_payment(
    payment_data: PaymentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    order = db.query(Order).filter(
        Order.id == payment_data.order_id,
        Order.user_id == current_user.id
    ).first()

    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )

    if payment_data.payment_status == "Completed":
        completed_payments = db.query(Payment).filter(
            Payment.order_id == order.id,
            Payment.user_id == current_user.id,
            Payment.payment_status == "Completed"
        ).all()

        already_paid = sum(
            (p.amount for p in completed_payments),
            Decimal("0.00")
        )

        if already_paid + payment_data.amount > order.total_amount:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Payment exceeds the outstanding order balance"
            )

    new_payment = Payment(
        user_id=current_user.id,
        order_id=order.id,
        amount=payment_data.amount,
        payment_method=payment_data.payment_method,
        payment_status=payment_data.payment_status,
        transaction_id=payment_data.transaction_id,
        notes=payment_data.notes
    )

    try:
        db.add(new_payment)
        db.commit()
        db.refresh(new_payment)
        return new_payment

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to record payment"
        )


# 2. VIEW ALL PAYMENTS
@router.get("/", response_model=list[PaymentResponse])
def get_payments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Payment).filter(
        Payment.user_id == current_user.id
    ).order_by(
        Payment.id.desc()
    ).all()


# 3. VIEW ORDER PAYMENT SUMMARY
@router.get("/order/{order_id}/summary")
def get_order_payment_summary(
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
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )

    payments = db.query(Payment).filter(
        Payment.order_id == order_id,
        Payment.user_id == current_user.id,
        Payment.payment_status == "Completed"
    ).all()

    total_paid = sum(
        (payment.amount for payment in payments),
        Decimal("0.00")
    )

    balance = order.total_amount - total_paid

    if total_paid == 0:
        payment_status = "Unpaid"
    elif balance == 0:
        payment_status = "Paid"
    else:
        payment_status = "Partially Paid"

    return {
        "order_id": order.id,
        "order_total": order.total_amount,
        "total_paid": total_paid,
        "outstanding_balance": balance,
        "payment_status": payment_status
    }


# 4. VIEW SINGLE PAYMENT
@router.get("/{payment_id}", response_model=PaymentResponse)
def get_payment(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    payment = db.query(Payment).filter(
        Payment.id == payment_id,
        Payment.user_id == current_user.id
    ).first()

    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found"
        )

    return payment


# 5. DELETE PAYMENT
@router.delete("/{payment_id}")
def delete_payment(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    payment = db.query(Payment).filter(
        Payment.id == payment_id,
        Payment.user_id == current_user.id
    ).first()

    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found"
        )

    db.delete(payment)
    db.commit()

    return {
        "message": "Payment deleted successfully",
        "payment_id": payment_id
    }
