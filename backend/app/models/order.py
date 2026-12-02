import uuid
from enum import Enum
from datetime import datetime
from typing import List, Optional, TYPE_CHECKING
from sqlalchemy import String, Integer, SmallInteger, Boolean, ForeignKey, DateTime, Uuid, Index, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.base import TimestampMixin, utc_now

if TYPE_CHECKING:
    from app.models.restaurant import Restaurant
    from app.models.bill import Bill


class OrderStatus(str, Enum):
    OPEN = "open"
    BILLED = "billed"
    CANCELLED = "cancelled"


class Order(Base, TimestampMixin):
    __tablename__ = "orders"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    restaurant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    table_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("tables.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    created_by_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    status: Mapped[str] = mapped_column(String(20), default=OrderStatus.OPEN.value, nullable=False)
    opened_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    closed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        Index("idx_orders_restaurant_table_status", "restaurant_id", "table_id", "status"),
        Index("idx_orders_restaurant_created_at", "restaurant_id", "created_at"),
    )

    restaurant: Mapped["Restaurant"] = relationship("Restaurant", back_populates="orders")
    items: Mapped[List["OrderItem"]] = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    bill: Mapped[Optional["Bill"]] = relationship("Bill", back_populates="order", uselist=False)


class OrderItem(Base):
    __tablename__ = "order_items"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    restaurant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    menu_item_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("menu_items.id", ondelete="SET NULL"), nullable=True
    )
    
    # Snapshot at time of ordering
    item_name: Mapped[str] = mapped_column(String(120), nullable=False)
    unit_price_paise: Mapped[int] = mapped_column(Integer, nullable=False)
    
    quantity: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    
    # Void tracking
    is_voided: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    void_reason: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    voided_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    voided_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    
    added_by_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    __table_args__ = (
        CheckConstraint("unit_price_paise >= 0", name="chk_order_item_unit_price"),
        CheckConstraint("quantity > 0", name="chk_order_item_quantity"),
        Index("idx_order_items_restaurant_stats", "restaurant_id", "created_at"),
    )

    order: Mapped["Order"] = relationship("Order", back_populates="items")
