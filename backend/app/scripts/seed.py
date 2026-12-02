import asyncio
import sys
from sqlalchemy import select
from app.database import AsyncSessionLocal, engine, Base
from app.models.restaurant import Restaurant
from app.models.user import User, UserRole
from app.models.table import RestaurantTable, TableShape, TableStatus
from app.models.menu import MenuCategory, MenuItem
from app.core.security import hash_password


async def seed_data():
    print("🌱 Seeding TableFlow demo restaurant...")
    
    # Ensure tables exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        # Check if demo restaurant already exists
        existing_owner = await session.execute(
            select(User).where(User.email == "owner@tableflow.com")
        )
        if existing_owner.scalar_one_or_none():
            print("⚠️ Demo data already exists. Skipping seed.")
            return

        # 1. Create Restaurant
        restaurant = Restaurant(
            name="Spice Garden",
            currency="INR",
            gst_rate_bps=1800,  # 18.00%
            service_charge_bps=500,  # 5.00%
            floor_grid_width=24,
            floor_grid_height=24
        )
        session.add(restaurant)
        await session.flush()

        # 2. Create Users
        owner = User(
            restaurant_id=restaurant.id,
            email="owner@tableflow.com",
            full_name="Vikram Mehta (Owner)",
            hashed_password=hash_password("OwnerPass123!"),
            role=UserRole.OWNER.value,
            is_active=True
        )
        manager = User(
            restaurant_id=restaurant.id,
            email="manager@tableflow.com",
            full_name="Pooja Sharma (Manager)",
            hashed_password=hash_password("ManagerPass123!"),
            role=UserRole.MANAGER.value,
            is_active=True
        )
        waiter = User(
            restaurant_id=restaurant.id,
            email="waiter@tableflow.com",
            full_name="Rahul Verma (Waiter)",
            hashed_password=hash_password("WaiterPass123!"),
            role=UserRole.WAITER.value,
            is_active=True
        )
        session.add_all([owner, manager, waiter])
        await session.flush()

        # 3. Create Tables
        tables = [
            RestaurantTable(
                restaurant_id=restaurant.id,
                table_number="T1",
                chair_count=2,
                shape=TableShape.SQUARE.value,
                pos_x=2,
                pos_y=2,
                width=3,
                height=3,
                status=TableStatus.FREE.value
            ),
            RestaurantTable(
                restaurant_id=restaurant.id,
                table_number="T2",
                chair_count=4,
                shape=TableShape.SQUARE.value,
                pos_x=7,
                pos_y=2,
                width=3,
                height=3,
                status=TableStatus.FREE.value
            ),
            RestaurantTable(
                restaurant_id=restaurant.id,
                table_number="T3",
                chair_count=6,
                shape=TableShape.RECTANGLE.value,
                pos_x=13,
                pos_y=2,
                width=5,
                height=3,
                status=TableStatus.FREE.value
            ),
            RestaurantTable(
                restaurant_id=restaurant.id,
                table_number="T4",
                chair_count=4,
                shape=TableShape.ROUND.value,
                pos_x=2,
                pos_y=8,
                width=4,
                height=4,
                status=TableStatus.FREE.value
            ),
            RestaurantTable(
                restaurant_id=restaurant.id,
                table_number="T5",
                chair_count=4,
                shape=TableShape.ROUND.value,
                pos_x=8,
                pos_y=8,
                width=4,
                height=4,
                status=TableStatus.FREE.value
            ),
        ]
        session.add_all(tables)
        await session.flush()

        # 4. Create Menu Categories & Items
        cat_starters = MenuCategory(restaurant_id=restaurant.id, name="Starters", display_order=1)
        cat_mains = MenuCategory(restaurant_id=restaurant.id, name="Main Course", display_order=2)
        cat_drinks = MenuCategory(restaurant_id=restaurant.id, name="Beverages", display_order=3)
        session.add_all([cat_starters, cat_mains, cat_drinks])
        await session.flush()

        menu_items = [
            # Starters
            MenuItem(restaurant_id=restaurant.id, category_id=cat_starters.id, name="Paneer Tikka", price_paise=26000, is_veg=True),
            MenuItem(restaurant_id=restaurant.id, category_id=cat_starters.id, name="Crispy Corn", price_paise=19000, is_veg=True),
            MenuItem(restaurant_id=restaurant.id, category_id=cat_starters.id, name="Chicken 65", price_paise=32000, is_veg=False),
            # Mains
            MenuItem(restaurant_id=restaurant.id, category_id=cat_mains.id, name="Dal Makhani", price_paise=24000, is_veg=True),
            MenuItem(restaurant_id=restaurant.id, category_id=cat_mains.id, name="Paneer Butter Masala", price_paise=28000, is_veg=True),
            MenuItem(restaurant_id=restaurant.id, category_id=cat_mains.id, name="Butter Chicken", price_paise=38000, is_veg=False),
            MenuItem(restaurant_id=restaurant.id, category_id=cat_mains.id, name="Garlic Naan", price_paise=6000, is_veg=True),
            MenuItem(restaurant_id=restaurant.id, category_id=cat_mains.id, name="Jeera Rice", price_paise=15000, is_veg=True),
            # Beverages
            MenuItem(restaurant_id=restaurant.id, category_id=cat_drinks.id, name="Masala Chai", price_paise=4000, is_veg=True),
            MenuItem(restaurant_id=restaurant.id, category_id=cat_drinks.id, name="Fresh Lime Soda", price_paise=8000, is_veg=True),
            MenuItem(restaurant_id=restaurant.id, category_id=cat_drinks.id, name="Mango Lassi", price_paise=11000, is_veg=True),
        ]
        session.add_all(menu_items)
        await session.commit()
        print("✅ Demo restaurant 'Spice Garden' seeded successfully!")
        print("   Owner:   owner@tableflow.com   / OwnerPass123!")
        print("   Manager: manager@tableflow.com / ManagerPass123!")
        print("   Waiter:  waiter@tableflow.com  / WaiterPass123!")


if __name__ == "__main__":
    asyncio.run(seed_data())
