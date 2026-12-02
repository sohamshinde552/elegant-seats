import React from 'react';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { useSyncQueue } from '../../hooks/useSyncQueue';

export const ConnectivityBadge: React.FC = () => {
  const { isOnline } = useNetworkStatus();
  const { pendingCount, isSyncing, syncNow } = useSyncQueue();

  if (!isOnline) {
    return (
      <div
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-tableBill/15 border border-tableBill/40 text-red-200 text-[11px] font-semibold select-none"
        title="No internet connection"
      >
        <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse shrink-0" />
        <span>Offline</span>
        {pendingCount > 0 && (
          <span className="bg-red-900/80 text-white px-1.5 py-0.5 rounded text-[10px] font-bold">
            {pendingCount}
          </span>
        )}
      </div>
    );
  }

  if (pendingCount > 0) {
    return (
      <button
        onClick={() => syncNow()}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-gold-600/15 border border-gold-500/40 text-gold-300 text-[11px] font-semibold cursor-pointer hover:bg-gold-600/25 transition-colors"
        title="Tap to sync"
      >
        <span className={`w-2 h-2 rounded-full bg-gold-400 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
        <span>{isSyncing ? 'Syncing...' : `${pendingCount} to sync`}</span>
      </button>
    );
  }

  // Online with nothing pending: just a small green dot, no text
  return (
    <span
      className="w-2 h-2 rounded-full bg-olive-500 shrink-0"
      title="Online"
    />
  );
};
