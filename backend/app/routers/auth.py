import uuid
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Response, Request
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.config import settings
from app.models.restaurant import Restaurant
from app.models.user import User, UserSession, UserRole
from app.schemas.auth import (
    LoginRequest,
    RegisterRestaurantRequest,
    TokenResponse,
    AuthUserResponse
)
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    generate_random_token,
    hash_session_token,
)
from app.models.base import utc_now
from app.core.dependencies import get_current_user
from app.core.audit_logger import log_audit_event

router = APIRouter(prefix="/auth", tags=["Authentication"])


def set_auth_cookies(response: Response, access_token: str, refresh_token: str, csrf_token: str):
    """Sets secure httpOnly cookies for access & refresh tokens, and readable cookie for CSRF."""
    response.set_cookie(
        key=settings.ACCESS_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/"
    )
    response.set_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        path="/"
    )
    response.set_cookie(
        key=settings.CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,  # Accessible by JavaScript to include in X-CSRF-Token header
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        path="/"
    )


def clear_auth_cookies(response: Response):
    response.delete_cookie(settings.ACCESS_COOKIE_NAME, path="/")
    response.delete_cookie(settings.REFRESH_COOKIE_NAME, path="/")
    response.delete_cookie(settings.CSRF_COOKIE_NAME, path="/")


