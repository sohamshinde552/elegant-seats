import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from app.models.sync_event import SyncEventType


class SyncEventIn(BaseModel):
    id: uuid.UUID = Field(..., description="Unique client-generated event UUID")
    type: SyncEventType
    created_at: datetime
    payload: Dict[str, Any]


class SyncBatchRequest(BaseModel):
    events: List[SyncEventIn]


class SyncEventResult(BaseModel):
    event_id: uuid.UUID
    status: str  # 'applied', 'ignored_duplicate', 'rejected'
    rejection_reason: Optional[str] = None


class SyncBatchResponse(BaseModel):
    processed_count: int
    results: List[SyncEventResult]
