import uuid
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.restaurant import Restaurant
from app.models.user import User, UserRole
from app.schemas.restaurant import RestaurantResponse, RestaurantUpdate
from app.core.dependencies import get_current_user, require_roles
from app.core.audit_logger import log_audit_event

router = APIRouter(prefix="/restaurant", tags=["Restaurant"])


@router.get("/settings", response_model=RestaurantResponse)
async def get_restaurant_settings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Restaurant).where(Restaurant.id == current_user.restaurant_id)
    result = await db.execute(stmt)
    restaurant = result.scalar_one_or_none()
    if not restaurant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Restaurant not found")
    return restaurant


@router.patch("/settings", response_model=RestaurantResponse)
async def update_restaurant_settings(
    data: RestaurantUpdate,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Restaurant).where(Restaurant.id == current_user.restaurant_id)
    result = await db.execute(stmt)
    restaurant = result.scalar_one_or_none()
    if not restaurant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Restaurant not found")

    update_dict = data.model_dump(exclude_unset=True)
    if not update_dict:
        return restaurant

    for field, value in update_dict.items():
        setattr(restaurant, field, value)

    # Audit log
    await log_audit_event(
        db=db,
        restaurant_id=restaurant.id,
        user_id=current_user.id,
        action="update_restaurant_settings",
        entity_name="restaurant",
        entity_id=restaurant.id,
        details=update_dict,
        ip_address=request.client.host if request.client else None
    )

    await db.commit()
    await db.refresh(restaurant)
    return restaurant
