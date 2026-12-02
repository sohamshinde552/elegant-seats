import uuid
import secrets
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.user import User, UserRole
from app.schemas.user import UserCreate, UserUpdate, UserResponse, StaffInviteRequest, StaffInviteResponse
from app.core.security import hash_password
from app.core.dependencies import require_roles
from app.core.audit_logger import log_audit_event

router = APIRouter(prefix="/users", tags=["Users Management"])


@router.get("", response_model=List[UserResponse])
async def list_users(
    current_user: User = Depends(require_roles([UserRole.OWNER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(User)
        .where(User.restaurant_id == current_user.restaurant_id)
        .order_by(User.created_at.asc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    data: UserCreate,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER])),
    db: AsyncSession = Depends(get_db)
):
    clean_email = data.email.lower().strip()
    
    # Enforce owner cannot create another owner
    if data.role == UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot create additional owner accounts for this restaurant."
        )

    # Check unique email across system
    existing = await db.execute(select(User).where(User.email == clean_email))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User with this email already exists."
        )

    hashed_pwd = hash_password(data.password)
    new_user = User(
        restaurant_id=current_user.restaurant_id,
        email=clean_email,
        full_name=data.full_name.strip(),
        hashed_password=hashed_pwd,
        role=data.role.value,
        is_active=True
    )
    db.add(new_user)
    await db.flush()

    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="create_user",
        entity_name="user",
        entity_id=new_user.id,
        details={"email": new_user.email, "role": new_user.role},
        ip_address=request.client.host if request.client else None
    )

    await db.commit()
    await db.refresh(new_user)
    return new_user


@router.post("/invite", response_model=StaffInviteResponse, status_code=status.HTTP_201_CREATED)
async def invite_staff(
    data: StaffInviteRequest,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER])),
    db: AsyncSession = Depends(get_db)
):
    """Owner invites a manager or waiter by email. System auto-generates a password."""
    if data.role == UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot create additional owner accounts."
        )

    # Enforce max 3 managers per restaurant
    if data.role == UserRole.MANAGER:
        mgr_count_stmt = select(func.count()).where(
            User.restaurant_id == current_user.restaurant_id,
            User.role == UserRole.MANAGER.value,
            User.is_active == True
        )
        mgr_result = await db.execute(mgr_count_stmt)
        mgr_count = mgr_result.scalar() or 0
        if mgr_count >= 3:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Maximum of 3 managers allowed per restaurant."
            )

    clean_email = data.email.lower().strip()
    existing = await db.execute(select(User).where(User.email == clean_email))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email already exists."
        )

    # Auto-generate a 12-character password
    raw_password = secrets.token_urlsafe(9)  # produces 12 chars
    hashed_pwd = hash_password(raw_password)

    new_user = User(
        restaurant_id=current_user.restaurant_id,
        email=clean_email,
        full_name=data.full_name.strip(),
        hashed_password=hashed_pwd,
        role=data.role.value,
        is_active=True
    )
    db.add(new_user)
    await db.flush()

    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="invite_staff",
        entity_name="user",
        entity_id=new_user.id,
        details={"email": new_user.email, "role": new_user.role},
        ip_address=request.client.host if request.client else None
    )

    await db.commit()
    await db.refresh(new_user)

    return StaffInviteResponse(
        id=new_user.id,
        restaurant_id=new_user.restaurant_id,
        email=new_user.email,
        full_name=new_user.full_name,
        role=UserRole(new_user.role),
        is_active=new_user.is_active,
        created_at=new_user.created_at,
        generated_password=raw_password
    )


@router.patch("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: uuid.UUID,
    data: UserUpdate,
    request: Request,
    current_user: User = Depends(require_roles([UserRole.OWNER])),
    db: AsyncSession = Depends(get_db)
):
    # Enforce tenant isolation
    stmt = select(User).where(User.id == user_id, User.restaurant_id == current_user.restaurant_id)
    result = await db.execute(stmt)
    target_user = result.scalar_one_or_none()

    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    # Prevent owner from demoting themselves or altering owner role here
    if target_user.id == current_user.id and data.role and data.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Owners cannot demote their own account role."
        )

    audit_details = {}
    if data.full_name is not None:
        target_user.full_name = data.full_name.strip()
        audit_details["full_name"] = target_user.full_name
    if data.role is not None:
        target_user.role = data.role.value
        audit_details["role"] = target_user.role
    if data.is_active is not None:
        target_user.is_active = data.is_active
        audit_details["is_active"] = target_user.is_active
    if data.password is not None:
        target_user.hashed_password = hash_password(data.password)
        audit_details["password_reset"] = True

    await log_audit_event(
        db=db,
        restaurant_id=current_user.restaurant_id,
        user_id=current_user.id,
        action="update_user",
        entity_name="user",
        entity_id=target_user.id,
        details=audit_details,
        ip_address=request.client.host if request.client else None
    )

    await db.commit()
    await db.refresh(target_user)
    return target_user
