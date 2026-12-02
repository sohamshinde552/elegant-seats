import uuid
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict
from app.models.user import UserRole

EMAIL_REGEX = r"^[\w\.\+\-]+@[\w\.\-]+\.[a-zA-Z]{2,}$"


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255, pattern=EMAIL_REGEX)
    password: str = Field(..., min_length=1)


class RegisterRestaurantRequest(BaseModel):
    restaurant_name: str = Field(..., min_length=2, max_length=120)
    currency: str = Field("INR", max_length=10)
    owner_name: str = Field(..., min_length=2, max_length=120)
    owner_email: str = Field(..., min_length=3, max_length=255, pattern=EMAIL_REGEX)
    owner_password: str = Field(..., min_length=10, max_length=128)
    gst_rate_bps: int = Field(1800, ge=0, le=10000)
    service_charge_bps: int = Field(500, ge=0, le=3000)


class AuthUserResponse(BaseModel):
    id: uuid.UUID
    restaurant_id: uuid.UUID
    email: str
    full_name: str
    role: UserRole
    restaurant_name: str
    currency: str

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    message: str
    user: AuthUserResponse
    csrf_token: str
