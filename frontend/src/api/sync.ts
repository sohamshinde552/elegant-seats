import { apiRequest } from './client';
import { SyncEventType } from '../types/models';

export interface SyncEventPayload {
  id: string;
  type: SyncEventType;
  created_at: string;
  payload: Record<string, any>;
}

export interface SyncResult {
  event_id: string;
  status: 'applied' | 'ignored_duplicate' | 'rejected';
  rejection_reason?: string;
}

export interface SyncBatchResponse {
  processed_count: number;
  results: SyncResult[];
}

export async function sendSyncBatch(events: SyncEventPayload[]): Promise<SyncBatchResponse> {
  return apiRequest<SyncBatchResponse>('/api/v1/sync', {
    method: 'POST',
    body: JSON.stringify({ events }),
  });
}
