import uuid
from typing import List, Dict, Any
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.sync_event import ProcessedSyncEvent, SyncEventType
from app.models.order import Order, OrderItem, OrderStatus
from app.models.table import RestaurantTable, TableStatus
from app.models.user import User, UserRole
from app.schemas.sync import SyncBatchRequest, SyncBatchResponse, SyncEventResult
from app.core.dependencies import get_current_user
from app.routers.websocket import manager

router = APIRouter(prefix="/sync", tags=["Sync"])


@router.post("", response_model=SyncBatchResponse)
async def process_sync_batch(
    batch: SyncBatchRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    results: List[SyncEventResult] = []

    for event in batch.events:
        # 1. Idempotency check: has this event UUID already been processed?
        stmt_check = select(ProcessedSyncEvent).where(
            ProcessedSyncEvent.event_id == event.id
        )
        res_check = await db.execute(stmt_check)
        existing = res_check.scalar_one_or_none()

        if existing:
            results.append(
                SyncEventResult(
                    event_id=event.id,
                    status="ignored_duplicate",
                    rejection_reason=existing.rejection_reason
                )
            )
            continue

        # 2. Process based on event type
        ev_status = "applied"
        rejection_reason = None
        now = datetime.now(timezone.utc)

        try:
            if event.type == SyncEventType.ORDER_OPENED:
                table_id = uuid.UUID(str(event.payload.get("table_id")))
                stmt_t = select(RestaurantTable).where(
                    RestaurantTable.id == table_id,
                    RestaurantTable.restaurant_id == current_user.restaurant_id,
                    RestaurantTable.deleted_at == None
                )
                res_t = await db.execute(stmt_t)
                table = res_t.scalar_one_or_none()
                if not table:
                    ev_status = "rejected"
                    rejection_reason = "Table deleted or does not exist."
                else:
                    # Check if an open order already exists
                    stmt_o = select(Order).where(
                        Order.table_id == table_id,
                        Order.restaurant_id == current_user.restaurant_id,
                        Order.status == OrderStatus.OPEN.value
                    )
                    res_o = await db.execute(stmt_o)
                    existing_order = res_o.scalars().first()
                    if not existing_order:
                        order_id = uuid.UUID(str(event.payload.get("order_id"))) if event.payload.get("order_id") else event.id
                        new_order = Order(
                            id=order_id,
                            restaurant_id=current_user.restaurant_id,
                            table_id=table_id,
                            created_by_user_id=current_user.id,
                            status=OrderStatus.OPEN.value,
                            opened_at=event.created_at or now
                        )
                        db.add(new_order)
                        table.status = TableStatus.OCCUPIED.value
                        table.status_updated_at = now

            elif event.type == SyncEventType.ITEM_ADDED:
                order_id = uuid.UUID(str(event.payload.get("order_id")))
                stmt_o = select(Order).where(
                    Order.id == order_id,
                    Order.restaurant_id == current_user.restaurant_id
                )
                res_o = await db.execute(stmt_o)
                order = res_o.scalar_one_or_none()
                if not order:
                    ev_status = "rejected"
                    rejection_reason = "Order does not exist."
                elif order.status != OrderStatus.OPEN.value:
                    ev_status = "rejected"
                    rejection_reason = f"Order already {order.status}. Cannot append items."
                else:
                    item_id = uuid.UUID(str(event.payload.get("item_id"))) if event.payload.get("item_id") else event.id
                    order_item = OrderItem(
                        id=item_id,
                        restaurant_id=current_user.restaurant_id,
                        order_id=order.id,
                        menu_item_id=uuid.UUID(str(event.payload["menu_item_id"])) if event.payload.get("menu_item_id") else None,
                        item_name=event.payload.get("item_name", "Item"),
                        unit_price_paise=int(event.payload.get("unit_price_paise", 0)),
                        quantity=int(event.payload.get("quantity", 1)),
                        notes=event.payload.get("notes"),
                        added_by_user_id=current_user.id
                    )
                    db.add(order_item)

            elif event.type == SyncEventType.TABLE_STATUS_CHANGED:
                table_id = uuid.UUID(str(event.payload.get("table_id")))
                new_status_str = str(event.payload.get("status"))
                stmt_t = select(RestaurantTable).where(
                    RestaurantTable.id == table_id,
                    RestaurantTable.restaurant_id == current_user.restaurant_id,
                    RestaurantTable.deleted_at == None
                )
                res_t = await db.execute(stmt_t)
                table = res_t.scalar_one_or_none()
                if not table:
                    ev_status = "rejected"
                    rejection_reason = "Table deleted or does not exist."
                else:
                    table.status = new_status_str
                    table.status_updated_at = now

            elif event.type == SyncEventType.ITEM_VOIDED:
                if current_user.role not in [UserRole.OWNER, UserRole.MANAGER]:
                    ev_status = "rejected"
                    rejection_reason = "Waiter role cannot void items."
                else:
                    item_id = uuid.UUID(str(event.payload.get("item_id")))
                    stmt_i = select(OrderItem).where(
                        OrderItem.id == item_id,
                        OrderItem.restaurant_id == current_user.restaurant_id
                    )
                    res_i = await db.execute(stmt_i)
                    item = res_i.scalar_one_or_none()
                    if not item:
                        ev_status = "rejected"
                        rejection_reason = "Order item not found."
                    else:
                        item.is_voided = True
                        item.void_reason = event.payload.get("void_reason", "Voided offline")
                        item.voided_by_user_id = current_user.id
                        item.voided_at = now

            else:
                ev_status = "rejected"
                rejection_reason = f"Unsupported event type '{event.type}'"

        except Exception as e:
            ev_status = "rejected"
            rejection_reason = str(e)

        # 3. Save sync record for audit & idempotency
        log_entry = ProcessedSyncEvent(
            event_id=event.id,
            restaurant_id=current_user.restaurant_id,
            user_id=current_user.id,
            event_type=event.type.value,
            status=ev_status,
            rejection_reason=rejection_reason,
            processed_at=now
        )
        db.add(log_entry)
        await db.commit()

        results.append(
            SyncEventResult(
                event_id=event.id,
                status=ev_status,
                rejection_reason=rejection_reason
            )
        )

    # Broadcast updates to restaurant when sync batches are applied
    if any(r.status == "applied" for r in results):
        await manager.broadcast_to_restaurant(
            current_user.restaurant_id,
            {"type": "orders_updated"}
        )
        await manager.broadcast_to_restaurant(
            current_user.restaurant_id,
            {"type": "tables_updated"}
        )

    return SyncBatchResponse(
        processed_count=len(results),
        results=results
    )
