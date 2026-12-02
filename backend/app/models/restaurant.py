import uuid
from typing import List, TYPE_CHECKING
from sqlalchemy import String, Integer, SmallInteger, CheckConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.base import TimestampMixin

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.table import RestaurantTable
    from app.models.menu import MenuCategory, MenuItem
    from app.models.order import Order


class Restaurant(Base, TimestampMixin):
    __tablename__ = "restaurants"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    currency: Mapped[str] = mapped_column(String(10), default="INR", nullable=False)
    
    # Rates in basis points (1800 = 18.00%)
    gst_rate_bps: Mapped[int] = mapped_column(Integer, default=1800, nullable=False)
    service_charge_bps: Mapped[int] = mapped_column(Integer, default=500, nullable=False)
    
    # Floor grid configuration
    floor_grid_width: Mapped[int] = mapped_column(SmallInteger, default=24, nullable=False)
    floor_grid_height: Mapped[int] = mapped_column(SmallInteger, default=24, nullable=False)

    __table_args__ = (
        CheckConstraint("gst_rate_bps >= 0 AND gst_rate_bps <= 10000", name="chk_gst_rate_bps"),
        CheckConstraint("service_charge_bps >= 0 AND service_charge_bps <= 3000", name="chk_service_charge_bps"),
        CheckConstraint("floor_grid_width >= 8 AND floor_grid_width <= 100", name="chk_floor_grid_width"),
        CheckConstraint("floor_grid_height >= 8 AND floor_grid_height <= 100", name="chk_floor_grid_height"),
    )

    # Relationships
    users: Mapped[List["User"]] = relationship("User", back_populates="restaurant", cascade="all, delete-orphan")
    tables: Mapped[List["RestaurantTable"]] = relationship("RestaurantTable", back_populates="restaurant", cascade="all, delete-orphan")
    categories: Mapped[List["MenuCategory"]] = relationship("MenuCategory", back_populates="restaurant", cascade="all, delete-orphan")
    menu_items: Mapped[List["MenuItem"]] = relationship("MenuItem", back_populates="restaurant", cascade="all, delete-orphan")
    orders: Mapped[List["Order"]] = relationship("Order", back_populates="restaurant", cascade="all, delete-orphan")
