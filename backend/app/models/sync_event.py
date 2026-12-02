import uuid
from enum import Enum
from datetime import datetime
from typing import Optional
from sqlalchemy import String, ForeignKey, DateTime, Uuid, Index
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base
from app.models.base import utc_now


class SyncEventType(str, Enum):
    TABLE_STATUS_CHANGED = "table_status_changed"
    ORDER_OPENED = "order_opened"
    ITEM_ADDED = "item_added"
    ITEM_VOIDED = "item_voided"


class ProcessedSyncEvent(Base):
    __tablename__ = "processed_sync_events"

    # Client-generated UUID
    event_id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True)
    restaurant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    event_type: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[str] = mapped_column(String(30), nullable=False)  # applied, rejected, ignored_duplicate
    rejection_reason: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    processed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    __table_args__ = (
        Index("idx_processed_sync_events_tenant", "restaurant_id", "processed_at"),
    )
