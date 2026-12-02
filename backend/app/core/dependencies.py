import uuid
from typing import List, Optional
from fastapi import Depends, HTTPException, status, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.config import settings
from app.models.user import User, UserRole
from app.core.security import decode_access_token


async def get_current_user(
    request: Request,
    db: AsyncSession = Depends(get_db)
) -> User:
    """
    Extracts the user from httpOnly cookie 'tf_access_token'.
    Falls back to 'Authorization: Bearer <token>' for flexibility in tests/dev.
    """
    token: Optional[str] = request.cookies.get(settings.ACCESS_COOKIE_NAME)
    
    if not token:
        # Check Authorization header as fallback
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Missing access token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id_str = payload.get("sub")
    if not user_id_str:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload.",
        )

    try:
        user_uuid = uuid.UUID(user_id_str)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed user identifier.",
        )

    stmt = select(User).where(User.id == user_uuid, User.is_active == True)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or account deactivated.",
        )

    return user


def require_roles(allowed_roles: List[UserRole]):
    """
    Role-Based Access Control dependency factory.
    Enforces role check server-side. Waiters cannot access manager/owner endpoints.
    """
    allowed_values = [r.value if isinstance(r, UserRole) else r for r in allowed_roles]

    async def role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_values:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access forbidden: role '{current_user.role}' lacks permission for this action."
            )
        return current_user

    return role_checker


async def verify_csrf_token(request: Request):
    """
    Double-submit CSRF verification for state-changing requests.
    Validates that request header matches the cookie token.
    """
    if request.method in ("POST", "PATCH", "PUT", "DELETE"):
        # Allow auth endpoints (login, register) without CSRF token on initial connect
        if request.url.path in ("/api/v1/auth/login", "/api/v1/auth/register-restaurant"):
            return
            
        cookie_csrf = request.cookies.get(settings.CSRF_COOKIE_NAME)
        header_csrf = request.headers.get(settings.CSRF_HEADER_NAME)
        
        # If cookie is present, header must match
        if cookie_csrf and (not header_csrf or header_csrf != cookie_csrf):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="CSRF token validation failed."
            )
