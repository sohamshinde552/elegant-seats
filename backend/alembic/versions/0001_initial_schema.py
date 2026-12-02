"""Initial TableFlow schema

Revision ID: 0001_initial_schema
Revises: 
Create Date: 2026-11-15 19:30:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '0001_initial_schema'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Restaurants
    op.create_table(
        'restaurants',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('name', sa.String(length=120), nullable=False),
        sa.Column('currency', sa.String(length=10), nullable=False, server_default='INR'),
        sa.Column('gst_rate_bps', sa.Integer(), nullable=False, server_default='1800'),
        sa.Column('service_charge_bps', sa.Integer(), nullable=False, server_default='500'),
        sa.Column('floor_grid_width', sa.SmallInt(), nullable=False, server_default='24'),
        sa.Column('floor_grid_height', sa.SmallInt(), nullable=False, server_default='24'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.CheckConstraint('gst_rate_bps >= 0 AND gst_rate_bps <= 10000', name='chk_gst_rate_bps'),
        sa.CheckConstraint('service_charge_bps >= 0 AND service_charge_bps <= 3000', name='chk_service_charge_bps'),
        sa.CheckConstraint('floor_grid_width >= 8 AND floor_grid_width <= 100', name='chk_floor_grid_width'),
        sa.CheckConstraint('floor_grid_height >= 8 AND floor_grid_height <= 100', name='chk_floor_grid_height'),
    )

    # 2. Users
    op.create_table(
        'users',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('restaurant_id', sa.Uuid(), nullable=False),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('full_name', sa.String(length=120), nullable=False),
        sa.Column('hashed_password', sa.String(length=255), nullable=False),
        sa.Column('role', sa.String(length=20), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('email', name='uq_users_email')
    )
    op.create_index('idx_users_restaurant_role', 'users', ['restaurant_id', 'role'])

    # 3. User Sessions
    op.create_table(
        'user_sessions',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('token_hash', sa.String(length=255), nullable=False),
        sa.Column('user_agent', sa.String(length=255), nullable=True),
        sa.Column('ip_address', sa.String(length=45), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('revoked_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_user_sessions_lookup', 'user_sessions', ['user_id', 'token_hash'])

    # 4. Tables
    op.create_table(
        'tables',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('restaurant_id', sa.Uuid(), nullable=False),
        sa.Column('table_number', sa.String(length=20), nullable=False),
        sa.Column('chair_count', sa.SmallInt(), nullable=False),
        sa.Column('shape', sa.String(length=20), nullable=False, server_default='square'),
        sa.Column('pos_x', sa.SmallInt(), nullable=False, server_default='0'),
        sa.Column('pos_y', sa.SmallInt(), nullable=False, server_default='0'),
        sa.Column('width', sa.SmallInt(), nullable=False, server_default='3'),
        sa.Column('height', sa.SmallInt(), nullable=False, server_default='3'),
        sa.Column('status', sa.String(length=20), nullable=False, server_default='free'),
        sa.Column('status_updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.CheckConstraint('chair_count >= 1 AND chair_count <= 40', name='chk_chair_count'),
        sa.CheckConstraint('pos_x >= 0', name='chk_pos_x'),
        sa.CheckConstraint('pos_y >= 0', name='chk_pos_y'),
        sa.CheckConstraint('width > 0', name='chk_table_width'),
        sa.CheckConstraint('height > 0', name='chk_table_height')
    )
    op.create_index('idx_tables_restaurant_status', 'tables', ['restaurant_id', 'status'])

    # 5. Menu Categories
    op.create_table(
        'menu_categories',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('restaurant_id', sa.Uuid(), nullable=False),
        sa.Column('name', sa.String(length=80), nullable=False),
        sa.Column('display_order', sa.SmallInt(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    # 6. Menu Items
    op.create_table(
        'menu_items',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('restaurant_id', sa.Uuid(), nullable=False),
        sa.Column('category_id', sa.Uuid(), nullable=False),
        sa.Column('name', sa.String(length=120), nullable=False),
        sa.Column('price_paise', sa.Integer(), nullable=False),
        sa.Column('is_veg', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('is_available', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['category_id'], ['menu_categories.id'], ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.CheckConstraint('price_paise >= 0', name='chk_menu_item_price_paise')
    )
    op.create_index('idx_menu_items_restaurant_available', 'menu_items', ['restaurant_id', 'is_available'])

    # 7. Orders
    op.create_table(
        'orders',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('restaurant_id', sa.Uuid(), nullable=False),
        sa.Column('table_id', sa.Uuid(), nullable=False),
        sa.Column('created_by_user_id', sa.Uuid(), nullable=False),
        sa.Column('status', sa.String(length=20), nullable=False, server_default='open'),
        sa.Column('opened_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('closed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['created_by_user_id'], ['users.id'], ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['table_id'], ['tables.id'], ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_orders_restaurant_table_status', 'orders', ['restaurant_id', 'table_id', 'status'])

    # 8. Order Items
    op.create_table(
        'order_items',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('restaurant_id', sa.Uuid(), nullable=False),
        sa.Column('order_id', sa.Uuid(), nullable=False),
        sa.Column('menu_item_id', sa.Uuid(), nullable=True),
        sa.Column('item_name', sa.String(length=120), nullable=False),
        sa.Column('unit_price_paise', sa.Integer(), nullable=False),
        sa.Column('quantity', sa.SmallInt(), nullable=False),
        sa.Column('notes', sa.String(length=500), nullable=True),
        sa.Column('is_voided', sa.Boolean(), nullable=False, server_default=sa.text('false')),
        sa.Column('void_reason', sa.String(length=255), nullable=True),
        sa.Column('voided_by_user_id', sa.Uuid(), nullable=True),
        sa.Column('voided_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('added_by_user_id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['added_by_user_id'], ['users.id'], ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['menu_item_id'], ['menu_items.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['order_id'], ['orders.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['voided_by_user_id'], ['users.id'], ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id'),
        sa.CheckConstraint('unit_price_paise >= 0', name='chk_order_item_unit_price'),
        sa.CheckConstraint('quantity > 0', name='chk_order_item_quantity')
    )
    op.create_index('idx_order_items_restaurant_stats', 'order_items', ['restaurant_id', 'created_at'])

    # 9. Bills
    op.create_table(
        'bills',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('restaurant_id', sa.Uuid(), nullable=False),
        sa.Column('order_id', sa.Uuid(), nullable=False),
        sa.Column('table_id', sa.Uuid(), nullable=False),
        sa.Column('billed_by_user_id', sa.Uuid(), nullable=False),
        sa.Column('subtotal_paise', sa.BigInteger(), nullable=False),
        sa.Column('discount_bps', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('discount_paise', sa.BigInteger(), nullable=False, server_default='0'),
        sa.Column('gst_rate_bps', sa.Integer(), nullable=False),
        sa.Column('gst_paise', sa.BigInteger(), nullable=False),
        sa.Column('service_charge_bps', sa.Integer(), nullable=False),
        sa.Column('service_charge_paise', sa.BigInteger(), nullable=False),
        sa.Column('grand_total_paise', sa.BigInteger(), nullable=False),
        sa.Column('payment_method', sa.String(length=20), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['billed_by_user_id'], ['users.id'], ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['order_id'], ['orders.id'], ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['table_id'], ['tables.id'], ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('order_id', name='uq_bills_order_id'),
        sa.CheckConstraint('subtotal_paise >= 0', name='chk_bill_subtotal_paise'),
        sa.CheckConstraint('discount_bps >= 0 AND discount_bps <= 10000', name='chk_bill_discount_bps'),
        sa.CheckConstraint('discount_paise >= 0', name='chk_bill_discount_paise'),
        sa.CheckConstraint('gst_rate_bps >= 0', name='chk_bill_gst_rate_bps'),
        sa.CheckConstraint('gst_paise >= 0', name='chk_bill_gst_paise'),
        sa.CheckConstraint('service_charge_bps >= 0', name='chk_bill_service_charge_bps'),
        sa.CheckConstraint('service_charge_paise >= 0', name='chk_bill_service_charge_paise'),
        sa.CheckConstraint('grand_total_paise >= 0', name='chk_bill_grand_total_paise')
    )
    op.create_index('idx_bills_restaurant_created_at', 'bills', ['restaurant_id', 'created_at'])

    # 10. Processed Sync Events
    op.create_table(
        'processed_sync_events',
        sa.Column('event_id', sa.Uuid(), nullable=False),
        sa.Column('restaurant_id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('event_type', sa.String(length=50), nullable=False),
        sa.Column('status', sa.String(length=30), nullable=False),
        sa.Column('rejection_reason', sa.String(length=255), nullable=True),
        sa.Column('processed_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('event_id')
    )
    op.create_index('idx_processed_sync_events_tenant', 'processed_sync_events', ['restaurant_id', 'processed_at'])

    # 11. Audit Log
    op.create_table(
        'audit_log',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('restaurant_id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=True),
        sa.Column('action', sa.String(length=50), nullable=False),
        sa.Column('entity_name', sa.String(length=50), nullable=False),
        sa.Column('entity_id', sa.Uuid(), nullable=True),
        sa.Column('details', sa.JSON(), nullable=False),
        sa.Column('ip_address', sa.String(length=45), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_audit_log_restaurant_action', 'audit_log', ['restaurant_id', 'action', 'created_at'])


def downgrade() -> None:
    op.drop_table('audit_log')
    op.drop_table('processed_sync_events')
    op.drop_table('bills')
    op.drop_table('order_items')
    op.drop_table('orders')
    op.drop_table('menu_items')
    op.drop_table('menu_categories')
    op.drop_table('tables')
    op.drop_table('user_sessions')
    op.drop_table('users')
    op.drop_table('restaurants')
