from app.database.connection import Base, engine

# Import all database models
from app.models.user import User
from app.models.customer import Customer
from app.models.order import Order, OrderItem
from app.models.payment import Payment
from app.models.product import Product
from app.models.expense import Expense
from app.models.reminder import Reminder

def create_tables():
    Base.metadata.create_all(bind=engine)
    print("CustomerConnect database tables created successfully!")


if __name__ == "__main__":
    create_tables()
