import uuid
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from app.models.bill import PaymentMethod
from app.schemas.order import OrderItemResponse


class BillPreviewResponse(BaseModel):
    order_id: uuid.UUID
    table_id: uuid.UUID
    table_number: str
    items: List[OrderItemResponse]
    subtotal_paise: int
    discount_bps: int
    discount_paise: int
    taxable_amount_paise: int
    gst_rate_bps: int
    gst_paise: int
    service_charge_bps: int
    service_charge_paise: int
    grand_total_paise: int
    currency: str


class BillSettleRequest(BaseModel):
    order_id: uuid.UUID
    discount_bps: int = Field(0, ge=0, le=10000, description="Discount in basis points (1000 = 10.00%)")
    payment_method: PaymentMethod


class BillResponse(BaseModel):
    id: uuid.UUID
    restaurant_id: uuid.UUID
    order_id: uuid.UUID
    table_id: uuid.UUID
    billed_by_user_id: uuid.UUID
    subtotal_paise: int
    discount_bps: int
    discount_paise: int
    gst_rate_bps: int
    gst_paise: int
    service_charge_bps: int
    service_charge_paise: int
    grand_total_paise: int
    payment_method: PaymentMethod
    created_at: datetime

    class Config:
        from_attributes = True
