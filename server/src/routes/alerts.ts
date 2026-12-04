import { Router, type Response } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { storage } from '../services/storageService.js';
import { getStockQuote } from '../services/marketDataService.js';
import { findStockDefinition } from '../data/indianStocks.js';
import type { AlertType } from '../types/market.js';

const router = Router();
const VALID_TYPES: AlertType[] = ['PRICE_ABOVE', 'PRICE_BELOW', 'PCT_UP', 'PCT_DOWN'];

router.use(requireAuth);

router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const alerts = await storage.getAlerts(req.user!.userId);
    const enriched = await Promise.all(
      alerts.map(async (a) => {
        const quote = await getStockQuote(a.symbol);
        return {
          ...a,
          currentPrice: quote?.price ?? null,
          currentChangePercent: quote?.changePercent ?? null,
        };
      })
    );
    res.json({ alerts: enriched });
  } catch (err) {
    console.error('[Alerts GET Error]', err);
    res.status(500).json({ error: 'Failed to fetch price alerts.' });
  }
});

router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { symbol, alertType, targetValue } = req.body as {
      symbol?: string;
      alertType?: AlertType;
      targetValue?: number;
    };

    if (!symbol) {
      res.status(400).json({ error: 'Stock symbol is required.' });
      return;
    }
    if (!alertType || !VALID_TYPES.includes(alertType)) {
      res.status(400).json({ error: 'Invalid alert type.' });
      return;
    }
    const numericTarget = Number(targetValue);
    if (!Number.isFinite(numericTarget) || numericTarget <= 0) {
      res.status(400).json({ error: 'Target value must be a positive number.' });
      return;
    }

    const def = findStockDefinition(symbol);
    const quote = await getStockQuote(def?.symbol || symbol);
    if (!quote) {
      res.status(404).json({ error: `Stock '${symbol}' not found.` });
      return;
    }

    const alert = await storage.createAlert({
      userId: req.user!.userId,
      symbol: quote.symbol,
      exchange: quote.exchange,
      companyName: quote.companyName,
      alertType,
      targetValue: numericTarget,
      baselinePrice: quote.price,
    });

    res.status(201).json({ alert });
  } catch (err) {
    console.error('[Alerts POST Error]', err);
    res.status(500).json({ error: 'Failed to create alert.' });
  }
});

router.patch('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { isActive, acknowledged } = req.body as {
      isActive?: boolean;
      acknowledged?: boolean;
    };
    const updated = await storage.updateAlert(req.user!.userId, id, {
      isActive,
      acknowledged,
    });
    if (!updated) {
      res.status(404).json({ error: 'Alert not found.' });
      return;
    }
    res.json({ alert: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update alert.' });
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = await storage.deleteAlert(req.user!.userId, String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Alert not found.' });
      return;
    }
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete alert.' });
  }
});

export default router;
