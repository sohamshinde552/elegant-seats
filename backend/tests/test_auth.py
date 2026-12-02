import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from app.config import settings
from tests.conftest import auth_cookies_for_user


@pytest.mark.asyncio
async def test_register_restaurant_success(client: AsyncClient):
    payload = {
        "restaurant_name": "Royal Feast",
        "currency": "INR",
        "owner_name": "Rajesh Kumar",
        "owner_email": "rajesh@royalfeast.com",
        "owner_password": "SecurePassword10!",
        "gst_rate_bps": 1800,
        "service_charge_bps": 500
    }
    response = await client.post("/api/v1/auth/register-restaurant", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["message"] == "Restaurant registered successfully"
    assert data["user"]["email"] == "rajesh@royalfeast.com"
    assert data["user"]["role"] == "owner"
    assert "csrf_token" in data
    # Check that httpOnly cookies were set
    cookies = response.cookies
    assert settings.ACCESS_COOKIE_NAME in cookies
    assert settings.REFRESH_COOKIE_NAME in cookies


@pytest.mark.asyncio
async def test_register_restaurant_short_password_rejected(client: AsyncClient):
    payload = {
        "restaurant_name": "Short Pwd Bistro",
        "owner_name": "Sam",
        "owner_email": "sam@short.com",
        "owner_password": "short",  # < 10 chars
    }
    response = await client.post("/api/v1/auth/register-restaurant", json=payload)
    assert response.status_code == 422  # Pydantic validation error


@pytest.mark.asyncio
async def test_login_success(client: AsyncClient, seed_tenants):
    payload = {
        "email": "owner_a@alpha.com",
        "password": "Password123!"
    }
    response = await client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["email"] == "owner_a@alpha.com"
    assert data["user"]["role"] == "owner"
    assert settings.ACCESS_COOKIE_NAME in response.cookies


@pytest.mark.asyncio
async def test_login_invalid_password(client: AsyncClient, seed_tenants):
    payload = {
        "email": "owner_a@alpha.com",
        "password": "WrongPassword999!"
    }
    response = await client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 401
    assert "Invalid email or password" in response.json()["detail"]


@pytest.mark.asyncio
async def test_me_endpoint_authenticated(client: AsyncClient, seed_tenants):
    owner = seed_tenants["owner_a"]
    rest = seed_tenants["rest_a"]
    cookies = auth_cookies_for_user(owner, rest)

    response = await client.get("/api/v1/auth/me", cookies=cookies)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "owner_a@alpha.com"
    assert data["role"] == "owner"
    assert data["restaurant_name"] == "Restaurant Alpha"


@pytest.mark.asyncio
async def test_me_endpoint_unauthenticated(client: AsyncClient):
    response = await client.get("/api/v1/auth/me")
    assert response.status_code == 401
