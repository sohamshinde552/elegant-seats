import uuid
from enum import Enum
from datetime import datetime
from typing import Optional, TYPE_CHECKING
from sqlalchemy import String, SmallInteger, ForeignKey, DateTime, Uuid, Index, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.base import TimestampMixin, utc_now

if TYPE_CHECKING:
    from app.models.restaurant import Restaurant


class TableShape(str, Enum):
    SQUARE = "square"
    RECTANGLE = "rectangle"
    ROUND = "round"


class TableStatus(str, Enum):
    FREE = "free"
    OCCUPIED = "occupied"
    BILL_REQUESTED = "bill_requested"


class RestaurantTable(Base, TimestampMixin):
    __tablename__ = "tables"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    restaurant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    table_number: Mapped[str] = mapped_column(String(20), nullable=False)
    chair_count: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    shape: Mapped[str] = mapped_column(String(20), default=TableShape.SQUARE.value, nullable=False)
    
    # Grid position and dimensions
    pos_x: Mapped[int] = mapped_column(SmallInteger, default=0, nullable=False)
    pos_y: Mapped[int] = mapped_column(SmallInteger, default=0, nullable=False)
    width: Mapped[int] = mapped_column(SmallInteger, default=3, nullable=False)
    height: Mapped[int] = mapped_column(SmallInteger, default=3, nullable=False)
    
    # Status
    status: Mapped[str] = mapped_column(String(20), default=TableStatus.FREE.value, nullable=False)
    status_updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    deleted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        CheckConstraint("chair_count >= 1 AND chair_count <= 40", name="chk_chair_count"),
        CheckConstraint("pos_x >= 0", name="chk_pos_x"),
        CheckConstraint("pos_y >= 0", name="chk_pos_y"),
        CheckConstraint("width > 0", name="chk_table_width"),
        CheckConstraint("height > 0", name="chk_table_height"),
        Index("idx_tables_restaurant_status", "restaurant_id", "status"),
        # Partial unique index for active tables per restaurant
        Index(
            "uq_tables_restaurant_table_number_active",
            "restaurant_id",
            "table_number",
            unique=True,
            postgresql_where=(deleted_at == None),
            sqlite_where=(deleted_at == None)
        ),
    )

    restaurant: Mapped["Restaurant"] = relationship("Restaurant", back_populates="tables")
