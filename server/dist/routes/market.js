import { Router } from 'express';
import { calculateMarketSummary, getAllStocks, getIndianMarketStatus, getMarketIndices, getProviderFeedSummary, } from '../services/marketDataService.js';
const router = Router();
function filterAndSortStocks(stocks, query) {
    const q = String(query.q || '').trim().toLowerCase();
    const sector = String(query.sector || '').trim().toLowerCase();
    const sort = String(query.sort || 'marketCap');
    const order = String(query.order || 'desc').toLowerCase() === 'asc' ? 1 : -1;
    let list = stocks;
    if (q) {
        list = list.filter((s) => s.symbol.toLowerCase().includes(q) ||
            s.ticker.toLowerCase().includes(q) ||
            s.companyName.toLowerCase().includes(q) ||
            s.sector.toLowerCase().includes(q));
    }
    if (sector && sector !== 'all') {
        list = list.filter((s) => s.sector.toLowerCase() === sector);
    }
    return [...list].sort((a, b) => {
        switch (sort) {
            case 'price':
                return (a.price - b.price) * order;
            case 'changePercent':
                return (a.changePercent - b.changePercent) * order;
            case 'volume':
                return (a.volume - b.volume) * order;
            case 'name':
                return a.companyName.localeCompare(b.companyName) * order;
            case 'marketCap':
            default:
                return ((a.marketCap || 0) - (b.marketCap || 0)) * order;
        }
    });
}
router.get('/overview', async (_req, res) => {
    try {
        const [indices, nseStocks] = await Promise.all([
            getMarketIndices(),
            getAllStocks('NSE'),
        ]);
        const summary = calculateMarketSummary(nseStocks);
        const feed = getProviderFeedSummary(nseStocks, indices);
        const gainers = [...nseStocks]
            .sort((a, b) => b.changePercent - a.changePercent)
            .slice(0, 5);
        const losers = [...nseStocks]
            .sort((a, b) => a.changePercent - b.changePercent)
            .slice(0, 5);
        const active = [...nseStocks]
            .sort((a, b) => b.volume - a.volume)
            .slice(0, 5);
        res.json({
            indices,
            summary,
            gainers,
            losers,
            active,
            marketStatus: getIndianMarketStatus(),
            dataMode: feed.dataMode,
            source: feed.source,
            timestamp: new Date().toISOString(),
        });
    }
    catch (err) {
        console.error('[Market Overview Error]', err);
        res.status(500).json({ error: 'Unable to fetch market overview.' });
    }
});
async function handleExchangeMarket(exchange, req, res) {
    try {
        const all = await getAllStocks(exchange);
        const filtered = filterAndSortStocks(all, req.query);
        const sectors = Array.from(new Set(all.map((s) => s.sector))).sort();
        const feed = getProviderFeedSummary(all, []);
        res.json({
            exchange,
            stocks: filtered,
            total: filtered.length,
            sectors,
            marketStatus: getIndianMarketStatus(),
            dataMode: feed.dataMode,
            source: feed.source,
            timestamp: new Date().toISOString(),
        });
    }
    catch (err) {
        console.error(`[Market ${exchange} Error]`, err);
        res.status(500).json({ error: `Unable to fetch ${exchange} market data.` });
    }
}
router.get('/nse', (req, res) => handleExchangeMarket('NSE', req, res));
router.get('/bse', (req, res) => handleExchangeMarket('BSE', req, res));
export default router;
