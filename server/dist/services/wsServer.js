import { WebSocketServer, WebSocket } from 'ws';
import { verifyToken } from '../middleware/auth.js';
const clients = new Set();
export function setupWebSocketServer(server) {
    const wss = new WebSocketServer({ server, path: '/ws' });
    wss.on('connection', (ws, req) => {
        let userId = null;
        try {
            const url = new URL(req.url || '/ws', 'http://localhost');
            const token = url.searchParams.get('token');
            if (token) {
                const decoded = verifyToken(token);
                if (decoded)
                    userId = decoded.userId;
            }
        }
        catch {
            // ignore invalid URL
        }
        const client = { ws, userId };
        clients.add(client);
        ws.send(JSON.stringify({
            type: 'CONNECTED',
            timestamp: new Date().toISOString(),
            authenticated: Boolean(userId),
        }));
        ws.on('message', (raw) => {
            try {
                const msg = JSON.parse(raw.toString());
                if (msg.type === 'AUTH' && msg.token) {
                    const decoded = verifyToken(msg.token);
                    client.userId = decoded ? decoded.userId : null;
                }
            }
            catch {
                // ignore malformed message
            }
        });
        ws.on('close', () => {
            clients.delete(client);
        });
    });
    return wss;
}
export function broadcastMarketTick(payload) {
    if (clients.size === 0)
        return;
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
export function notifyTriggeredAlerts(alerts) {
    if (alerts.length === 0 || clients.size === 0)
        return;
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
