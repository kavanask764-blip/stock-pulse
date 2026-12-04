import { Router, type Response } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { storage } from '../services/storageService.js';
import { getStockQuote } from '../services/marketDataService.js';
import { findStockDefinition } from '../data/indianStocks.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const watchlists = await storage.getWatchlists(req.user!.userId);
    // Enrich each watchlist item with latest stock quote & sparkline
    const enriched = await Promise.all(
      watchlists.map(async (wl) => {
        const itemsWithQuotes = await Promise.all(
          wl.items.map(async (item) => {
            const quote = await getStockQuote(item.symbol);
            return {
              ...item,
              quote,
            };
          })
        );
        return {
          ...wl,
          items: itemsWithQuotes,
        };
      })
    );

    res.json({ watchlists: enriched });
  } catch (err) {
    console.error('[Watchlist GET Error]', err);
    res.status(500).json({ error: 'Failed to load watchlists.' });
  }
});

router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { action, name, watchlistId, symbol } = req.body as {
      action?: 'create_list' | 'add_item';
      name?: string;
      watchlistId?: string;
      symbol?: string;
    };

    if (action === 'create_list' || (name && !symbol)) {
      if (!name || name.trim().length < 1) {
        res.status(400).json({ error: 'Watchlist name is required.' });
        return;
      }
      const created = await storage.createWatchlist(req.user!.userId, name.trim());
      res.status(201).json({ watchlist: created });
      return;
    }

    if (!symbol) {
      res.status(400).json({ error: 'Stock symbol or watchlist name is required.' });
      return;
    }

    const def = findStockDefinition(symbol);
    const quote = def ? null : await getStockQuote(symbol);
    const resolvedSymbol = def?.symbol || quote?.symbol || symbol.trim().toUpperCase();
    const resolvedExchange =
      def?.exchange || quote?.exchange || (resolvedSymbol.endsWith('.BO') ? 'BSE' : 'NSE');
    const resolvedName = def?.companyName || quote?.companyName || resolvedSymbol;

    const updated = await storage.addToWatchlist(req.user!.userId, watchlistId, {
      symbol: resolvedSymbol,
      exchange: resolvedExchange,
      companyName: resolvedName,
    });

    res.status(201).json({ watchlist: updated });
  } catch (err) {
    console.error('[Watchlist POST Error]', err);
    res.status(500).json({ error: 'Failed to update watchlist.' });
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const symbol = req.query.symbol ? String(req.query.symbol) : undefined;
    const result = await storage.removeWatchlistOrItem(req.user!.userId, id, symbol);
    if (!result.deleted) {
      res.status(404).json({ error: 'Watchlist or stock not found.' });
      return;
    }
    res.json({ success: true, watchlist: result.watchlist });
  } catch (err) {
    console.error('[Watchlist DELETE Error]', err);
    res.status(500).json({ error: 'Failed to remove from watchlist.' });
  }
});

export default router;
