import { apiRequest } from './client';
import { Order, OrderItem } from '../types/models';

export async function listOrders(params?: { table_id?: string; order_status?: string }): Promise<Order[]> {
  return apiRequest<Order[]>('/api/v1/orders', { params });
}

export async function getActiveOrder(tableId: string): Promise<Order | null> {
  return apiRequest<Order | null>(`/api/v1/tables/${tableId}/orders/active`);
}

export async function createOrder(data: {
  id?: string;
  table_id: string;
  items?: Array<{
    id?: string;
    menu_item_id?: string;
    item_name: string;
    unit_price_paise: number;
    quantity: number;
    notes?: string;
  }>;
}): Promise<Order> {
  return apiRequest<Order>('/api/v1/orders', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function addOrderItem(
  orderId: string,
  item: {
    id?: string;
    menu_item_id?: string;
    item_name: string;
    unit_price_paise: number;
    quantity: number;
    notes?: string;
  }
): Promise<OrderItem> {
  return apiRequest<OrderItem>(`/api/v1/orders/${orderId}/items`, {
    method: 'POST',
    body: JSON.stringify(item),
  });
}

export async function updateItemQuantity(
  orderId: string,
  itemId: string,
  quantity: number
): Promise<OrderItem> {
  return apiRequest<OrderItem>(`/api/v1/orders/${orderId}/items/${itemId}/quantity`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  });
}

export async function voidOrderItem(
  orderId: string,
  itemId: string,
  void_reason: string
): Promise<OrderItem> {
  return apiRequest<OrderItem>(`/api/v1/orders/${orderId}/items/${itemId}/void`, {
    method: 'PATCH',
    body: JSON.stringify({ void_reason }),
  });
}
