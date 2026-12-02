import pytest
import uuid
from httpx import AsyncClient
from app.models.user import User
from app.models.restaurant import Restaurant
from tests.conftest import auth_cookies_for_user

@pytest.mark.asyncio
async def test_full_restaurant_flow(client: AsyncClient, seed_tenants):
    tenants = seed_tenants
    owner_a: User = tenants["owner_a"]
    waiter_a: User = tenants["waiter_a"]
    rest_a: Restaurant = tenants["rest_a"]

    # 1. Login/Auth cookies for Owner
    owner_cookies = auth_cookies_for_user(owner_a, rest_a)
    owner_cookies["tf_csrf_token"] = "test-csrf"
    owner_headers = {"X-CSRF-Token": "test-csrf"}

    # 2. Owner creates Table 1
    resp = await client.post(
        "/api/v1/tables",
        cookies=owner_cookies,
        headers=owner_headers,
        json={
            "table_number": "T1",
            "chair_count": 4,
            "shape": "square",
            "pos_x": 0,
            "pos_y": 0,
            "width": 2,
            "height": 2
        }
    )
    assert resp.status_code == 201
    table_data = resp.json()
    table_id = table_data["id"]
    assert table_data["table_number"] == "T1"
    assert table_data["status"] == "free"

    # 3. Owner creates Menu Category & Item
    cat_resp = await client.post(
        "/api/v1/menu/categories",
        cookies=owner_cookies,
        headers=owner_headers,
        json={"name": "Starters", "display_order": 1}
    )
    assert cat_resp.status_code == 201
    category_id = cat_resp.json()["id"]

    item_resp = await client.post(
        "/api/v1/menu/items",
        cookies=owner_cookies,
        headers=owner_headers,
        json={
            "category_id": category_id,
            "name": "Paneer Tikka",
            "price_paise": 25000,
            "is_veg": True,
            "is_available": True
        }
    )
    assert item_resp.status_code == 201
    item_id = item_resp.json()["id"]

    # 4. Waiter logs in and opens order for Table 1
    waiter_cookies = auth_cookies_for_user(waiter_a, rest_a)
    waiter_cookies["tf_csrf_token"] = "test-csrf"
    waiter_headers = {"X-CSRF-Token": "test-csrf"}

    order_resp = await client.post(
        "/api/v1/orders",
        cookies=waiter_cookies,
        headers=waiter_headers,
        json={
            "table_id": table_id,
            "items": [
                {
                    "menu_item_id": item_id,
                    "item_name": "Paneer Tikka",
                    "unit_price_paise": 25000,
                    "quantity": 2,
                    "notes": "Spicy"
                }
            ]
        }
    )
    assert order_resp.status_code == 201
    order_data = order_resp.json()
    order_id = order_data["id"]
    assert len(order_data["items"]) == 1
    assert order_data["items"][0]["quantity"] == 2

    # Verify table is now occupied
    table_check = await client.get("/api/v1/tables", cookies=waiter_cookies)
    assert table_check.status_code == 200
    tables = table_check.json()
    t1 = next(t for t in tables if t["id"] == table_id)
    assert t1["status"] == "occupied"

    # 5. Preview Bill (2 * 25000 = 50000 paise subtotal)
    preview_resp = await client.get(
        f"/api/v1/tables/{table_id}/bill/preview",
        cookies=waiter_cookies
    )
    assert preview_resp.status_code == 200
    preview = preview_resp.json()
    assert preview["subtotal_paise"] == 50000

    # 6. Owner settles Bill with 10% discount (1000 bps)
    settle_resp = await client.post(
        f"/api/v1/tables/{table_id}/bill/settle",
        cookies=owner_cookies,
        headers=owner_headers,
        json={
            "order_id": order_id,
            "discount_bps": 1000,
            "payment_method": "upi"
        }
    )
    assert settle_resp.status_code == 200
    bill = settle_resp.json()
    assert bill["subtotal_paise"] == 50000
    assert bill["discount_bps"] == 1000
    assert bill["payment_method"] == "upi"

    # Verify table returns to free
    table_check_after = await client.get("/api/v1/tables", cookies=owner_cookies)
    t1_after = next(t for t in table_check_after.json() if t["id"] == table_id)
    assert t1_after["status"] == "free"


@pytest.mark.asyncio
async def test_sync_idempotency(client: AsyncClient, seed_tenants):
    tenants = seed_tenants
    waiter_a: User = tenants["waiter_a"]
    rest_a: Restaurant = tenants["rest_a"]

    waiter_cookies = auth_cookies_for_user(waiter_a, rest_a)
    waiter_cookies["tf_csrf_token"] = "test-csrf"
    waiter_headers = {"X-CSRF-Token": "test-csrf"}

    event_id = str(uuid.uuid4())
    payload = {
        "events": [
            {
                "id": event_id,
                "type": "table_status_changed",
                "created_at": "2026-11-16T12:00:00Z",
                "payload": {"table_id": str(uuid.uuid4()), "status": "occupied"}
            }
        ]
    }

    # First attempt: table doesn't exist -> rejected
    r1 = await client.post("/api/v1/sync", cookies=waiter_cookies, headers=waiter_headers, json=payload)
    assert r1.status_code == 200
    res1 = r1.json()["results"][0]
    assert res1["status"] == "rejected"

    # Second attempt with same event UUID -> ignored_duplicate (idempotency preserved)
    r2 = await client.post("/api/v1/sync", cookies=waiter_cookies, headers=waiter_headers, json=payload)
    assert r2.status_code == 200
    res2 = r2.json()["results"][0]
    assert res2["status"] == "ignored_duplicate"
