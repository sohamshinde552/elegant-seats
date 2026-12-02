import uuid
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from app.models.order import OrderStatus


class OrderItemCreate(BaseModel):
    id: Optional[uuid.UUID] = Field(None, description="Optional client-generated UUID for offline idempotency")
    menu_item_id: Optional[uuid.UUID] = None
    item_name: str = Field(..., min_length=1, max_length=120)
    unit_price_paise: int = Field(..., ge=0)
    quantity: int = Field(..., ge=1, le=100)
    notes: Optional[str] = Field(None, max_length=500)


class OrderItemQuantityUpdate(BaseModel):
    quantity: int = Field(..., ge=1, le=100)


class OrderItemVoid(BaseModel):
    void_reason: str = Field(..., min_length=3, max_length=255)


class OrderItemResponse(BaseModel):
    id: uuid.UUID
    order_id: uuid.UUID
    menu_item_id: Optional[uuid.UUID]
    item_name: str
    unit_price_paise: int
    quantity: int
    notes: Optional[str]
    is_voided: bool
    void_reason: Optional[str]
    voided_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


class OrderCreate(BaseModel):
    id: Optional[uuid.UUID] = Field(None, description="Client-generated UUID for offline sync")
    table_id: uuid.UUID
    items: List[OrderItemCreate] = []


class OrderResponse(BaseModel):
    id: uuid.UUID
    restaurant_id: uuid.UUID
    table_id: uuid.UUID
    created_by_user_id: uuid.UUID
    status: OrderStatus
    opened_at: datetime
    closed_at: Optional[datetime]
    created_at: datetime
    items: List[OrderItemResponse] = []

    class Config:
        from_attributes = True
