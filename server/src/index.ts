import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { connectDatabase, getDbStatus } from './config/db.js';
import authRoutes from './routes/auth.js';
import marketRoutes from './routes/market.js';
import stocksRoutes from './routes/stocks.js';
import watchlistRoutes from './routes/watchlist.js';
import alertsRoutes from './routes/alerts.js';
import newsRoutes from './routes/news.js';
import {
  advanceDemoTick,
  getAllStocks,
  getMarketIndices,
} from './services/marketDataService.js';
import { evaluateActiveAlerts } from './services/alertEngine.js';
import {
  broadcastMarketTick,
  notifyTriggeredAlerts,
  setupWebSocketServer,
} from './services/wsServer.js';

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: env.clientOrigin.split(',').map((o) => o.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

if (process.env.VERCEL) {
  app.use((_req, _res, next) => {
    connectDatabase().then(
      () => next(),
      (error: unknown) => next(error)
    );
  });
}

app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'STOCKPULSE API',
    database: getDbStatus(),
    marketData: {
      configuredMode: env.marketDataMode,
      pollIntervalMs: env.pollIntervalMs,
    },
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/stocks', stocksRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/news', newsRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve built React frontend when available (e.g. production)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistDir = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

async function bootstrap() {
  await connectDatabase();

  const server = http.createServer(app);
  setupWebSocketServer(server);

  // Periodic real-time / polling tick + alert evaluator
  const tickInterval = setInterval(async () => {
    try {
      advanceDemoTick();
      const [indices, allQuotes] = await Promise.all([
        getMarketIndices(),
        getAllStocks(),
      ]);
      broadcastMarketTick({ indices, quotes: allQuotes });
      const triggered = await evaluateActiveAlerts(allQuotes);
      notifyTriggeredAlerts(triggered);
    } catch (err) {
      console.error('[Market Poll Tick Error]', err);
    }
  }, env.pollIntervalMs);

  server.listen(env.port, () => {
    console.log(`[STOCKPULSE] Server running on http://localhost:${env.port}`);
    console.log(`[STOCKPULSE] WebSocket endpoint ws://localhost:${env.port}/ws`);
    console.log(`[STOCKPULSE] Market data mode: ${env.marketDataMode}`);
  });

  const shutdown = () => {
    clearInterval(tickInterval);
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

export default app;

if (!process.env.VERCEL) {
  bootstrap().catch((err) => {
    console.error('[STOCKPULSE] Fatal startup error:', err);
    process.exit(1);
  });
}
