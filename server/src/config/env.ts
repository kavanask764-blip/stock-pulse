import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load from server/.env or root .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/stockpulse',
  jwtSecret: process.env.JWT_SECRET || 'stockpulse_dev_secret_change_in_production_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  marketDataMode: (process.env.MARKET_DATA_MODE || 'auto').toLowerCase() as
    | 'auto'
    | 'yahoo'
    | 'twelve'
    | 'alpha'
    | 'demo',
  twelveDataApiKey: process.env.TWELVE_DATA_API_KEY || '',
  alphaVantageApiKey: process.env.ALPHA_VANTAGE_API_KEY || '',
  finnhubApiKey: process.env.FINNHUB_API_KEY || '',
  newsApiKey: process.env.NEWS_API_KEY || '',
  pollIntervalMs: Math.max(5000, Number(process.env.MARKET_POLL_INTERVAL_MS || 15000)),
};
