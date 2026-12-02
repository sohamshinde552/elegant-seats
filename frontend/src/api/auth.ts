import { apiRequest, setStoredCsrfToken, clearStoredCsrfToken } from './client';
import { User } from '../types/models';

export interface RegisterRestaurantData {
  restaurant_name: string;
  currency: string;
  owner_name: string;
  owner_email: string;
  owner_password: string;
  gst_rate_bps?: number;
  service_charge_bps?: number;
}

export async function login(data: { email: string; password: string }): Promise<{ message: string; user: User; csrf_token?: string }> {
  const res = await apiRequest<{ message: string; user: User; csrf_token?: string }>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  if (res.csrf_token) {
    setStoredCsrfToken(res.csrf_token);
  }
  return res;
}

export async function registerRestaurant(data: RegisterRestaurantData): Promise<{ message: string; user: User; csrf_token?: string }> {
  const res = await apiRequest<{ message: string; user: User; csrf_token?: string }>('/api/v1/auth/register-restaurant', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  if (res.csrf_token) {
    setStoredCsrfToken(res.csrf_token);
  }
  return res;
}

export async function logout(): Promise<void> {
  clearStoredCsrfToken();
  await apiRequest('/api/v1/auth/logout', { method: 'POST' });
}

export async function getMe(): Promise<User> {
  return apiRequest<User>('/api/v1/auth/me');
}
