import { Router } from 'express';
import { getAllStocks, getStockHistory, getStockQuote, } from '../services/marketDataService.js';
const router = Router();
const VALID_RANGES = ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y'];
router.get('/', async (req, res) => {
    try {
        const q = String(req.query.q || '').trim().toLowerCase();
        const exchangeParam = String(req.query.exchange || '').toUpperCase();
        const exchange = exchangeParam === 'NSE' || exchangeParam === 'BSE' ? exchangeParam : undefined;
        let stocks = await getAllStocks(exchange);
        if (q) {
            stocks = stocks.filter((s) => s.symbol.toLowerCase().includes(q) ||
                s.ticker.toLowerCase().includes(q) ||
                s.companyName.toLowerCase().includes(q) ||
                s.sector.toLowerCase().includes(q));
        }
        res.json({
            stocks,
            total: stocks.length,
            dataMode: stocks[0]?.dataMode || 'DEMO',
            timestamp: new Date().toISOString(),
        });
    }
    catch (err) {
        console.error('[Stocks List Error]', err);
        res.status(500).json({ error: 'Failed to load stocks.' });
    }
});
router.get('/gainers', async (req, res) => {
    try {
        const limit = Math.min(20, Math.max(1, Number(req.query.limit || 5)));
        const exch = String(req.query.exchange || 'NSE').toUpperCase();
        const stocks = await getAllStocks(exch === 'BSE' ? 'BSE' : 'NSE');
        const gainers = [...stocks]
            .sort((a, b) => b.changePercent - a.changePercent)
            .slice(0, limit);
        res.json({ stocks: gainers, dataMode: gainers[0]?.dataMode || 'DEMO' });
    }
    catch {
        res.status(500).json({ error: 'Failed to load top gainers.' });
    }
});
router.get('/losers', async (req, res) => {
    try {
        const limit = Math.min(20, Math.max(1, Number(req.query.limit || 5)));
        const exch = String(req.query.exchange || 'NSE').toUpperCase();
        const stocks = await getAllStocks(exch === 'BSE' ? 'BSE' : 'NSE');
        const losers = [...stocks]
            .sort((a, b) => a.changePercent - b.changePercent)
            .slice(0, limit);
        res.json({ stocks: losers, dataMode: losers[0]?.dataMode || 'DEMO' });
    }
    catch {
        res.status(500).json({ error: 'Failed to load top losers.' });
    }
});
router.get('/active', async (req, res) => {
    try {
        const limit = Math.min(20, Math.max(1, Number(req.query.limit || 5)));
        const exch = String(req.query.exchange || 'NSE').toUpperCase();
        const stocks = await getAllStocks(exch === 'BSE' ? 'BSE' : 'NSE');
        const active = [...stocks].sort((a, b) => b.volume - a.volume).slice(0, limit);
        res.json({ stocks: active, dataMode: active[0]?.dataMode || 'DEMO' });
    }
    catch {
        res.status(500).json({ error: 'Failed to load most active stocks.' });
    }
});
router.get('/compare', async (req, res) => {
    try {
        const symbolsRaw = String(req.query.symbols || 'RELIANCE.NS,TCS.NS');
        const symbols = symbolsRaw
            .split(',')
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean)
            .slice(0, 4);
        const rangeParam = String(req.query.range || '1M').toUpperCase();
        const range = VALID_RANGES.includes(rangeParam) ? rangeParam : '1M';
        const items = await Promise.all(symbols.map(async (sym) => {
            const [quote, history] = await Promise.all([
                getStockQuote(sym),
                getStockHistory(sym, range),
            ]);
            if (!quote)
                return null;
            const candles = history?.candles || [];
            const firstClose = candles[0]?.close || quote.price;
            const normalizedSeries = candles.map((c) => ({
                time: c.time,
                close: c.close,
                returnPct: firstClose ? Number((((c.close - firstClose) / firstClose) * 100).toFixed(2)) : 0,
            }));
            const periodReturnPct = normalizedSeries.length > 0
                ? normalizedSeries[normalizedSeries.length - 1].returnPct
                : quote.changePercent;
            return {
                quote,
                periodReturnPct,
                series: normalizedSeries,
            };
        }));
        res.json({
            range,
            items: items.filter(Boolean),
        });
    }
    catch (err) {
        console.error('[Stocks Compare Error]', err);
        res.status(500).json({ error: 'Failed to compare stocks.' });
    }
});
router.get('/:symbol/history', async (req, res) => {
    try {
        const symbol = decodeURIComponent(String(req.params.symbol));
        const rangeParam = String(req.query.range || '1M').toUpperCase();
        const range = VALID_RANGES.includes(rangeParam) ? rangeParam : '1M';
        const history = await getStockHistory(symbol, range);
        if (!history) {
            res.status(404).json({ error: `Historical data not found for ${symbol}.` });
            return;
        }
        res.json({
            symbol: symbol.toUpperCase(),
            range,
            ...history,
        });
    }
    catch (err) {
        console.error('[Stock History Error]', err);
        res.status(500).json({ error: 'Failed to fetch historical chart data.' });
    }
});
router.get('/:symbol', async (req, res) => {
    try {
        const symbol = decodeURIComponent(String(req.params.symbol));
        const quote = await getStockQuote(symbol);
        if (!quote) {
            res.status(404).json({ error: `Stock '${symbol}' not found.` });
            return;
        }
        res.json({ stock: quote });
    }
    catch (err) {
        console.error('[Stock Detail Error]', err);
        res.status(500).json({ error: 'Failed to fetch stock details.' });
    }
});
export default router;
