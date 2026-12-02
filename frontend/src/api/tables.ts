import { apiRequest } from './client';
import { RestaurantTable, TableStatus, TableShape } from '../types/models';

export async function getTables(): Promise<RestaurantTable[]> {
  return apiRequest<RestaurantTable[]>('/api/v1/tables');
}

export async function createTable(data: {
  table_number: string;
  chair_count: number;
  shape: TableShape;
  pos_x: number;
  pos_y: number;
  width: number;
  height: number;
}): Promise<RestaurantTable> {
  return apiRequest<RestaurantTable>('/api/v1/tables', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTable(
  id: string,
  data: Partial<{
    table_number: string;
    chair_count: number;
    shape: TableShape;
    pos_x: number;
    pos_y: number;
    width: number;
    height: number;
  }>
): Promise<RestaurantTable> {
  return apiRequest<RestaurantTable>(`/api/v1/tables/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteTable(id: string): Promise<void> {
  await apiRequest(`/api/v1/tables/${id}`, { method: 'DELETE' });
}

export async function updateTableStatus(id: string, status: TableStatus): Promise<RestaurantTable> {
  return apiRequest<RestaurantTable>(`/api/v1/tables/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
