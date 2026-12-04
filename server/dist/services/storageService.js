import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { getDbStatus } from '../config/db.js';
import { UserModel } from '../models/User.js';
import { WatchlistModel } from '../models/Watchlist.js';
import { AlertModel } from '../models/Alert.js';
import { PriceHistoryModel } from '../models/PriceHistory.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FALLBACK_DIR = path.resolve(__dirname, '../../.data');
const FALLBACK_FILE = path.join(FALLBACK_DIR, 'store.json');
function readFallback() {
    try {
        if (!fs.existsSync(FALLBACK_FILE)) {
            return { users: [], watchlists: [], alerts: [], histories: {} };
        }
        const raw = fs.readFileSync(FALLBACK_FILE, 'utf-8');
        return JSON.parse(raw);
    }
    catch {
        return { users: [], watchlists: [], alerts: [], histories: {} };
    }
}
function writeFallback(store) {
    if (!fs.existsSync(FALLBACK_DIR)) {
        fs.mkdirSync(FALLBACK_DIR, { recursive: true });
    }
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(store, null, 2), 'utf-8');
}
function isMongo() {
    return getDbStatus().mode === 'mongodb';
}
function mapUser(doc) {
    return {
        id: String(doc._id),
        name: doc.name,
        email: doc.email,
        passwordHash: doc.passwordHash,
        preferences: doc.preferences || { theme: 'dark', defaultExchange: 'NSE' },
        createdAt: new Date(doc.createdAt).toISOString(),
    };
}
function mapWatchlist(doc) {
    return {
        id: String(doc._id),
        userId: String(doc.userId),
        name: doc.name,
        items: (doc.items || []).map((i) => ({
            symbol: i.symbol,
            exchange: i.exchange,
            companyName: i.companyName,
            addedAt: new Date(i.addedAt).toISOString(),
        })),
        createdAt: new Date(doc.createdAt).toISOString(),
        updatedAt: new Date(doc.updatedAt).toISOString(),
    };
}
function mapAlert(doc) {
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
    async findUserByEmail(email) {
        const normalized = email.trim().toLowerCase();
        if (isMongo()) {
            const doc = await UserModel.findOne({ email: normalized }).lean();
            return doc ? mapUser(doc) : null;
        }
        const store = readFallback();
        return store.users.find((u) => u.email === normalized) || null;
    },
    async findUserById(id) {
        if (isMongo()) {
            const doc = await UserModel.findById(id).lean();
            return doc ? mapUser(doc) : null;
        }
        const store = readFallback();
        return store.users.find((u) => u.id === id) || null;
    },
    async createUser(input) {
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
        const user = {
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
    async updateUserProfile(userId, updates) {
        if (isMongo()) {
            const doc = await UserModel.findById(userId);
            if (!doc)
                return null;
            if (updates.name)
                doc.name = updates.name.trim();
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
        if (!user)
            return null;
        if (updates.name)
            user.name = updates.name.trim();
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
    async getWatchlists(userId) {
        if (isMongo()) {
            const docs = await WatchlistModel.find({ userId }).sort({ createdAt: 1 }).lean();
            return docs.map(mapWatchlist);
        }
        const store = readFallback();
        return store.watchlists.filter((w) => w.userId === userId);
    },
    async createWatchlist(userId, name) {
        const trimmed = name.trim();
        if (isMongo()) {
            const existing = await WatchlistModel.findOne({ userId, name: trimmed });
            if (existing)
                return mapWatchlist(existing);
            const doc = await WatchlistModel.create({ userId, name: trimmed, items: [] });
            return mapWatchlist(doc);
        }
        const store = readFallback();
        const existing = store.watchlists.find((w) => w.userId === userId && w.name.toLowerCase() === trimmed.toLowerCase());
        if (existing)
            return existing;
        const now = new Date().toISOString();
        const wl = {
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
    async addToWatchlist(userId, watchlistId, item) {
        const symbolUpper = item.symbol.toUpperCase();
        if (isMongo()) {
            let wl = watchlistId
                ? await WatchlistModel.findOne({ _id: watchlistId, userId })
                : await WatchlistModel.findOne({ userId }).sort({ createdAt: 1 });
            if (!wl) {
                wl = await WatchlistModel.create({ userId, name: 'Primary Watchlist', items: [] });
            }
            const exists = wl.items.some((i) => i.symbol === symbolUpper);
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
    async removeWatchlistOrItem(userId, id, symbol) {
        if (isMongo()) {
            if (symbol) {
                const wl = await WatchlistModel.findOne({ _id: id, userId });
                if (!wl)
                    return { deleted: false };
                wl.items = wl.items.filter((i) => i.symbol !== symbol.toUpperCase());
                await wl.save();
                return { deleted: true, watchlist: mapWatchlist(wl) };
            }
            const res = await WatchlistModel.deleteOne({ _id: id, userId });
            return { deleted: res.deletedCount > 0 };
        }
        const store = readFallback();
        if (symbol) {
            const wl = store.watchlists.find((w) => w.id === id && w.userId === userId);
            if (!wl)
                return { deleted: false };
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
    async getAlerts(userId) {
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
    async createAlert(input) {
        if (isMongo()) {
            const doc = await AlertModel.create({
                ...input,
                symbol: input.symbol.toUpperCase(),
            });
            return mapAlert(doc);
        }
        const store = readFallback();
        const alert = {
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
    async markAlertTriggered(alertId, price) {
        if (isMongo()) {
            const doc = await AlertModel.findByIdAndUpdate(alertId, {
                triggered: true,
                isActive: false,
                triggeredAt: new Date(),
                triggeredPrice: price,
            }, { new: true }).lean();
            return doc ? mapAlert(doc) : null;
        }
        const store = readFallback();
        const alert = store.alerts.find((a) => a.id === alertId);
        if (!alert)
            return null;
        alert.triggered = true;
        alert.isActive = false;
        alert.triggeredAt = new Date().toISOString();
        alert.triggeredPrice = price;
        writeFallback(store);
        return alert;
    },
    async updateAlert(userId, alertId, updates) {
        if (isMongo()) {
            const doc = await AlertModel.findOneAndUpdate({ _id: alertId, userId }, updates, { new: true }).lean();
            return doc ? mapAlert(doc) : null;
        }
        const store = readFallback();
        const alert = store.alerts.find((a) => a.id === alertId && a.userId === userId);
        if (!alert)
            return null;
        if (typeof updates.isActive === 'boolean')
            alert.isActive = updates.isActive;
        if (typeof updates.acknowledged === 'boolean')
            alert.acknowledged = updates.acknowledged;
        writeFallback(store);
        return alert;
    },
    async deleteAlert(userId, alertId) {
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
    async savePriceHistory(entry) {
        const key = `${entry.symbol.toUpperCase()}__${entry.range}`;
        if (isMongo()) {
            await PriceHistoryModel.findOneAndUpdate({ symbol: entry.symbol.toUpperCase(), range: entry.range }, { ...entry, symbol: entry.symbol.toUpperCase(), fetchedAt: new Date() }, { upsert: true, new: true });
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
