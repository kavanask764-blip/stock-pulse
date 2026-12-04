import { Router, type Request, type Response } from 'express';
import { getMarketNews } from '../services/newsService.js';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const category = req.query.category ? String(req.query.category) : 'all';
    const data = await getMarketNews(category);
    res.json(data);
  } catch (err) {
    console.error('[News Error]', err);
    res.status(500).json({ error: 'Failed to fetch financial news.' });
  }
});

export default router;
