import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { getDbStatus } from '../config/db.js';
import { UserModel } from '../models/User.js';
import { WatchlistModel } from '../models/Watchlist.js';
import { AlertModel } from '../models/Alert.js';
import { PriceHistoryModel } from '../models/PriceHistory.js';
import type { AlertType, CandlePoint, ChartRange, DataMode, Exchange } from '../types/market.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FALLBACK_DIR = path.resolve(__dirname, '../../.data');
const FALLBACK_FILE = path.join(FALLBACK_DIR, 'store.json');

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  preferences: {
    theme: 'dark' | 'light';
    defaultExchange: 'NSE' | 'BSE';
  };
  createdAt: string;
}

export interface StoredWatchlistItem {
  symbol: string;
  exchange: Exchange;
  companyName: string;
  addedAt: string;
}

export interface StoredWatchlist {
  id: string;
  userId: string;
  name: string;
  items: StoredWatchlistItem[];
  createdAt: string;
  updatedAt: string;
}

export interface StoredAlert {
  id: string;
  userId: string;
  symbol: string;
  exchange: Exchange;
  companyName: string;
  alertType: AlertType;
  targetValue: number;
  baselinePrice: number;
  isActive: boolean;
  triggered: boolean;
  triggeredAt?: string;
  triggeredPrice?: number;
  acknowledged: boolean;
  createdAt: string;
}

interface FallbackStore {
  users: StoredUser[];
  watchlists: StoredWatchlist[];
  alerts: StoredAlert[];
  histories: Record<
    string,
    {
      symbol: string;
      exchange: Exchange;
      range: ChartRange;
      dataMode: DataMode;
      source: string;
      candles: CandlePoint[];
      fetchedAt: string;
    }
  >;
}

function readFallback(): FallbackStore {
  try {
    if (!fs.existsSync(FALLBACK_FILE)) {
      return { users: [], watchlists: [], alerts: [], histories: {} };
    }
    const raw = fs.readFileSync(FALLBACK_FILE, 'utf-8');
    return JSON.parse(raw) as FallbackStore;
  } catch {
    return { users: [], watchlists: [], alerts: [], histories: {} };
  }
}

