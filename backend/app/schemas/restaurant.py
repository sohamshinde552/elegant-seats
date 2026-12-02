import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict


class RestaurantBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    currency: str = Field("INR", max_length=10)
    gst_rate_bps: int = Field(1800, ge=0, le=10000)
    service_charge_bps: int = Field(500, ge=0, le=3000)
    floor_grid_width: int = Field(24, ge=8, le=100)
    floor_grid_height: int = Field(24, ge=8, le=100)


class RestaurantUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=120)
    currency: Optional[str] = Field(None, max_length=10)
    gst_rate_bps: Optional[int] = Field(None, ge=0, le=10000)
    service_charge_bps: Optional[int] = Field(None, ge=0, le=3000)
    floor_grid_width: Optional[int] = Field(None, ge=8, le=100)
    floor_grid_height: Optional[int] = Field(None, ge=8, le=100)


class RestaurantResponse(RestaurantBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