@router.post("/register-restaurant", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register_restaurant(
    data: RegisterRestaurantRequest,
    response: Response,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    # Check if email is already taken (stored lowercase)
    clean_email = data.owner_email.lower().strip()
    existing_user = await db.execute(select(User).where(User.email == clean_email))
    if existing_user.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )

    # 1. Create Restaurant
    restaurant = Restaurant(
        name=data.restaurant_name.strip(),
        currency=data.currency.strip().upper(),
        gst_rate_bps=data.gst_rate_bps,
        service_charge_bps=data.service_charge_bps,
    )
    db.add(restaurant)
    await db.flush()

    # 2. Create Owner User
    hashed_pwd = hash_password(data.owner_password)
    owner = User(
        restaurant_id=restaurant.id,
        email=clean_email,
        full_name=data.owner_name.strip(),
        hashed_password=hashed_pwd,
        role=UserRole.OWNER.value,
        is_active=True
    )
    db.add(owner)
    await db.flush()

    # 3. Create Session & Tokens
    refresh_raw = generate_random_token()
    csrf_token = generate_random_token(16)
    session_entry = UserSession(
        user_id=owner.id,
        token_hash=hash_session_token(refresh_raw),
        user_agent=request.headers.get("User-Agent"),
        ip_address=request.client.host if request.client else None,
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    )
    db.add(session_entry)

    # 4. Audit Log
    await log_audit_event(
        db=db,
        restaurant_id=restaurant.id,
        user_id=owner.id,
        action="register_restaurant",
        entity_name="restaurant",
        entity_id=restaurant.id,
        details={"restaurant_name": restaurant.name, "owner_email": owner.email},
        ip_address=request.client.host if request.client else None
    )

    await db.commit()

    # Issue access token
    access_token = create_access_token({"sub": str(owner.id), "role": owner.role, "rid": str(restaurant.id)})
    set_auth_cookies(response, access_token, refresh_raw, csrf_token)

    return TokenResponse(
        message="Restaurant registered successfully",
        csrf_token=csrf_token,
        user=AuthUserResponse(
            id=owner.id,
            restaurant_id=restaurant.id,
            email=owner.email,
            full_name=owner.full_name,
            role=UserRole(owner.role),
            restaurant_name=restaurant.name,
            currency=restaurant.currency
        )
    )


@router.post("/login", response_model=TokenResponse)
async def login(
    data: LoginRequest,
    response: Response,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    clean_email = data.email.lower().strip()
    stmt = select(User).where(User.email == clean_email, User.is_active == True)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    # Fetch Restaurant metadata
    res_stmt = select(Restaurant).where(Restaurant.id == user.restaurant_id)
    res_result = await db.execute(res_stmt)
    restaurant = res_result.scalar_one()

    # Generate Session & Tokens
    refresh_raw = generate_random_token()
    csrf_token = generate_random_token(16)
    session_entry = UserSession(
        user_id=user.id,
        token_hash=hash_session_token(refresh_raw),
        user_agent=request.headers.get("User-Agent"),
        ip_address=request.client.host if request.client else None,
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    )
    db.add(session_entry)

    # Audit Log
    await log_audit_event(
        db=db,
        restaurant_id=restaurant.id,
        user_id=user.id,
        action="login",
        entity_name="user",
        entity_id=user.id,
        details={"email": user.email, "role": user.role},
        ip_address=request.client.host if request.client else None
    )

    await db.commit()

    access_token = create_access_token({"sub": str(user.id), "role": user.role, "rid": str(restaurant.id)})
    set_auth_cookies(response, access_token, refresh_raw, csrf_token)

    return TokenResponse(
        message="Login successful",
        csrf_token=csrf_token,
        user=AuthUserResponse(
            id=user.id,
            restaurant_id=restaurant.id,
            email=user.email,
            full_name=user.full_name,
            role=UserRole(user.role),
            restaurant_name=restaurant.name,
            currency=restaurant.currency
        )
    )


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    refresh_cookie = request.cookies.get(settings.REFRESH_COOKIE_NAME)
    if not refresh_cookie:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing refresh token."
        )

    token_hash = hash_session_token(refresh_cookie)
    now = datetime.now(timezone.utc)
    stmt = (
        select(UserSession, User, Restaurant)
        .join(User, UserSession.user_id == User.id)
        .join(Restaurant, User.restaurant_id == Restaurant.id)
        .where(
            UserSession.token_hash == token_hash,
            UserSession.revoked_at == None,
            UserSession.expires_at > now,
            User.is_active == True
        )
    )
    result = await db.execute(stmt)
    row = result.first()

    if not row:
        clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session. Please log in again."
        )

    session_entry, user, restaurant = row

    # Rotate Refresh Token
    session_entry.revoked_at = now
    new_refresh_raw = generate_random_token()
    csrf_token = generate_random_token(16)
    new_session = UserSession(
        user_id=user.id,
        token_hash=hash_session_token(new_refresh_raw),
        user_agent=request.headers.get("User-Agent"),
        ip_address=request.client.host if request.client else None,
        expires_at=now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    )
    db.add(new_session)
    await db.commit()

    access_token = create_access_token({"sub": str(user.id), "role": user.role, "rid": str(restaurant.id)})
    set_auth_cookies(response, access_token, new_refresh_raw, csrf_token)

    return TokenResponse(
        message="Token refreshed successfully",
        csrf_token=csrf_token,
        user=AuthUserResponse(
            id=user.id,
            restaurant_id=restaurant.id,
            email=user.email,
            full_name=user.full_name,
            role=UserRole(user.role),
            restaurant_name=restaurant.name,
            currency=restaurant.currency
        )
    )


@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    refresh_cookie = request.cookies.get(settings.REFRESH_COOKIE_NAME)
    if refresh_cookie:
        token_hash = hash_session_token(refresh_cookie)
        await db.execute(
            update(UserSession)
            .where(UserSession.token_hash == token_hash)
            .values(revoked_at=datetime.now(timezone.utc))
        )
        await db.commit()

    clear_auth_cookies(response)
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=AuthUserResponse)
async def get_me(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    res_stmt = select(Restaurant).where(Restaurant.id == current_user.restaurant_id)
    res_result = await db.execute(res_stmt)
    restaurant = res_result.scalar_one()

    return AuthUserResponse(
        id=current_user.id,
        restaurant_id=restaurant.id,
        email=current_user.email,
        full_name=current_user.full_name,
        role=UserRole(current_user.role),
        restaurant_name=restaurant.name,
        currency=restaurant.currency
    )
