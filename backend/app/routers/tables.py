import uuid
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.table import RestaurantTable, TableStatus, TableShape
from app.models.order import Order, OrderStatus
from app.models.user import User, UserRole
from app.schemas.table import (
    TableCreate,
    TableUpdate,
    TableStatusUpdate,
    TableResponse
)
from app.core.dependencies import get_current_user, require_roles
from app.core.audit_logger import log_audit_event
from app.routers.websocket import manager

router = APIRouter(prefix="/tables", tags=["Tables"])


@router.get("", response_model=List[TableResponse])
async def list_tables(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(RestaurantTable)
        .where(
            RestaurantTable.restaurant_id == current_user.restaurant_id,
            RestaurantTable.deleted_at == None
        )
        .order_by(RestaurantTable.table_number.asc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("", response_model=TableResponse, status_code=status.HTTP_201_CREATED)
async def create_table(
    data: TableCreate,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    # Check table number uniqueness among active tables in this restaurant
    stmt = select(RestaurantTable).where(
        RestaurantTable.restaurant_id == current_user.restaurant_id,
        RestaurantTable.table_number == data.table_number.strip(),
        RestaurantTable.deleted_at == None
    )
    existing = await db.execute(stmt)
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Table number '{data.table_number}' already exists in your restaurant."
        )

    new_table = RestaurantTable(
        restaurant_id=current_user.restaurant_id,
        table_number=data.table_number.strip(),
        chair_count=data.chair_count,
        shape=data.shape.value,
        pos_x=data.pos_x,
        pos_y=data.pos_y,
        width=data.width,
        height=data.height,
        status=TableStatus.FREE.value
    )
    db.add(new_table)
    await db.flush()

    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="create_table",
        entity_name="table",
        entity_id=new_table.id,
        details={"table_number": new_table.table_number, "chair_count": new_table.chair_count},
        ip_address=request.client.host if request.client else None
    )

    await db.commit()
    await db.refresh(new_table)
    return new_table


@router.patch("/{table_id}", response_model=TableResponse)
async def update_table(
    table_id: uuid.UUID,
    data: TableUpdate,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(RestaurantTable).where(
        RestaurantTable.id == table_id,
        RestaurantTable.restaurant_id == current_user.restaurant_id,
        RestaurantTable.deleted_at == None
    )
    result = await db.execute(stmt)
    table_obj = result.scalar_one_or_none()
    if not table_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Table not found")

    update_dict = data.model_dump(exclude_unset=True)
    if not update_dict:
        return table_obj

    if "table_number" in update_dict and update_dict["table_number"] != table_obj.table_number:
        # Check uniqueness
        check_stmt = select(RestaurantTable).where(
            RestaurantTable.restaurant_id == current_user.restaurant_id,
            RestaurantTable.table_number == update_dict["table_number"].strip(),
            RestaurantTable.id != table_id,
            RestaurantTable.deleted_at == None
        )
        if (await db.execute(check_stmt)).scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Table number '{update_dict['table_number']}' already in use."
            )
        table_obj.table_number = update_dict["table_number"].strip()

    if "shape" in update_dict and update_dict["shape"]:
        table_obj.shape = update_dict["shape"].value

    for field in ("chair_count", "pos_x", "pos_y", "width", "height"):
        if field in update_dict and update_dict[field] is not None:
            setattr(table_obj, field, update_dict[field])

    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="update_table",
        entity_name="table",
        entity_id=table_obj.id,
        details=update_dict,
        ip_address=request.client.host if request.client else None
    )

    await db.commit()
    await db.refresh(table_obj)

    # Broadcast table update
    await manager.broadcast_to_restaurant(
        current_user.restaurant_id,
        {"type": "tables_updated", "table_id": str(table_obj.id), "status": table_obj.status}
    )

    return table_obj


@router.patch("/{table_id}/status", response_model=TableResponse)
async def update_table_status(
    table_id: uuid.UUID,
    data: TableStatusUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(RestaurantTable).where(
        RestaurantTable.id == table_id,
        RestaurantTable.restaurant_id == current_user.restaurant_id,
        RestaurantTable.deleted_at == None
    )
    result = await db.execute(stmt)
    table_obj = result.scalar_one_or_none()
    if not table_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Table not found")

    old_status = table_obj.status
    table_obj.status = data.status.value
    table_obj.status_updated_at = datetime.now(timezone.utc)

    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="update_table_status",
        entity_name="table",
        entity_id=table_obj.id,
        details={"old_status": old_status, "new_status": table_obj.status},
        ip_address=request.client.host if request.client else None
    )

    await db.commit()
    await db.refresh(table_obj)

    # Broadcast table update
    await manager.broadcast_to_restaurant(
        current_user.restaurant_id,
        {"type": "tables_updated", "table_id": str(table_obj.id), "status": table_obj.status}
    )

    return table_obj


@router.delete("/{table_id}")
async def delete_table(
    table_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(RestaurantTable).where(
        RestaurantTable.id == table_id,
        RestaurantTable.restaurant_id == current_user.restaurant_id,
        RestaurantTable.deleted_at == None
    )
    result = await db.execute(stmt)
    table_obj = result.scalar_one_or_none()
    if not table_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Table not found")

    # Check if table has open orders
    order_stmt = select(Order).where(
        Order.table_id == table_id,
        Order.status == OrderStatus.OPEN.value
    )
    open_orders = (await db.execute(order_stmt)).scalars().all()
    if open_orders:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete a table with active open orders. Settle or cancel open orders first."
        )

    # Soft delete
    table_obj.deleted_at = datetime.now(timezone.utc)

    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="delete_table",
        entity_name="table",
        entity_id=table_obj.id,
        details={"table_number": table_obj.table_number},
        ip_address=request.client.host if request.client else None
    )

    await db.commit()
    return {"message": f"Table '{table_obj.table_number}' successfully deleted"}