function writeFallback(store: FallbackStore): void {
  if (!fs.existsSync(FALLBACK_DIR)) {
    fs.mkdirSync(FALLBACK_DIR, { recursive: true });
  }
  fs.writeFileSync(FALLBACK_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function isMongo(): boolean {
  return getDbStatus().mode === 'mongodb';
}

function mapUser(doc: any): StoredUser {
  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    passwordHash: doc.passwordHash,
    preferences: doc.preferences || { theme: 'dark', defaultExchange: 'NSE' },
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

function mapWatchlist(doc: any): StoredWatchlist {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    name: doc.name,
    items: (doc.items || []).map((i: any) => ({
      symbol: i.symbol,
      exchange: i.exchange,
      companyName: i.companyName,
      addedAt: new Date(i.addedAt).toISOString(),
    })),
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

function mapAlert(doc: any): StoredAlert {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    symbol: doc.symbol,
    exchange: doc.exchange,
    companyName: doc.companyName,
    alertType: doc.alertType,
    targetValue: doc.targetValue,
    baselinePrice: doc.baselinePrice,
    isActive: doc.isActive,
    triggered: doc.triggered,
    triggeredAt: doc.triggeredAt ? new Date(doc.triggeredAt).toISOString() : undefined,
    triggeredPrice: doc.triggeredPrice,
    acknowledged: doc.acknowledged,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

export const storage = {
  // ---------------- USERS ----------------
  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const normalized = email.trim().toLowerCase();
    if (isMongo()) {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return doc ? mapUser(doc) : null;
    }
    const store = readFallback();
    return store.users.find((u) => u.email === normalized) || null;
  },

  async findUserById(id: string): Promise<StoredUser | null> {
    if (isMongo()) {
      const doc = await UserModel.findById(id).lean();
      return doc ? mapUser(doc) : null;
    }
    const store = readFallback();
    return store.users.find((u) => u.id === id) || null;
  },

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<StoredUser> {
    const normalized = input.email.trim().toLowerCase();
    if (isMongo()) {
      const doc = await UserModel.create({
        name: input.name.trim(),
        email: normalized,
        passwordHash: input.passwordHash,
      });
      return mapUser(doc);
    }
    const store = readFallback();
    const user: StoredUser = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      email: normalized,
      passwordHash: input.passwordHash,
      preferences: { theme: 'dark', defaultExchange: 'NSE' },
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    writeFallback(store);
    return user;
  },

  async updateUserProfile(
    userId: string,
    updates: { name?: string; preferences?: { theme?: 'dark' | 'light'; defaultExchange?: 'NSE' | 'BSE' } }
  ): Promise<StoredUser | null> {
    if (isMongo()) {
      const doc = await UserModel.findById(userId);
      if (!doc) return null;
      if (updates.name) doc.name = updates.name.trim();
      if (updates.preferences) {
        doc.preferences = {
          theme: updates.preferences.theme || doc.preferences.theme,
          defaultExchange: updates.preferences.defaultExchange || doc.preferences.defaultExchange,
        };
      }
      await doc.save();
      return mapUser(doc);
    }
    const store = readFallback();
    const user = store.users.find((u) => u.id === userId);
    if (!user) return null;
    if (updates.name) user.name = updates.name.trim();
    if (updates.preferences) {
      user.preferences = {
        theme: updates.preferences.theme || user.preferences.theme,
        defaultExchange: updates.preferences.defaultExchange || user.preferences.defaultExchange,
      };
    }
    writeFallback(store);
    return user;
  },

  // ---------------- WATCHLISTS ----------------
  async getWatchlists(userId: string): Promise<StoredWatchlist[]> {
    if (isMongo()) {
      const docs = await WatchlistModel.find({ userId }).sort({ createdAt: 1 }).lean();
      return docs.map(mapWatchlist);
    }
    const store = readFallback();
    return store.watchlists.filter((w) => w.userId === userId);
  },

  async createWatchlist(userId: string, name: string): Promise<StoredWatchlist> {
    const trimmed = name.trim();
    if (isMongo()) {
      const existing = await WatchlistModel.findOne({ userId, name: trimmed });
      if (existing) return mapWatchlist(existing);
      const doc = await WatchlistModel.create({ userId, name: trimmed, items: [] });
      return mapWatchlist(doc);
    }
    const store = readFallback();
    const existing = store.watchlists.find(
      (w) => w.userId === userId && w.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) return existing;
    const now = new Date().toISOString();
    const wl: StoredWatchlist = {
      id: crypto.randomUUID(),
      userId,
      name: trimmed,
      items: [],
      createdAt: now,
      updatedAt: now,
    };
    store.watchlists.push(wl);
    writeFallback(store);
    return wl;
  },

  async addToWatchlist(
    userId: string,
    watchlistId: string | undefined,
    item: { symbol: string; exchange: Exchange; companyName: string }
  ): Promise<StoredWatchlist> {
    const symbolUpper = item.symbol.toUpperCase();
    if (isMongo()) {
      let wl = watchlistId
        ? await WatchlistModel.findOne({ _id: watchlistId, userId })
        : await WatchlistModel.findOne({ userId }).sort({ createdAt: 1 });
      if (!wl) {
        wl = await WatchlistModel.create({ userId, name: 'Primary Watchlist', items: [] });
      }
      const exists = wl.items.some((i: any) => i.symbol === symbolUpper);
      if (!exists) {
        wl.items.push({
          symbol: symbolUpper,
          exchange: item.exchange,
          companyName: item.companyName,
          addedAt: new Date(),
        });
        await wl.save();
      }
      return mapWatchlist(wl);
    }
    const store = readFallback();
    let wl = watchlistId
      ? store.watchlists.find((w) => w.id === watchlistId && w.userId === userId)
      : store.watchlists.find((w) => w.userId === userId);
    if (!wl) {
      const now = new Date().toISOString();
      wl = {
        id: crypto.randomUUID(),
        userId,
        name: 'Primary Watchlist',
        items: [],
        createdAt: now,
        updatedAt: now,
      };
      store.watchlists.push(wl);
    }
    if (!wl.items.some((i) => i.symbol === symbolUpper)) {
      wl.items.push({
        symbol: symbolUpper,
        exchange: item.exchange,
        companyName: item.companyName,
        addedAt: new Date().toISOString(),
      });
      wl.updatedAt = new Date().toISOString();
    }
    writeFallback(store);
    return wl;
  },

  async removeWatchlistOrItem(
    userId: string,
    id: string,
    symbol?: string
  ): Promise<{ deleted: boolean; watchlist?: StoredWatchlist }> {
    if (isMongo()) {
      if (symbol) {
        const wl = await WatchlistModel.findOne({ _id: id, userId });
        if (!wl) return { deleted: false };
        wl.items = wl.items.filter((i: any) => i.symbol !== symbol.toUpperCase());
        await wl.save();
        return { deleted: true, watchlist: mapWatchlist(wl) };
      }
      const res = await WatchlistModel.deleteOne({ _id: id, userId });
      return { deleted: res.deletedCount > 0 };
    }
    const store = readFallback();
    if (symbol) {
      const wl = store.watchlists.find((w) => w.id === id && w.userId === userId);
      if (!wl) return { deleted: false };
      wl.items = wl.items.filter((i) => i.symbol !== symbol.toUpperCase());
      wl.updatedAt = new Date().toISOString();
      writeFallback(store);
      return { deleted: true, watchlist: wl };
    }
    const before = store.watchlists.length;
    store.watchlists = store.watchlists.filter((w) => !(w.id === id && w.userId === userId));
    writeFallback(store);
    return { deleted: store.watchlists.length < before };
  },

  // ---------------- ALERTS ----------------
  async getAlerts(userId?: string): Promise<StoredAlert[]> {
    if (isMongo()) {
      const query = userId ? { userId } : { isActive: true, triggered: false };
      const docs = await AlertModel.find(query).sort({ createdAt: -1 }).lean();
      return docs.map(mapAlert);
    }
    const store = readFallback();
    return userId
      ? store.alerts.filter((a) => a.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      : store.alerts.filter((a) => a.isActive && !a.triggered);
  },

  async createAlert(input: {
    userId: string;
    symbol: string;
    exchange: Exchange;
    companyName: string;
    alertType: AlertType;
    targetValue: number;
    baselinePrice: number;
  }): Promise<StoredAlert> {
    if (isMongo()) {
      const doc = await AlertModel.create({
        ...input,
        symbol: input.symbol.toUpperCase(),
      });
      return mapAlert(doc);
    }
    const store = readFallback();
    const alert: StoredAlert = {
      id: crypto.randomUUID(),
      userId: input.userId,
      symbol: input.symbol.toUpperCase(),
      exchange: input.exchange,
      companyName: input.companyName,
      alertType: input.alertType,
      targetValue: input.targetValue,
      baselinePrice: input.baselinePrice,
      isActive: true,
      triggered: false,
      acknowledged: false,
      createdAt: new Date().toISOString(),
    };
    store.alerts.unshift(alert);
    writeFallback(store);
    return alert;
  },

  async markAlertTriggered(alertId: string, price: number): Promise<StoredAlert | null> {
    if (isMongo()) {
      const doc = await AlertModel.findByIdAndUpdate(
        alertId,
        {
          triggered: true,
          isActive: false,
          triggeredAt: new Date(),
          triggeredPrice: price,
        },
        { new: true }
      ).lean();
      return doc ? mapAlert(doc) : null;
    }
    const store = readFallback();
    const alert = store.alerts.find((a) => a.id === alertId);
    if (!alert) return null;
    alert.triggered = true;
    alert.isActive = false;
    alert.triggeredAt = new Date().toISOString();
    alert.triggeredPrice = price;
    writeFallback(store);
    return alert;
  },

  async updateAlert(
    userId: string,
    alertId: string,
    updates: { isActive?: boolean; acknowledged?: boolean }
  ): Promise<StoredAlert | null> {
    if (isMongo()) {
      const doc = await AlertModel.findOneAndUpdate(
        { _id: alertId, userId },
        updates,
        { new: true }
      ).lean();
      return doc ? mapAlert(doc) : null;
    }
    const store = readFallback();
    const alert = store.alerts.find((a) => a.id === alertId && a.userId === userId);
    if (!alert) return null;
    if (typeof updates.isActive === 'boolean') alert.isActive = updates.isActive;
    if (typeof updates.acknowledged === 'boolean') alert.acknowledged = updates.acknowledged;
    writeFallback(store);
    return alert;
  },

  async deleteAlert(userId: string, alertId: string): Promise<boolean> {
    if (isMongo()) {
      const res = await AlertModel.deleteOne({ _id: alertId, userId });
      return res.deletedCount > 0;
    }
    const store = readFallback();
    const before = store.alerts.length;
    store.alerts = store.alerts.filter((a) => !(a.id === alertId && a.userId === userId));
    writeFallback(store);
    return store.alerts.length < before;
  },

  // ---------------- PRICE HISTORY CACHE ----------------
  async savePriceHistory(entry: {
    symbol: string;
    exchange: Exchange;
    range: ChartRange;
    dataMode: DataMode;
    source: string;
    candles: CandlePoint[];
  }): Promise<void> {
    const key = `${entry.symbol.toUpperCase()}__${entry.range}`;
    if (isMongo()) {
      await PriceHistoryModel.findOneAndUpdate(
        { symbol: entry.symbol.toUpperCase(), range: entry.range },
        { ...entry, symbol: entry.symbol.toUpperCase(), fetchedAt: new Date() },
        { upsert: true, new: true }
      );
      return;
    }
    const store = readFallback();
    store.histories[key] = {
      ...entry,
      symbol: entry.symbol.toUpperCase(),
      fetchedAt: new Date().toISOString(),
    };
    writeFallback(store);
  },
};
