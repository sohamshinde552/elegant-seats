import pytest
from httpx import AsyncClient
from tests.conftest import auth_cookies_for_user


@pytest.mark.asyncio
async def test_tenant_user_listing_isolation(client: AsyncClient, seed_tenants):
    owner_a = seed_tenants["owner_a"]
    rest_a = seed_tenants["rest_a"]
    cookies_a = auth_cookies_for_user(owner_a, rest_a)

    response = await client.get("/api/v1/users", cookies=cookies_a)
    assert response.status_code == 200
    users_a = response.json()
    
    # All returned users must belong to Tenant A
    emails = [u["email"] for u in users_a]
    assert "owner_a@alpha.com" in emails
    assert "manager_a@alpha.com" in emails
    assert "waiter_a@alpha.com" in emails
    # Tenant B's owner must NEVER be leaked
    assert "owner_b@beta.com" not in emails


@pytest.mark.asyncio
async def test_tenant_cross_tenant_user_modification_blocked(client: AsyncClient, seed_tenants):
    owner_a = seed_tenants["owner_a"]
    rest_a = seed_tenants["rest_a"]
    owner_b = seed_tenants["owner_b"]  # Belongs to Tenant B
    cookies_a = auth_cookies_for_user(owner_a, rest_a)

    # Owner A attempts to modify Owner B by specifying Owner B's UUID
    payload = {"full_name": "Hacked User"}
    response = await client.patch(f"/api/v1/users/{owner_b.id}", json=payload, cookies=cookies_a)
    assert response.status_code == 404
    assert response.json()["detail"] == "User not found"


@pytest.mark.asyncio
async def test_rbac_waiter_cannot_manage_users(client: AsyncClient, seed_tenants):
    waiter_a = seed_tenants["waiter_a"]
    rest_a = seed_tenants["rest_a"]
    cookies_waiter = auth_cookies_for_user(waiter_a, rest_a)

    # Waiter attempts to list users
    response = await client.get("/api/v1/users", cookies=cookies_waiter)
    assert response.status_code == 403
    assert "lacks permission" in response.json()["detail"]


@pytest.mark.asyncio
async def test_rbac_waiter_cannot_update_restaurant_settings(client: AsyncClient, seed_tenants):
    waiter_a = seed_tenants["waiter_a"]
    rest_a = seed_tenants["rest_a"]
    cookies_waiter = auth_cookies_for_user(waiter_a, rest_a)

    payload = {"name": "Waiter Renamed Hotel"}
    response = await client.patch("/api/v1/restaurant/settings", json=payload, cookies=cookies_waiter)
    assert response.status_code == 403
