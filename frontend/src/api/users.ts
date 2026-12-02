import { apiRequest } from './client';

export interface StaffMember {
  id: string;
  restaurant_id: string;
  email: string;
  full_name: string;
  role: 'owner' | 'manager' | 'waiter';
  is_active: boolean;
  created_at: string;
}

export interface InviteStaffResponse extends StaffMember {
  generated_password: string;
}

export async function listUsers(): Promise<StaffMember[]> {
  return apiRequest<StaffMember[]>('/api/v1/users');
}

export async function inviteStaff(data: {
  email: string;
  full_name: string;
  role: 'manager' | 'waiter';
}): Promise<InviteStaffResponse> {
  return apiRequest<InviteStaffResponse>('/api/v1/users/invite', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateUser(
  id: string,
  data: { is_active?: boolean; full_name?: string }
): Promise<StaffMember> {
  return apiRequest<StaffMember>(`/api/v1/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}
