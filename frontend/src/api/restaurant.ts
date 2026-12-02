import { apiRequest } from './client';
import { RestaurantSettings } from '../types/models';

export async function getRestaurantSettings(): Promise<RestaurantSettings> {
  return apiRequest<RestaurantSettings>('/api/v1/restaurant/settings');
}

export async function updateRestaurantSettings(
  data: Partial<Omit<RestaurantSettings, 'id'>>
): Promise<RestaurantSettings> {
  return apiRequest<RestaurantSettings>('/api/v1/restaurant/settings', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}
