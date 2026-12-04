import { env } from '../config/env.js';
import { ALL_STOCKS, BSE_STOCKS, INDIAN_INDICES, NSE_STOCKS, findStockDefinition, } from '../data/indianStocks.js';
import { storage } from './storageService.js';
const quoteCache = new Map();
const indexCache = new Map();
const historyCache = new Map();
// Track simulation tick offset in DEMO mode so demo prices update deterministically yet realistically
let demoTickStep = 0;
let lastExternalFailureAt = 0;
let externalProbeInFlight = null;
export function getIndianMarketStatus() {
    // IST = UTC + 5h30m
    const now = new Date();
    const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
    const ist = new Date(istMs);
    const day = ist.getUTCDay(); // 0 = Sun, 6 = Sat
    if (day === 0 || day === 6)
        return 'CLOSED';
    const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
    if (minutes >= 9 * 60 && minutes < 9 * 60 + 15)
        return 'PRE_OPEN';
    if (minutes >= 9 * 60 + 15 && minutes <= 15 * 60 + 30)
        return 'OPEN';
    return 'CLOSED';
}
function hashCode(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
}
function deterministicNoise(seed, step) {
    const x = Math.sin(seed * 0.001 + step * 1.37) * 10000;
    return x - Math.floor(x) - 0.5;
}
function buildDemoSparkline(base, prevClose, symbol, points = 24) {
    const seed = hashCode(symbol);
    const arr = [];
    let current = prevClose;
    const targetDrift = (base - prevClose) / points;
    for (let i = 0; i < points - 1; i++) {
        const wave = deterministicNoise(seed, i + demoTickStep * 0.1) * base * 0.004;
        current = Math.max(1, current + targetDrift + wave);
        arr.push(Number(current.toFixed(2)));
    }
    arr.push(Number(base.toFixed(2)));
    return arr;
}
function buildDemoQuote(def) {
    const seed = hashCode(def.symbol);
    const oscillation = deterministicNoise(seed, demoTickStep) * def.demoRefPrice * 0.0025;
    const price = Number((def.demoRefPrice + oscillation).toFixed(2));
    const change = Number((price - def.demoPrevClose).toFixed(2));
    const changePercent = Number(((change / def.demoPrevClose) * 100).toFixed(2));
    const open = Number((def.demoPrevClose * (1 + deterministicNoise(seed, 3) * 0.005)).toFixed(2));
    const dayHigh = Number(Math.max(price, open, def.demoPrevClose * 1.011).toFixed(2));
    const dayLow = Number(Math.min(price, open, def.demoPrevClose * 0.989).toFixed(2));
    return {
        symbol: def.symbol,
        ticker: def.ticker,
        companyName: def.companyName,
        exchange: def.exchange,
        sector: def.sector,
        price,
        previousClose: def.demoPrevClose,
        open,
        dayHigh,
        dayLow,
        week52High: def.demo52WHigh,
        week52Low: def.demo52WLow,
        change,
        changePercent,
        volume: def.demoVolume + Math.round(Math.abs(deterministicNoise(seed, demoTickStep)) * 45000),
        marketCap: Math.round(def.marketCapCr * 1e7),
        peRatio: def.peRatio,
        currency: 'INR',
        dataMode: 'DEMO',
        source: 'StockPulse Demo Feed (Simulated Reference Data)',
        marketStatus: getIndianMarketStatus(),
        lastUpdated: new Date().toISOString(),
        sparkline: buildDemoSparkline(price, def.demoPrevClose, def.symbol),
    };
}
function buildDemoIndex(def) {
    const seed = hashCode(def.symbol);
    const oscillation = deterministicNoise(seed, demoTickStep) * def.demoRefValue * 0.0012;
    const value = Number((def.demoRefValue + oscillation).toFixed(2));
    const change = Number((value - def.demoPrevClose).toFixed(2));
    const changePercent = Number(((change / def.demoPrevClose) * 100).toFixed(2));
    const nowSec = Math.floor(Date.now() / 1000);
    const sparkValues = buildDemoSparkline(value, def.demoPrevClose, def.symbol, 30);
    return {
        id: def.id,
        symbol: def.symbol,
        name: def.name,
        exchange: def.exchange,
        value,
        previousClose: def.demoPrevClose,
        change,
        changePercent,
        marketStatus: getIndianMarketStatus(),
        dataMode: 'DEMO',
        source: 'StockPulse Demo Feed (Simulated Reference Data)',
        lastUpdated: new Date().toISOString(),
        sparkline: sparkValues.map((v, idx) => ({
            time: nowSec - (sparkValues.length - idx) * 300,
            value: v,
        })),
    };
}
function buildDemoHistory(def, range) {
    const config = {
        '1D': { points: 75, stepSec: 300, volScale: 0.0035 },
        '1W': { points: 65, stepSec: 3600, volScale: 0.007 },
        '1M': { points: 30, stepSec: 86400, volScale: 0.014 },
        '3M': { points: 65, stepSec: 86400, volScale: 0.016 },
        '6M': { points: 125, stepSec: 86400, volScale: 0.018 },
        '1Y': { points: 250, stepSec: 86400, volScale: 0.02 },
        '5Y': { points: 260, stepSec: 86400 * 7, volScale: 0.032 },
    };
    const { points, stepSec, volScale } = config[range];
    const seed = hashCode(def.symbol + range);
    const nowSec = Math.floor(Date.now() / 1000);
    const startSec = nowSec - points * stepSec;
    // Walk backwards from demoRefPrice so the chart ends cleanly at current demo price
    const closes = new Array(points);
    closes[points - 1] = def.demoRefPrice;
    for (let i = points - 2; i >= 0; i--) {
        const pct = deterministicNoise(seed, i) * volScale;
        closes[i] = Math.max(5, Number((closes[i + 1] / (1 + pct)).toFixed(2)));
    }
    const candles = [];
    for (let i = 0; i < points; i++) {
        const open = i === 0 ? closes[0] : closes[i - 1];
        const close = closes[i];
        const wickUp = Math.abs(deterministicNoise(seed + 11, i)) * close * volScale * 0.6;
        const wickDown = Math.abs(deterministicNoise(seed + 29, i)) * close * volScale * 0.6;
        const high = Number((Math.max(open, close) + wickUp).toFixed(2));
        const low = Number(Math.max(1, Math.min(open, close) - wickDown).toFixed(2));
        const volume = Math.round((def.demoVolume / (range === '1D' ? 60 : 1)) * (0.65 + Math.abs(deterministicNoise(seed + 5, i))));
        candles.push({
            time: startSec + i * stepSec,
            open: Number(open.toFixed(2)),
            high,
            low,
            close: Number(close.toFixed(2)),
            volume: Math.max(1000, volume),
        });
    }
    return candles;
}
const YAHOO_RANGE_MAP = {
    '1D': { range: '1d', interval: '5m' },
    '1W': { range: '5d', interval: '30m' },
    '1M': { range: '1mo', interval: '1d' },
    '3M': { range: '3mo', interval: '1d' },
    '6M': { range: '6mo', interval: '1d' },
    '1Y': { range: '1y', interval: '1d' },
    '5Y': { range: '5y', interval: '1wk' },
};
async function fetchYahooChart(symbol, range, interval) {
    if (env.marketDataMode === 'demo')
        return null;
    // Backoff for 60s if external network is failing (e.g. offline environment)
    if (Date.now() - lastExternalFailureAt < 60000)
        return null;
    // Serialize initial external probe so 24 concurrent calls don't hang simultaneously when offline
    if (externalProbeInFlight) {
        const ok = await externalProbeInFlight;
        if (!ok)
            return null;
    }
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`;
    const runFetch = async () => {
        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 3500);
            const res = await fetch(url, {
                signal: controller.signal,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) StockPulse/1.0',
                    Accept: 'application/json',
                },
            });
            clearTimeout(timer);
            if (!res.ok) {
                if (res.status === 429 || res.status >= 500) {
                    lastExternalFailureAt = Date.now();
                }
                return null;
            }
            const json = (await res.json());
            const result = json?.chart?.result?.[0];
            if (!result || !result.meta)
                return null;
            return result;
        }
        catch {
            lastExternalFailureAt = Date.now();
            return null;
        }
    };
    if (lastExternalFailureAt === 0 && !externalProbeInFlight) {
        let resolvedData = null;
        externalProbeInFlight = runFetch()
            .then((d) => {
            resolvedData = d;
            return d !== null;
        })
            .finally(() => {
            externalProbeInFlight = null;
        });
        await externalProbeInFlight;
        return resolvedData;
    }
    return runFetch();
}
async function fetchTwelveDataQuote(def) {
    if (!env.twelveDataApiKey || env.marketDataMode === 'demo' || env.marketDataMode === 'yahoo') {
        return null;
    }
    const exchangeParam = def.exchange === 'NSE' ? 'NSE' : 'BSE';
    const url = `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(def.ticker)}&exchange=${exchangeParam}&apikey=${encodeURIComponent(env.twelveDataApiKey)}`;
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok)
            return null;
        const data = (await res.json());
        if (data.status === 'error' || !data.close)
            return null;
        const price = Number(data.close);
        const prevClose = Number(data.previous_close || price);
        const change = Number((price - prevClose).toFixed(2));
        const changePercent = Number(((change / prevClose) * 100).toFixed(2));
        return {
            symbol: def.symbol,
            ticker: def.ticker,
            companyName: data.name || def.companyName,
            exchange: def.exchange,
            sector: def.sector,
            price,
            previousClose: prevClose,
            open: Number(data.open || price),
            dayHigh: Number(data.high || price),
            dayLow: Number(data.low || price),
            week52High: Number(data.fifty_two_week?.high || def.demo52WHigh),
            week52Low: Number(data.fifty_two_week?.low || def.demo52WLow),
            change,
            changePercent,
            volume: Number(data.volume || 0),
            marketCap: Math.round(def.marketCapCr * 1e7),
            peRatio: def.peRatio,
            currency: 'INR',
            dataMode: 'DELAYED',
            source: 'Twelve Data Market Feed',
            marketStatus: data.is_market_open ? 'OPEN' : getIndianMarketStatus(),
            lastUpdated: new Date().toISOString(),
        };
    }
    catch {
        return null;
    }
}
function parseYahooCandles(result) {
    const timestamps = result.timestamp || [];
    const quote = result.indicators?.quote?.[0] || {};
    const opens = quote.open || [];
    const highs = quote.high || [];
    const lows = quote.low || [];
    const closes = quote.close || [];
    const volumes = quote.volume || [];
    const candles = [];
    for (let i = 0; i < timestamps.length; i++) {
        const c = closes[i];
        const o = opens[i];
        const h = highs[i];
        const l = lows[i];
        if (c == null || o == null || h == null || l == null)
            continue;
        candles.push({
            time: timestamps[i],
            open: Number(o.toFixed(2)),
            high: Number(h.toFixed(2)),
            low: Number(l.toFixed(2)),
            close: Number(c.toFixed(2)),
            volume: Math.round(volumes[i] || 0),
        });
    }
    return candles;
}
export async function getStockQuote(symbolInput) {
    const def = findStockDefinition(symbolInput);
    const symbol = def ? def.symbol : symbolInput.trim().toUpperCase();
    const cached = quoteCache.get(symbol);
    if (cached && cached.expiresAt > Date.now()) {
        return cached.value;
    }
    let quote = null;
    if (def && env.twelveDataApiKey && (env.marketDataMode === 'auto' || env.marketDataMode === 'twelve')) {
        quote = await fetchTwelveDataQuote(def);
    }
    if (!quote && env.marketDataMode !== 'demo') {
        const yahoo = await fetchYahooChart(symbol, '5d', '1d');
        if (yahoo) {
            const meta = yahoo.meta;
            const candles = parseYahooCandles(yahoo);
            const lastCandle = candles[candles.length - 1];
            const price = Number((meta.regularMarketPrice ?? lastCandle?.close ?? def?.demoRefPrice ?? 0).toFixed(2));
            const prevClose = Number((meta.chartPreviousClose ?? meta.previousClose ?? lastCandle?.open ?? price).toFixed(2));
            const change = Number((price - prevClose).toFixed(2));
            const changePercent = prevClose ? Number(((change / prevClose) * 100).toFixed(2)) : 0;
            const exchange = symbol.endsWith('.BO') ? 'BSE' : 'NSE';
            quote = {
                symbol,
                ticker: def?.ticker || symbol.replace(/\.(NS|BO)$/i, ''),
                companyName: def?.companyName || meta.longName || meta.shortName || symbol,
                exchange,
                sector: def?.sector || 'Equities',
                price,
                previousClose: prevClose,
                open: Number((meta.regularMarketOpen ?? lastCandle?.open ?? price).toFixed(2)),
                dayHigh: Number((meta.regularMarketDayHigh ?? lastCandle?.high ?? price).toFixed(2)),
                dayLow: Number((meta.regularMarketDayLow ?? lastCandle?.low ?? price).toFixed(2)),
                week52High: Number((meta.fiftyTwoWeekHigh ?? def?.demo52WHigh ?? price).toFixed(2)),
                week52Low: Number((meta.fiftyTwoWeekLow ?? def?.demo52WLow ?? price).toFixed(2)),
                change,
                changePercent,
                volume: Number(meta.regularMarketVolume ?? lastCandle?.volume ?? 0),
                marketCap: def ? Math.round(def.marketCapCr * 1e7) : null,
                peRatio: def?.peRatio ?? null,
                currency: 'INR',
                dataMode: 'DELAYED',
                source: 'Yahoo Finance (Delayed NSE/BSE Feed)',
                marketStatus: getIndianMarketStatus(),
                lastUpdated: new Date((meta.regularMarketTime || Date.now() / 1000) * 1000).toISOString(),
                sparkline: candles.map((c) => c.close),
            };
        }
    }
    if (!quote && def) {
        quote = buildDemoQuote(def);
    }
    if (quote) {
        quoteCache.set(symbol, {
            value: quote,
            expiresAt: Date.now() + env.pollIntervalMs,
        });
    }
    return quote;
}
async function mapInBatches(items, batchSize, fn) {
    const results = [];
    for (let i = 0; i < items.length; i += batchSize) {
        const chunk = items.slice(i, i + batchSize);
        const chunkResults = await Promise.all(chunk.map(fn));
        results.push(...chunkResults);
    }
    return results;
}
export async function getAllStocks(exchange) {
    const list = exchange === 'NSE' ? NSE_STOCKS : exchange === 'BSE' ? BSE_STOCKS : ALL_STOCKS;
    const quotes = await mapInBatches(list, 6, (def) => getStockQuote(def.symbol));
    return quotes.filter((q) => q !== null);
}
export async function getMarketIndices() {
    const results = await Promise.all(INDIAN_INDICES.map(async (def) => {
        const cached = indexCache.get(def.symbol);
        if (cached && cached.expiresAt > Date.now()) {
            return cached.value;
        }
        let indexObj = null;
        if (env.marketDataMode !== 'demo') {
            const yahoo = await fetchYahooChart(def.symbol, '1d', '15m');
            if (yahoo) {
                const meta = yahoo.meta;
                const candles = parseYahooCandles(yahoo);
                const value = Number((meta.regularMarketPrice ?? candles[candles.length - 1]?.close ?? def.demoRefValue).toFixed(2));
                const prevClose = Number((meta.chartPreviousClose ?? meta.previousClose ?? def.demoPrevClose).toFixed(2));
                const change = Number((value - prevClose).toFixed(2));
                const changePercent = prevClose ? Number(((change / prevClose) * 100).toFixed(2)) : 0;
                indexObj = {
                    id: def.id,
                    symbol: def.symbol,
                    name: def.name,
                    exchange: def.exchange,
                    value,
                    previousClose: prevClose,
                    change,
                    changePercent,
                    marketStatus: getIndianMarketStatus(),
                    dataMode: 'DELAYED',
                    source: 'Yahoo Finance (Delayed Index Feed)',
                    lastUpdated: new Date((meta.regularMarketTime || Date.now() / 1000) * 1000).toISOString(),
                    sparkline: candles.map((c) => ({ time: c.time, value: c.close })),
                };
            }
        }
        if (!indexObj) {
            indexObj = buildDemoIndex(def);
        }
        indexCache.set(def.symbol, {
            value: indexObj,
            expiresAt: Date.now() + env.pollIntervalMs,
        });
        return indexObj;
    }));
    return results;
}
export async function getStockHistory(symbolInput, range = '1M') {
    const def = findStockDefinition(symbolInput);
    const symbol = def ? def.symbol : symbolInput.trim().toUpperCase();
    const key = `${symbol}__${range}`;
    const cached = historyCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
        return cached.value;
    }
    let resultPayload = null;
    if (env.marketDataMode !== 'demo') {
        const yahooParams = YAHOO_RANGE_MAP[range] || YAHOO_RANGE_MAP['1M'];
        const yahoo = await fetchYahooChart(symbol, yahooParams.range, yahooParams.interval);
        if (yahoo) {
            const candles = parseYahooCandles(yahoo);
            if (candles.length > 0) {
                resultPayload = {
                    candles,
                    dataMode: 'DELAYED',
                    source: 'Yahoo Finance Historical Feed (Delayed)',
                };
            }
        }
    }
    if (!resultPayload && def) {
        resultPayload = {
            candles: buildDemoHistory(def, range),
            dataMode: 'DEMO',
            source: 'StockPulse Demo Mode (Simulated Historical Series)',
        };
    }
    if (resultPayload) {
        historyCache.set(key, {
            value: resultPayload,
            expiresAt: Date.now() + 5 * 60 * 1000,
        });
        // Persist snapshot in MongoDB / storage asynchronously
        const exchange = symbol.endsWith('.BO') ? 'BSE' : 'NSE';
        storage
            .savePriceHistory({
            symbol,
            exchange,
            range,
            dataMode: resultPayload.dataMode,
            source: resultPayload.source,
            candles: resultPayload.candles.slice(-200),
        })
            .catch(() => { });
    }
    return resultPayload;
}
export function calculateMarketSummary(stocks) {
    let advancing = 0;
    let declining = 0;
    let unchanged = 0;
    for (const s of stocks) {
        if (s.change > 0.05)
            advancing++;
        else if (s.change < -0.05)
            declining++;
        else
            unchanged++;
    }
    const totalTracked = stocks.length || 1;
    const advanceDeclineRatio = declining === 0 ? advancing : Number((advancing / declining).toFixed(2));
    const sentimentScore = Math.round((advancing / totalTracked) * 100);
    const sentiment = sentimentScore >= 58 ? 'Bullish' : sentimentScore <= 42 ? 'Bearish' : 'Neutral';
    return {
        advancing,
        declining,
        unchanged,
        totalTracked: stocks.length,
        advanceDeclineRatio,
        sentiment,
        sentimentScore,
    };
}
export function advanceDemoTick() {
    demoTickStep++;
    // Clear only DEMO items so live/delayed caches remain intact until TTL
    for (const [k, v] of quoteCache.entries()) {
        if (v.value.dataMode === 'DEMO')
            quoteCache.delete(k);
    }
    for (const [k, v] of indexCache.entries()) {
        if (v.value.dataMode === 'DEMO')
            indexCache.delete(k);
    }
}
export function getProviderFeedSummary(stocks, indices) {
    const sample = indices[0] || stocks[0];
    return {
        dataMode: sample?.dataMode || 'DEMO',
        source: sample?.source || 'StockPulse Demo Mode',
    };
}
