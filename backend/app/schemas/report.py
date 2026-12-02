import uuid
from typing import List
from pydantic import BaseModel


class TopItemStats(BaseModel):
    item_name: str
    total_quantity: int
    total_sales_paise: int


class DailyReportResponse(BaseModel):
    date: str
    total_sales_paise: int
    orders_count: int
    bills_count: int
    top_items: List[TopItemStats]
    currency: str
