from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database.connection import get_db
from app.utils.dependencies import get_current_user

from app.models.customer import Customer
from app.models.order import Order
from app.models.product import Product
from app.models.payment import Payment
from app.models.expense import Expense


router = APIRouter(
    prefix="/api/search",
    tags=["Global Search"]
)


@router.get("/")
def global_search(
    q: str = Query(..., min_length=1),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    keyword = q.strip()

    if not keyword:
        return {"results": []}

    search_term = f"%{keyword}%"
    results = []

    # Search Customers
    customers = db.query(Customer).filter(
        Customer.user_id == current_user.id,
        or_(
            Customer.name.ilike(search_term),
            Customer.phone.ilike(search_term),
            Customer.email.ilike(search_term)
        )
    ).limit(10).all()

    for item in customers:
        results.append({
            "type": "Customer",
            "id": item.id,
            "title": item.name,
            "subtitle": item.phone or "",
            "link": "/customers"
        })

    # Search Orders
    orders = db.query(Order).filter(
        Order.user_id == current_user.id,
        or_(
            Order.status.ilike(search_term),
            Order.notes.ilike(search_term)
        )
    ).limit(10).all()

    for item in orders:
        results.append({
            "type": "Order",
            "id": item.id,
            "title": f"Order #{item.id}",
            "subtitle": f"{item.status} - ₹{item.total_amount}",
            "link": "/orders"
        })

    # Search Products / Inventory
    products = db.query(Product).filter(
        Product.user_id == current_user.id,
        or_(
            Product.product_name.ilike(search_term),
            Product.category.ilike(search_term),
            Product.supplier.ilike(search_term)
        )
    ).limit(10).all()

    for item in products:
        results.append({
            "type": "Product",
            "id": item.id,
            "title": item.product_name,
            "subtitle": f"Stock: {item.stock_quantity}",
            "link": "/inventory"
        })

    # Search Payments
    payments = db.query(Payment).filter(
        Payment.user_id == current_user.id,
        or_(
            Payment.payment_method.ilike(search_term),
            Payment.payment_status.ilike(search_term),
            Payment.transaction_id.ilike(search_term)
        )
    ).limit(10).all()

    for item in payments:
        results.append({
            "type": "Payment",
            "id": item.id,
            "title": f"Payment #{item.id}",
            "subtitle": f"₹{item.amount} - {item.payment_status}",
            "link": "/payments"
        })

    # Search Expenses
    expenses = db.query(Expense).filter(
        Expense.user_id == current_user.id,
        or_(
            Expense.expense_title.ilike(search_term),
            Expense.category.ilike(search_term),
            Expense.payment_method.ilike(search_term),
            Expense.description.ilike(search_term)
        )
    ).limit(10).all()

    for item in expenses:
        results.append({
            "type": "Expense",
            "id": item.id,
            "title": item.expense_title,
            "subtitle": f"₹{item.amount} - {item.category}",
            "link": "/expenses"
        })

    return {"results": results}
