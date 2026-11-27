from pydantic import BaseModel
from decimal import Decimal


class DashboardSummaryResponse(BaseModel):
    total_revenue: Decimal
    total_expenses: Decimal
    net_cash_flow: Decimal
    total_orders: int
    total_customers: int
    total_products: int
    total_payments: int


class MonthlyReportResponse(BaseModel):
    month: str
    revenue: Decimal
    expenses: Decimal
    net_cash_flow: Decimal
