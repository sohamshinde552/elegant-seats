import { useState, useEffect, useCallback } from 'react';
import { db } from '../db/dexie';
import { OutboxEvent, SyncEventType } from '../types/models';
import { sendSyncBatch } from '../api/sync';
import { useNetworkStatus } from './useNetworkStatus';

export function useSyncQueue() {
  const { isOnline } = useNetworkStatus();
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const refreshCount = useCallback(async () => {
    try {
      const count = await db.outbox.where('status').equals('pending').count();
      setPendingCount(count);
    } catch {
      // Ignore
    }
  }, []);

  const queueEvent = useCallback(async (type: SyncEventType, payload: any) => {
    const event: OutboxEvent = {
      id: crypto.randomUUID(),
      type,
      payload,
      created_at: new Date().toISOString(),
      status: 'pending',
      retry_count: 0,
    };
    await db.outbox.add(event);
    await refreshCount();
    return event.id;
  }, [refreshCount]);

  const syncNow = useCallback(async () => {
    if (!navigator.onLine || isSyncing) return;
    setIsSyncing(true);

    try {
      const pendingEvents = await db.outbox
        .where('status')
        .equals('pending')
        .sortBy('created_at');

      if (pendingEvents.length === 0) {
        setIsSyncing(false);
        return;
      }

      const payloadEvents = pendingEvents.map((e) => ({
        id: e.id,
        type: e.type,
        created_at: e.created_at,
        payload: e.payload,
      }));

      const res = await sendSyncBatch(payloadEvents);

      for (const item of res.results) {
        if (item.status === 'applied' || item.status === 'ignored_duplicate') {
          await db.outbox.delete(item.event_id);
        } else if (item.status === 'rejected') {
          // Move rejected event to attention list
          const failedEv = pendingEvents.find((e) => e.id === item.event_id);
          if (failedEv) {
            await db.attentionList.add({
              id: crypto.randomUUID(),
              event_id: item.event_id,
              event_type: failedEv.type,
              reason: item.rejection_reason || 'Unknown sync error',
              payload: failedEv.payload,
              created_at: new Date().toISOString(),
              resolved: false,
            });
            await db.outbox.delete(item.event_id);
          }
        }
      }
    } catch {
      // Retry will happen next cycle
    } finally {
      setIsSyncing(false);
      await refreshCount();
    }
  }, [isSyncing, refreshCount]);

  // Auto-sync when coming back online or periodically
  useEffect(() => {
    refreshCount();
    if (isOnline) {
      syncNow();
    }
    const interval = setInterval(() => {
      refreshCount();
      if (navigator.onLine) {
        syncNow();
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [isOnline, refreshCount, syncNow]);

  return {
    pendingCount,
    isSyncing,
    queueEvent,
    syncNow,
  };
}
