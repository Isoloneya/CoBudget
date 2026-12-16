from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel

from app.schemas.common import Name, optional_text

Description = optional_text(500)


class BudgetCreate(BaseModel):
    name: Name
    description: Description = None


class BudgetUpdate(BaseModel):
    name: Name | None = None
    description: Description = None


class BudgetOut(BaseModel):
    id: str
    name: str
    description: str | None
    created_at: datetime
    role: str


class CategorySummary(BaseModel):
    id: str
    name: str
    type: str
    limit_amount: Decimal | None
    spent: Decimal
    status: str | None


class BudgetSummary(BaseModel):
    budget_id: str
    income_total: Decimal
    expense_total: Decimal
    balance: Decimal
    categories: list[CategorySummary]