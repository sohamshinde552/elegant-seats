import pytest
import pytest_asyncio
import uuid
from typing import AsyncGenerator
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from app.database import Base, get_db
from app.main import app
from app.models.restaurant import Restaurant
from app.models.user import User, UserRole
from app.core.security import hash_password, create_access_token

# Use an in-memory SQLite database for lightning-fast test isolation
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

test_engine = create_async_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False}
)

TestAsyncSessionLocal = async_sessionmaker(
    bind=test_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False
)


@pytest_asyncio.fixture(scope="function")
async def db_session() -> AsyncGenerator[AsyncSession, None]:
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with TestAsyncSessionLocal() as session:
        yield session

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture(scope="function")
async def client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac

    app.dependency_overrides.clear()


@pytest_asyncio.fixture(scope="function")
async def seed_tenants(db_session: AsyncSession):
    """
    Creates two distinct restaurants (Restaurant A and Restaurant B)
    with their respective Owner, Manager, and Waiter accounts.
    """
    # Tenant A
    rest_a = Restaurant(
        name="Restaurant Alpha",
        currency="INR",
        gst_rate_bps=1800,
        service_charge_bps=500
    )
    # Tenant B
    rest_b = Restaurant(
        name="Restaurant Beta",
        currency="INR",
        gst_rate_bps=1200,
        service_charge_bps=1000
    )
    db_session.add_all([rest_a, rest_b])
    await db_session.flush()

    # Users for Tenant A
    owner_a = User(
        restaurant_id=rest_a.id,
        email="owner_a@alpha.com",
        full_name="Owner Alpha",
        hashed_password=hash_password("Password123!"),
        role=UserRole.OWNER.value,
        is_active=True
    )
    manager_a = User(
        restaurant_id=rest_a.id,
        email="manager_a@alpha.com",
        full_name="Manager Alpha",
        hashed_password=hash_password("Password123!"),
        role=UserRole.MANAGER.value,
        is_active=True
    )
    waiter_a = User(
        restaurant_id=rest_a.id,
        email="waiter_a@alpha.com",
        full_name="Waiter Alpha",
        hashed_password=hash_password("Password123!"),
        role=UserRole.WAITER.value,
        is_active=True
    )

    # Users for Tenant B
    owner_b = User(
        restaurant_id=rest_b.id,
        email="owner_b@beta.com",
        full_name="Owner Beta",
        hashed_password=hash_password("Password123!"),
        role=UserRole.OWNER.value,
        is_active=True
    )

    db_session.add_all([owner_a, manager_a, waiter_a, owner_b])
    await db_session.commit()

    return {
        "rest_a": rest_a,
        "rest_b": rest_b,
        "owner_a": owner_a,
        "manager_a": manager_a,
        "waiter_a": waiter_a,
        "owner_b": owner_b,
    }


def auth_cookies_for_user(user: User, restaurant: Restaurant) -> dict:
    access_token = create_access_token({
        "sub": str(user.id),
        "role": user.role,
        "rid": str(restaurant.id)
    })
    return {"tf_access_token": access_token}
