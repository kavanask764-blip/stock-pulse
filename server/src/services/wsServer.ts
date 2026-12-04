import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import { verifyToken } from '../middleware/auth.js';
import type { MarketIndex, StockQuote } from '../types/market.js';
import type { StoredAlert } from './storageService.js';

interface ClientMeta {
  ws: WebSocket;
  userId: string | null;
}

const clients = new Set<ClientMeta>();

export function setupWebSocketServer(server: Server): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    let userId: string | null = null;
    try {
      const url = new URL(req.url || '/ws', 'http://localhost');
      const token = url.searchParams.get('token');
      if (token) {
        const decoded = verifyToken(token);
        if (decoded) userId = decoded.userId;
      }
    } catch {
      // ignore invalid URL
    }

    const client: ClientMeta = { ws, userId };
    clients.add(client);

    ws.send(
      JSON.stringify({
        type: 'CONNECTED',
        timestamp: new Date().toISOString(),
        authenticated: Boolean(userId),
      })
    );

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { type?: string; token?: string };
        if (msg.type === 'AUTH' && msg.token) {
          const decoded = verifyToken(msg.token);
          client.userId = decoded ? decoded.userId : null;
        }
      } catch {
        // ignore malformed message
      }
    });

    ws.on('close', () => {
      clients.delete(client);
    });
  });

  return wss;
}

export function broadcastMarketTick(payload: {
  indices: MarketIndex[];
  quotes: StockQuote[];
}): void {
  if (clients.size === 0) return;
  const message = JSON.stringify({
    type: 'MARKET_TICK',
    timestamp: new Date().toISOString(),
    indices: payload.indices,
    quotes: payload.quotes,
  });

  for (const c of clients) {
    if (c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(message);
    }
  }
}

export function notifyTriggeredAlerts(alerts: StoredAlert[]): void {
  if (alerts.length === 0 || clients.size === 0) return;

  for (const alert of alerts) {
    const payload = JSON.stringify({
      type: 'ALERT_TRIGGERED',
      timestamp: new Date().toISOString(),
      alert,
    });
    for (const c of clients) {
      if (c.ws.readyState === WebSocket.OPEN && c.userId === alert.userId) {
        c.ws.send(payload);
      }
    }
  }
}
