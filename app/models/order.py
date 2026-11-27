from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    ForeignKey,
    Numeric
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)

    status = Column(String(30), nullable=False, default="Pending")

    total_amount = Column(Numeric(12, 2), nullable=False, default=0)

    order_date = Column(DateTime(timezone=True), server_default=func.now())

    delivery_date = Column(DateTime(timezone=True), nullable=True)

    notes = Column(String(500), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    items = relationship(
        "OrderItem",
        back_populates="order",
        cascade="all, delete-orphan"
    )


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)

    order_id = Column(
        Integer,
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False
    )

    # Link to inventory product; nullable for historical orders
    product_id = Column(
        Integer,
        ForeignKey("products.id", ondelete="SET NULL"),
        nullable=True
    )

    item_name = Column(String(200), nullable=False)

    quantity = Column(Integer, nullable=False)

    unit_price = Column(Numeric(12, 2), nullable=False)

    # Purchase cost saved when the order is created
    unit_cost = Column(Numeric(12, 2), nullable=True)

    line_total = Column(Numeric(12, 2), nullable=False)

    order = relationship("Order", back_populates="items")
