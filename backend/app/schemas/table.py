import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field
from app.models.table import TableShape, TableStatus


class TableBase(BaseModel):
    table_number: str = Field(..., min_length=1, max_length=20)
    chair_count: int = Field(..., ge=1, le=40)
    shape: TableShape = TableShape.SQUARE
    pos_x: int = Field(0, ge=0)
    pos_y: int = Field(0, ge=0)
    width: int = Field(3, ge=1, le=20)
    height: int = Field(3, ge=1, le=20)


class TableCreate(TableBase):
    pass


class TableUpdate(BaseModel):
    table_number: Optional[str] = Field(None, min_length=1, max_length=20)
    chair_count: Optional[int] = Field(None, ge=1, le=40)
    shape: Optional[TableShape] = None
    pos_x: Optional[int] = Field(None, ge=0)
    pos_y: Optional[int] = Field(None, ge=0)
    width: Optional[int] = Field(None, ge=1, le=20)
    height: Optional[int] = Field(None, ge=1, le=20)


class TableStatusUpdate(BaseModel):
    status: TableStatus


class TableResponse(TableBase):
    id: uuid.UUID
    restaurant_id: uuid.UUID
    status: TableStatus
    status_updated_at: datetime
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
