import mongoose from 'mongoose';
import { env } from './env.js';

export type DbMode = 'mongodb' | 'fallback-local';

let currentDbMode: DbMode = 'fallback-local';
let lastDbError: string | null = null;
let connectionPromise: Promise<DbMode> | null = null;

export function connectDatabase(): Promise<DbMode> {
  if (mongoose.connection.readyState === 1) {
    currentDbMode = 'mongodb';
    return Promise.resolve(currentDbMode);
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.mongodbUri, { serverSelectionTimeoutMS: 3500 })
      .then(() => {
        currentDbMode = 'mongodb';
        lastDbError = null;
        console.log('[DB] Connected to MongoDB successfully.');
        return currentDbMode;
      })
      .catch((err: unknown) => {
        lastDbError = err instanceof Error ? err.message : 'MongoDB connection failed';
        if (env.nodeEnv === 'production') {
          console.error('[DB] Fatal: MongoDB connection failed in production:', lastDbError);
          throw err;
        }
        currentDbMode = 'fallback-local';
        console.warn(
          `[DB] MongoDB not reachable (${lastDbError}). Using local dev fallback store at server/.data/store.json. Set MONGODB_URI to persist in MongoDB.`
        );
        return currentDbMode;
      })
      .finally(() => {
        connectionPromise = null;
      });
  }

  return connectionPromise;
}

export function getDbStatus() {
  return {
    mode: currentDbMode,
    connected: currentDbMode === 'mongodb' && mongoose.connection.readyState === 1,
    error: lastDbError,
  };
}
