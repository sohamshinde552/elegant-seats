import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export function useRealtime(enabled = true) {
  const queryClient = useQueryClient();
  const wsRef = useRef<WebSocket | null>(null);
  const pollTimerRef = useRef<any>(null);

  useEffect(() => {
    if (!enabled) return;

    let isSubscribed = true;

    function startPollingFallback() {
      if (pollTimerRef.current) return;
      pollTimerRef.current = setInterval(() => {
        // Invalidate tables and active orders every 5 seconds
        queryClient.invalidateQueries({ queryKey: ['tables'] });
        queryClient.invalidateQueries({ queryKey: ['orders'] });
      }, 5000);
    }

    function stopPollingFallback() {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    }

    function connectWs() {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/v1/ws`;

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          stopPollingFallback();
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'tables_updated' || data.type === 'table_status_changed') {
              queryClient.invalidateQueries({ queryKey: ['tables'] });
            }
            if (data.type === 'orders_updated') {
              queryClient.invalidateQueries({ queryKey: ['orders'] });
            }
          } catch (e) {
            // Ignore parse errors
          }
        };

        ws.onerror = () => {
          startPollingFallback();
        };

        ws.onclose = () => {
          startPollingFallback();
          // Attempt reconnect after 5s if still active
          if (isSubscribed) {
            setTimeout(connectWs, 5000);
          }
        };
      } catch (err) {
        startPollingFallback();
      }
    }

    connectWs();

    return () => {
      isSubscribed = false;
      stopPollingFallback();
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [enabled, queryClient]);
}
