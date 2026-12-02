from datetime import datetime, timezone, date
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.bill import Bill
from app.models.order import Order, OrderItem
from app.models.restaurant import Restaurant
from app.models.user import User, UserRole
from app.schemas.report import DailyReportResponse, TopItemStats
from app.core.dependencies import require_roles

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/daily", response_model=DailyReportResponse)
async def get_daily_report(
    current_user: User = Depends(require_roles([UserRole.OWNER, UserRole.MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    # Today's UTC start
    today = datetime.now(timezone.utc).date()
    start_of_day = datetime(today.year, today.month, today.day, 0, 0, 0, tzinfo=timezone.utc)

    # 1. Bills stats
    stmt_bills = select(
        func.coalesce(func.sum(Bill.grand_total_paise), 0).label("total_sales"),
        func.count(Bill.id).label("bills_count")
    ).where(
        Bill.restaurant_id == current_user.restaurant_id,
        Bill.created_at >= start_of_day
    )
    res_bills = await db.execute(stmt_bills)
    bill_row = res_bills.first()
    total_sales_paise = int(bill_row.total_sales) if bill_row else 0
    bills_count = int(bill_row.bills_count) if bill_row else 0

    # 2. Orders count
    stmt_orders = select(func.count(Order.id)).where(
        Order.restaurant_id == current_user.restaurant_id,
        Order.created_at >= start_of_day
    )
    res_orders = await db.execute(stmt_orders)
    orders_count = res_orders.scalar_one()

    # 3. Top 5 items from order_items (excluding voided)
    stmt_top = (
        select(
            OrderItem.item_name,
            func.sum(OrderItem.quantity).label("total_qty"),
            func.sum(OrderItem.quantity * OrderItem.unit_price_paise).label("total_item_sales")
        )
        .join(Order, Order.id == OrderItem.order_id)
        .where(
            OrderItem.restaurant_id == current_user.restaurant_id,
            OrderItem.is_voided == False,
            Order.created_at >= start_of_day
        )
        .group_by(OrderItem.item_name)
        .order_by(func.sum(OrderItem.quantity * OrderItem.unit_price_paise).desc())
        .limit(5)
    )
    res_top = await db.execute(stmt_top)
    top_items = [
        TopItemStats(
            item_name=row.item_name,
            total_quantity=int(row.total_qty),
            total_sales_paise=int(row.total_item_sales)
        )
        for row in res_top.all()
    ]

    # 4. Currency
    stmt_rest = select(Restaurant.currency).where(Restaurant.id == current_user.restaurant_id)
    res_rest = await db.execute(stmt_rest)
    currency = res_rest.scalar_one_or_none() or "INR"

    return DailyReportResponse(
        date=today.isoformat(),
        total_sales_paise=total_sales_paise,
        orders_count=orders_count,
        bills_count=bills_count,
        top_items=top_items,
        currency=currency
    )
