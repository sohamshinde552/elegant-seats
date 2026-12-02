export type UserRole = 'owner' | 'manager' | 'waiter';
export type TableShape = 'square' | 'rectangle' | 'round';
export type TableStatus = 'free' | 'occupied' | 'bill_requested';
export type OrderStatus = 'open' | 'billed' | 'cancelled';
export type PaymentMethod = 'cash' | 'upi' | 'card';
export type SyncEventType = 'table_status_changed' | 'order_opened' | 'item_added' | 'item_voided';

export interface User {
  id: string;
  restaurant_id: string;
  email: string;
  full_name: string;
  role: UserRole;
  restaurant_name?: string;
  currency?: string;
  is_active: boolean;
  created_at: string;
}

export interface RestaurantSettings {
  id: string;
  name: string;
  currency: string;
  gst_rate_bps: number;       // 1800 = 18.00%
  service_charge_bps: number; // 500 = 5.00%
  floor_grid_width: number;
  floor_grid_height: number;
}

export interface RestaurantTable {
  id: string;
  restaurant_id: string;
  table_number: string;
  chair_count: number;
  shape: TableShape;
  pos_x: number;
  pos_y: number;
  width: number;
  height: number;
  status: TableStatus;
  status_updated_at: string;
}

export interface MenuCategory {
  id: string;
  restaurant_id: string;
  name: string;
  display_order: number;
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  price_paise: number; // Integer paise
  is_veg: boolean;
  is_available: boolean;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id?: string;
  item_name: string;
  unit_price_paise: number;
  quantity: number;
  notes?: string;
  is_voided: boolean;
  void_reason?: string;
  voided_at?: string;
  created_at: string;
}

export interface Order {
  id: string;
  restaurant_id: string;
  table_id: string;
  created_by_user_id: string;
  status: OrderStatus;
  opened_at: string;
  closed_at?: string;
  items: OrderItem[];
}

export interface BillPreview {
  order_id: string;
  table_id: string;
  table_number: string;
  items: OrderItem[];
  subtotal_paise: number;
  discount_bps: number;
  discount_paise: number;
  taxable_amount_paise: number;
  gst_rate_bps: number;
  gst_paise: number;
  service_charge_bps: number;
  service_charge_paise: number;
  grand_total_paise: number;
  currency: string;
}

export interface OutboxEvent {
  id: string;             // Client generated UUID
  type: SyncEventType;
  payload: any;
  created_at: string;
  status: 'pending' | 'syncing' | 'failed';
  retry_count: number;
}

export interface AttentionItem {
  id: string;
  event_id: string;
  event_type: SyncEventType;
  reason: string;
  payload: any;
  created_at: string;
  resolved: boolean;
}
