import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { getAuthToken } from '../services/api';
import { useAuth } from './AuthContext';
import type { DataMode, MarketIndex, PriceAlert, StockQuote } from '../types/market';

export interface AlertToast {
  id: string;
  alert: PriceAlert;
  receivedAt: string;
}

interface MarketStreamContextValue {
  wsConnected: boolean;
  liveQuotes: Record<string, StockQuote>;
  liveIndices: Record<string, MarketIndex>;
  dataMode: DataMode;
  lastTickAt: string | null;
  toasts: AlertToast[];
  dismissToast: (id: string) => void;
}

const MarketStreamContext = createContext<MarketStreamContextValue | undefined>(undefined);

export function MarketStreamProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [wsConnected, setWsConnected] = useState(false);
  const [liveQuotes, setLiveQuotes] = useState<Record<string, StockQuote>>({});
  const [liveIndices, setLiveIndices] = useState<Record<string, MarketIndex>>({});
  const [dataMode, setDataMode] = useState<DataMode>('DEMO');
  const [lastTickAt, setLastTickAt] = useState<string | null>(null);
  const [toasts, setToasts] = useState<AlertToast[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let active = true;
    let reconnectTimer: number | undefined;

    function connect() {
      if (!active) return;
      const configuredWsUrl = import.meta.env.VITE_WS_URL?.trim();
      if (!configuredWsUrl && !import.meta.env.DEV) return;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const token = getAuthToken();
      const wsUrl = new URL(configuredWsUrl || `${protocol}//${window.location.host}/ws`);
      if (token) wsUrl.searchParams.set('token', token);
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!active) return;
        setWsConnected(true);
      };

      ws.onmessage = (event) => {
        if (!active) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'MARKET_TICK') {
            if (Array.isArray(msg.quotes)) {
              const qMap: Record<string, StockQuote> = {};
              for (const q of msg.quotes as StockQuote[]) {
                qMap[q.symbol] = q;
              }
              setLiveQuotes(qMap);
              if (msg.quotes[0]?.dataMode) {
                setDataMode(msg.quotes[0].dataMode);
              }
            }
            if (Array.isArray(msg.indices)) {
              const iMap: Record<string, MarketIndex> = {};
              for (const idx of msg.indices as MarketIndex[]) {
                iMap[idx.symbol] = idx;
              }
              setLiveIndices(iMap);
              if (msg.indices[0]?.dataMode) {
                setDataMode(msg.indices[0].dataMode);
              }
            }
            setLastTickAt(msg.timestamp || new Date().toISOString());
          } else if (msg.type === 'ALERT_TRIGGERED' && msg.alert) {
            const alert = msg.alert as PriceAlert;
            setToasts((prev) => [
              { id: `${alert.id}-${Date.now()}`, alert, receivedAt: new Date().toISOString() },
              ...prev.slice(0, 4),
            ]);
          }
        } catch {
          // ignore malformed WS frames
        }
      };

      ws.onclose = () => {
        if (!active) return;
        setWsConnected(false);
        reconnectTimer = window.setTimeout(connect, 4000);
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    connect();
    return () => {
      active = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [user?.id]);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <MarketStreamContext.Provider
      value={{
        wsConnected,
        liveQuotes,
        liveIndices,
        dataMode,
        lastTickAt,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </MarketStreamContext.Provider>
  );
}

export function useMarketStream() {
  const ctx = useContext(MarketStreamContext);
  if (!ctx) throw new Error('useMarketStream must be used within MarketStreamProvider');
  return ctx;
}
