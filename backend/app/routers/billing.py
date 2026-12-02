import uuid
from typing import Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Request, Query
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.bill import Bill, PaymentMethod
from app.models.order import Order, OrderItem, OrderStatus
from app.models.table import RestaurantTable, TableStatus
from app.models.restaurant import Restaurant
from app.models.user import User, UserRole
from app.schemas.bill import BillPreviewResponse, BillSettleRequest, BillResponse
from app.schemas.order import OrderItemResponse
from app.core.dependencies import get_current_user, require_roles
from app.core.billing_calc import calculate_bill_totals
from app.core.audit_logger import log_audit_event

router = APIRouter(tags=["Billing"])


@router.get("/tables/{table_id}/bill/preview", response_model=BillPreviewResponse)
async def preview_table_bill(
    table_id: uuid.UUID,
    discount_bps: int = Query(0, ge=0, le=10000),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # 1. Fetch table
    stmt_t = select(RestaurantTable).where(
        RestaurantTable.id == table_id,
        RestaurantTable.restaurant_id == current_user.restaurant_id,
        RestaurantTable.deleted_at == None
    )
    res_t = await db.execute(stmt_t)
    table = res_t.scalar_one_or_none()
    if not table:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Table not found.")

    # 2. Fetch active open order
    stmt_o = (
        select(Order)
        .options(selectinload(Order.items))
        .where(
            Order.table_id == table_id,
            Order.restaurant_id == current_user.restaurant_id,
            Order.status == OrderStatus.OPEN.value
        )
        .order_by(Order.created_at.desc())
    )
    res_o = await db.execute(stmt_o)
    order = res_o.scalars().first()
    if not order:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No active open order for this table.")

    # 3. Fetch restaurant settings for rates
    stmt_r = select(Restaurant).where(Restaurant.id == current_user.restaurant_id)
    res_r = await db.execute(stmt_r)
    restaurant = res_r.scalar_one()

    # 4. Prepare items payload for calculator
    calc_items = [
        {
            "unit_price_paise": it.unit_price_paise,
            "quantity": it.quantity,
            "is_voided": it.is_voided
        }
        for it in order.items
    ]

    calc = calculate_bill_totals(
        items=calc_items,
        discount_bps=discount_bps,
        gst_rate_bps=restaurant.gst_rate_bps,
        service_charge_bps=restaurant.service_charge_bps
    )

    items_response = [OrderItemResponse.model_validate(it) for it in order.items]

    return BillPreviewResponse(
        order_id=order.id,
        table_id=table.id,
        table_number=table.table_number,
        items=items_response,
        subtotal_paise=calc.subtotal_paise,
        discount_bps=calc.discount_bps,
        discount_paise=calc.discount_paise,
        taxable_amount_paise=calc.taxable_amount_paise,
        gst_rate_bps=calc.gst_rate_bps,
        gst_paise=calc.gst_paise,
        service_charge_bps=calc.service_charge_bps,
        service_charge_paise=calc.service_charge_paise,
        grand_total_paise=calc.grand_total_paise,
        currency=restaurant.currency
    )


@router.post("/tables/{table_id}/bill/settle", response_model=BillResponse)
async def settle_table_bill(
    table_id: uuid.UUID,
    data: BillSettleRequest,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    # 1. Fetch table
    stmt_t = select(RestaurantTable).where(
        RestaurantTable.id == table_id,
        RestaurantTable.restaurant_id == current_user.restaurant_id,
        RestaurantTable.deleted_at == None
    )
    res_t = await db.execute(stmt_t)
    table = res_t.scalar_one_or_none()
    if not table:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Table not found.")

    # 2. Fetch order
    stmt_o = (
        select(Order)
        .options(selectinload(Order.items))
        .where(
            Order.id == data.order_id,
            Order.table_id == table_id,
            Order.restaurant_id == current_user.restaurant_id,
            Order.status == OrderStatus.OPEN.value
        )
    )
    res_o = await db.execute(stmt_o)
    order = res_o.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Active open order not found.")

    # 3. Fetch restaurant rates
    stmt_r = select(Restaurant).where(Restaurant.id == current_user.restaurant_id)
    res_r = await db.execute(stmt_r)
    restaurant = res_r.scalar_one()

    # 4. Strict server-side calculation
    calc_items = [
        {
            "unit_price_paise": it.unit_price_paise,
            "quantity": it.quantity,
            "is_voided": it.is_voided
        }
        for it in order.items
    ]

    calc = calculate_bill_totals(
        items=calc_items,
        discount_bps=data.discount_bps,
        gst_rate_bps=restaurant.gst_rate_bps,
        service_charge_bps=restaurant.service_charge_bps
    )

    now = datetime.now(timezone.utc)

    # 5. Create Bill
    bill = Bill(
        restaurant_id=current_user.restaurant_id,
        order_id=order.id,
        table_id=table.id,
        billed_by_user_id=current_user.id,
        subtotal_paise=calc.subtotal_paise,
        discount_bps=calc.discount_bps,
        discount_paise=calc.discount_paise,
        gst_rate_bps=calc.gst_rate_bps,
        gst_paise=calc.gst_paise,
        service_charge_bps=calc.service_charge_bps,
        service_charge_paise=calc.service_charge_paise,
        grand_total_paise=calc.grand_total_paise,
        payment_method=data.payment_method.value,
        created_at=now
    )
    db.add(bill)

    # 6. Mark order closed/billed
    order.status = OrderStatus.BILLED.value
    order.closed_at = now

    # 7. Reset table to FREE
    table.status = TableStatus.FREE.value
    table.status_updated_at = now

    await db.flush()

    # 8. Audit log
    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="settle_bill",
        entity_name="bill",
        entity_id=bill.id,
        details={
            "order_id": str(order.id),
            "table_number": table.table_number,
            "grand_total_paise": bill.grand_total_paise,
            "payment_method": bill.payment_method,
            "discount_bps": bill.discount_bps,
            "discount_paise": bill.discount_paise
        },
        ip_address=request.client.host if request.client else None
    )

    await db.commit()
    await db.refresh(bill)
    return bill


@router.get("/bills/{bill_id}", response_model=BillResponse)
async def get_bill(
    bill_id: uuid.UUID,
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Bill).where(
        Bill.id == bill_id,
        Bill.restaurant_id == current_user.restaurant_id
    )
    res = await db.execute(stmt)
    bill = res.scalar_one_or_none()
    if not bill:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bill not found.")
    return bill
