import uuid
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.order import Order, OrderItem, OrderStatus
from app.models.table import RestaurantTable, TableStatus
from app.models.menu import MenuItem
from app.models.user import User, UserRole
from app.schemas.order import (
    OrderCreate,
    OrderResponse,
    OrderItemCreate,
    OrderItemResponse,
    OrderItemQuantityUpdate,
    OrderItemVoid
)
from app.core.dependencies import get_current_user, require_roles
from app.core.audit_logger import log_audit_event
from app.routers.websocket import manager

router = APIRouter(tags=["Orders"])


@router.get("/orders", response_model=List[OrderResponse])
async def list_orders(
    table_id: Optional[uuid.UUID] = None,
    order_status: Optional[str] = OrderStatus.OPEN.value,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.restaurant_id == current_user.restaurant_id)
    )
    if table_id:
        stmt = stmt.where(Order.table_id == table_id)
    if order_status:
        stmt = stmt.where(Order.status == order_status)

    stmt = stmt.order_by(Order.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/tables/{table_id}/orders/active", response_model=Optional[OrderResponse])
async def get_active_order_for_table(
    table_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(Order)
        .options(selectinload(Order.items))
        .where(
            Order.restaurant_id == current_user.restaurant_id,
            Order.table_id == table_id,
            Order.status == OrderStatus.OPEN.value
        )
        .order_by(Order.created_at.desc())
    )
    res = await db.execute(stmt)
    order = res.scalars().first()
    return order


@router.post("/orders", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def create_or_append_order(
    data: OrderCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # 1. Verify table exists and belongs to tenant
    stmt_table = select(RestaurantTable).where(
        RestaurantTable.id == data.table_id,
        RestaurantTable.restaurant_id == current_user.restaurant_id,
        RestaurantTable.deleted_at == None
    )
    res_table = await db.execute(stmt_table)
    table = res_table.scalar_one_or_none()
    if not table:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Table not found.")

    # 2. Check if there's already an active open order for this table
    stmt_existing = (
        select(Order)
        .options(selectinload(Order.items))
        .where(
            Order.restaurant_id == current_user.restaurant_id,
            Order.table_id == data.table_id,
            Order.status == OrderStatus.OPEN.value
        )
    )
    res_existing = await db.execute(stmt_existing)
    order = res_existing.scalars().first()

    now = datetime.now(timezone.utc)

    if not order:
        # Create a new open order
        order_id = data.id if data.id else uuid.uuid4()
        order = Order(
            id=order_id,
            restaurant_id=current_user.restaurant_id,
            table_id=data.table_id,
            created_by_user_id=current_user.id,
            status=OrderStatus.OPEN.value,
            opened_at=now
        )
        db.add(order)
        await db.flush()

        # Update table status to occupied if it was free
        if table.status == TableStatus.FREE.value:
            table.status = TableStatus.OCCUPIED.value
            table.status_updated_at = now

    # 3. Add order items if provided
    for item_in in data.items:
        # If client provided menu_item_id, verify and snapshot unit price if not specified
        unit_price = item_in.unit_price_paise
        item_name = item_in.item_name
        if item_in.menu_item_id:
            stmt_menu = select(MenuItem).where(
                MenuItem.id == item_in.menu_item_id,
                MenuItem.restaurant_id == current_user.restaurant_id
            )
            res_menu = await db.execute(stmt_menu)
            menu_item = res_menu.scalar_one_or_none()
            if menu_item:
                unit_price = menu_item.price_paise
                item_name = menu_item.name

        order_item = OrderItem(
            id=item_in.id if item_in.id else uuid.uuid4(),
            restaurant_id=current_user.restaurant_id,
            order_id=order.id,
            menu_item_id=item_in.menu_item_id,
            item_name=item_name,
            unit_price_paise=unit_price,
            quantity=item_in.quantity,
            notes=item_in.notes,
            added_by_user_id=current_user.id
        )
        db.add(order_item)

    await db.commit()

    # Broadcast real-time update to all active devices (kitchen, floor, orders view)
    await manager.broadcast_to_restaurant(
        current_user.restaurant_id,
        {"type": "orders_updated", "table_id": str(data.table_id), "order_id": str(order.id)}
    )
    await manager.broadcast_to_restaurant(
        current_user.restaurant_id,
        {"type": "tables_updated", "table_id": str(data.table_id)}
    )

    # Re-fetch with items loaded
    stmt_full = (
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.id == order.id)
    )
    res_full = await db.execute(stmt_full)
    return res_full.scalar_one()


@router.post("/orders/{order_id}/items", response_model=OrderItemResponse, status_code=status.HTTP_201_CREATED)
async def add_item_to_order(
    order_id: uuid.UUID,
    item_in: OrderItemCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Order).where(
        Order.id == order_id,
        Order.restaurant_id == current_user.restaurant_id
    )
    res = await db.execute(stmt)
    order = res.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    if order.status != OrderStatus.OPEN.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot add items to a closed or billed order.")

    unit_price = item_in.unit_price_paise
    item_name = item_in.item_name
    if item_in.menu_item_id:
        stmt_menu = select(MenuItem).where(
            MenuItem.id == item_in.menu_item_id,
            MenuItem.restaurant_id == current_user.restaurant_id
        )
        res_menu = await db.execute(stmt_menu)
        menu_item = res_menu.scalar_one_or_none()
        if menu_item:
            unit_price = menu_item.price_paise
            item_name = menu_item.name

    new_item = OrderItem(
        id=item_in.id if item_in.id else uuid.uuid4(),
        restaurant_id=current_user.restaurant_id,
        order_id=order.id,
        menu_item_id=item_in.menu_item_id,
        item_name=item_name,
        unit_price_paise=unit_price,
        quantity=item_in.quantity,
        notes=item_in.notes,
        added_by_user_id=current_user.id
    )
    db.add(new_item)
    await db.commit()
    await db.refresh(new_item)

    # Broadcast real-time update to all active devices (kitchen, floor, orders view)
    await manager.broadcast_to_restaurant(
        current_user.restaurant_id,
        {"type": "orders_updated", "table_id": str(order.table_id), "order_id": str(order.id)}
    )

    return new_item


@router.patch("/orders/{order_id}/items/{item_id}/quantity", response_model=OrderItemResponse)
async def update_item_quantity(
    order_id: uuid.UUID,
    item_id: uuid.UUID,
    data: OrderItemQuantityUpdate,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(OrderItem).where(
        OrderItem.id == item_id,
        OrderItem.order_id == order_id,
        OrderItem.restaurant_id == current_user.restaurant_id
    )
    res = await db.execute(stmt)
    item = res.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order item not found.")
    if item.is_voided:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot alter voided item.")

    old_qty = item.quantity
    item.quantity = data.quantity

    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="update_item_quantity",
        entity_name="order_item",
        entity_id=item.id,
        details={"old_quantity": old_qty, "new_quantity": item.quantity, "item_name": item.item_name},
        ip_address=request.client.host if request.client else None
    )

    await db.commit()
    await db.refresh(item)
    return item


@router.patch("/orders/{order_id}/items/{item_id}/void", response_model=OrderItemResponse)
async def void_order_item(
    order_id: uuid.UUID,
    item_id: uuid.UUID,
    data: OrderItemVoid,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(OrderItem).where(
        OrderItem.id == item_id,
        OrderItem.order_id == order_id,
        OrderItem.restaurant_id == current_user.restaurant_id
    )
    res = await db.execute(stmt)
    item = res.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order item not found.")
    if item.is_voided:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Item is already voided.")

    now = datetime.now(timezone.utc)
    item.is_voided = True
    item.void_reason = data.void_reason.strip()
    item.voided_by_user_id = current_user.id
    item.voided_at = now

    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="void_item",
        entity_name="order_item",
        entity_id=item.id,
        details={"reason": item.void_reason, "item_name": item.item_name, "quantity": item.quantity},
        ip_address=request.client.host if request.client else None
    )

    await db.commit()
    await db.refresh(item)
    return item
