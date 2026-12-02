import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict
from app.models.user import UserRole

EMAIL_REGEX = r"^[\w\.\+\-]+@[\w\.\-]+\.[a-zA-Z]{2,}$"


class UserCreate(BaseModel):
    email: str = Field(..., min_length=3, max_length=255, pattern=EMAIL_REGEX)
    full_name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=10, max_length=128)
    role: UserRole


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=120)
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
    password: Optional[str] = Field(None, min_length=10, max_length=128)


class StaffInviteRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255, pattern=EMAIL_REGEX)
    full_name: str = Field(..., min_length=2, max_length=120)
    role: UserRole


class UserResponse(BaseModel):
    id: uuid.UUID
    restaurant_id: uuid.UUID
    email: str
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StaffInviteResponse(UserResponse):
    generated_password: str
