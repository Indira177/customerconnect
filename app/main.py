import os

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware

from app.routers.auth import router as auth_router
from app.routers.customers import router as customer_router
from app.routers.orders import router as order_router
from app.routers.payments import router as payment_router
from app.routers.products import router as product_router
from app.routers.expenses import router as expense_router
from app.routers.dashboard import router as dashboard_router
from app.routers.reminders import router as reminder_router
from app.routers.ai_assistant import router as ai_assistant_router
from app.routers.reports import router as reports_router
from app.routers import settings, search

from app.models.user import User
from app.utils.dependencies import get_current_user


app = FastAPI(
    title="CustomerConnect",
    description="Your Complete Business Management Solution",
    version="1.0.0"
)


# CORS CONFIGURATION
allowed_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173"
)

origins = [
    origin.strip()
    for origin in allowed_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# REGISTER ROUTERS
app.include_router(auth_router)
app.include_router(customer_router)
app.include_router(order_router)
app.include_router(payment_router)
app.include_router(product_router)
app.include_router(expense_router)
app.include_router(dashboard_router)
app.include_router(reminder_router)
app.include_router(ai_assistant_router)
app.include_router(reports_router)
app.include_router(settings.router)
app.include_router(search.router)


@app.get("/")
def home():
    return {
        "message": "Welcome to CustomerConnect!",
        "description": "Manage Better. Grow Smarter!",
        "status": "Running Successfully"
    }


@app.get("/api/health")
def health_check():
    return {
        "application": "CustomerConnect",
        "status": "UP"
    }


@app.get("/api/auth/me")
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return {
        "message": "Authentication successful!",
        "user_id": current_user.id,
        "business_name": current_user.business_name,
        "email": current_user.email
    }
