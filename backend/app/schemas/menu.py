import uuid
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict


class MenuCategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    display_order: int = Field(0, ge=0)


class MenuCategoryCreate(MenuCategoryBase):
    pass


class MenuCategoryResponse(MenuCategoryBase):
    id: uuid.UUID
    restaurant_id: uuid.UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MenuItemBase(BaseModel):
    category_id: uuid.UUID
    name: str = Field(..., min_length=1, max_length=120)
    price_paise: int = Field(..., ge=0, description="Price in paise (e.g. 25000 = Rs 250.00)")
    is_veg: bool = True
    is_available: bool = True


class MenuItemCreate(MenuItemBase):
    pass


class MenuItemUpdate(BaseModel):
    category_id: Optional[uuid.UUID] = None
    name: Optional[str] = Field(None, min_length=1, max_length=120)
    price_paise: Optional[int] = Field(None, ge=0)
    is_veg: Optional[bool] = None
    is_available: Optional[bool] = None


class MenuItemResponse(MenuItemBase):
    id: uuid.UUID
    restaurant_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MenuCategoryWithItemsResponse(MenuCategoryResponse):
    items: List[MenuItemResponse] = []

    model_config = ConfigDict(from_attributes=True)


# --- OCR Schemas ---

class OCRExtractedItem(BaseModel):
    category: str
    name: str
    price_paise: int
    is_veg: bool = True
    is_available: bool = True


class OCRPreviewResponse(BaseModel):
    raw_text: str
    categories: List[str]
    items: List[OCRExtractedItem]
    total_extracted: int


class OCRBulkImportItem(BaseModel):
    category_name: str
    name: str
    price_paise: int
    is_veg: bool = True
    is_available: bool = True


class OCRBulkImportRequest(BaseModel):
    items: List[OCRBulkImportItem]


class OCRBulkImportResponse(BaseModel):
    imported_count: int
    categories_created: int
    items: List[MenuItemResponse]
