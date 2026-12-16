from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.category import EntryType
from app.schemas.common import Name


class CategoryCreate(BaseModel):
    name: Name
    type: EntryType
    limit_amount: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)


class CategoryUpdate(BaseModel):
    name: Name | None = None
    limit_amount: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)


class CategoryOut(BaseModel):
    id: str
    budget_id: str
    name: str
    type: EntryType
    limit_amount: Decimal | None
    is_archived: bool
