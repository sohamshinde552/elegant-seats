import uuid
from enum import Enum
from datetime import datetime
from typing import TYPE_CHECKING
from sqlalchemy import String, Integer, BigInteger, ForeignKey, DateTime, Uuid, Index, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.base import utc_now

if TYPE_CHECKING:
    from app.models.order import Order


class PaymentMethod(str, Enum):
    CASH = "cash"
    UPI = "upi"
    CARD = "card"


class Bill(Base):
    __tablename__ = "bills"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    restaurant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("orders.id", ondelete="RESTRICT"), unique=True, nullable=False, index=True
    )
    table_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("tables.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    billed_by_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    
    # Financial calculations in paise & basis points
    subtotal_paise: Mapped[int] = mapped_column(BigInteger, nullable=False)
    discount_bps: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    discount_paise: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    
    gst_rate_bps: Mapped[int] = mapped_column(Integer, nullable=False)
    gst_paise: Mapped[int] = mapped_column(BigInteger, nullable=False)
    
    service_charge_bps: Mapped[int] = mapped_column(Integer, nullable=False)
    service_charge_paise: Mapped[int] = mapped_column(BigInteger, nullable=False)
    
    grand_total_paise: Mapped[int] = mapped_column(BigInteger, nullable=False)
    payment_method: Mapped[str] = mapped_column(String(20), nullable=False)
    
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    __table_args__ = (
        CheckConstraint("subtotal_paise >= 0", name="chk_bill_subtotal_paise"),
        CheckConstraint("discount_bps >= 0 AND discount_bps <= 10000", name="chk_bill_discount_bps"),
        CheckConstraint("discount_paise >= 0", name="chk_bill_discount_paise"),
        CheckConstraint("gst_rate_bps >= 0", name="chk_bill_gst_rate_bps"),
        CheckConstraint("gst_paise >= 0", name="chk_bill_gst_paise"),
        CheckConstraint("service_charge_bps >= 0", name="chk_bill_service_charge_bps"),
        CheckConstraint("service_charge_paise >= 0", name="chk_bill_service_charge_paise"),
        CheckConstraint("grand_total_paise >= 0", name="chk_bill_grand_total_paise"),
        Index("idx_bills_restaurant_created_at", "restaurant_id", "created_at"),
    )

    order: Mapped["Order"] = relationship("Order", back_populates="bill")
