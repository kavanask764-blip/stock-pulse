import Parser from 'rss-parser';
import { env } from '../config/env.js';
import type { NewsArticle } from '../types/market.js';

const parser = new Parser({ timeout: 4500 });

interface NewsCache {
  articles: NewsArticle[];
  expiresAt: number;
  isDemo: boolean;
}

let cache: NewsCache | null = null;

const RSS_FEEDS: Array<{
  url: string;
  source: string;
  category: NewsArticle['category'];
}> = [
  {
    url: 'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms',
    source: 'The Economic Times Markets',
    category: 'markets',
  },
  {
    url: 'https://www.livemint.com/rss/markets',
    source: 'LiveMint Markets',
    category: 'nse-bse',
  },
  {
    url: 'https://www.moneycontrol.com/rss/marketreports.xml',
    source: 'Moneycontrol',
    category: 'nse-bse',
  },
  {
    url: 'https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms',
    source: 'ET Economy',
    category: 'economy',
  },
];

const DEMO_FALLBACK_NEWS: NewsArticle[] = [
  {
    id: 'demo-1',
    title: '[Demo Feed] NIFTY 50 & SENSEX Consolidate Near Record Territory Amid Banking Gains',
    summary:
      'Sample market briefing shown while offline or when RSS feeds are unreachable. Private banking and energy heavyweights led market breadth on NSE and BSE.',
    source: 'StockPulse Demo Wire',
    category: 'markets',
    url: 'https://www.nseindia.com',
    publishedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    isDemo: true,
  },
  {
    id: 'demo-2',
    title: '[Demo Feed] NSE Announces Revised Weekly Derivative Expiry & Surveillance Guidelines',
    summary:
      'Sample exchange update highlighting institutional liquidity improvements and margin framework adjustments across NIFTY and BANK NIFTY contracts.',
    source: 'StockPulse Demo Wire',
    category: 'nse-bse',
    url: 'https://www.nseindia.com',
    publishedAt: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
    isDemo: true,
  },
  {
    id: 'demo-3',
    title: '[Demo Feed] Reliance Industries & Bharti Airtel Lead Large-Cap Institutional Flows',
    summary:
      'Sample corporate update: Domestic institutional investors maintained steady inflows in telecom, energy, and infrastructure counters on BSE.',
    source: 'StockPulse Demo Wire',
    category: 'corporate',
    url: 'https://www.bseindia.com',
    publishedAt: new Date(Date.now() - 95 * 60 * 1000).toISOString(),
    isDemo: true,
  },
  {
    id: 'demo-4',
    title: '[Demo Feed] RBI Monetary Policy Stance Supports Bond Yields and PSU Banking Stocks',
    summary:
      'Sample macroeconomic summary: Stable inflation trajectory and healthy credit growth outlook underpin domestic financial markets.',
    source: 'StockPulse Demo Wire',
    category: 'economy',
    url: 'https://www.rbi.org.in',
    publishedAt: new Date(Date.now() - 140 * 60 * 1000).toISOString(),
    isDemo: true,
  },
  {
    id: 'demo-5',
    title: '[Demo Feed] Indian IT Exporters Track US Treasury Yields Ahead of Q3 Deal Pipeline Review',
    summary:
      'Sample sector note covering TCS, Infosys, HCLTech, and Wipro digital transformation order books.',
    source: 'StockPulse Demo Wire',
    category: 'corporate',
    url: 'https://www.bseindia.com',
    publishedAt: new Date(Date.now() - 210 * 60 * 1000).toISOString(),
    isDemo: true,
  },
];

function inferCategory(title: string, fallback: NewsArticle['category']): NewsArticle['category'] {
  const lower = title.toLowerCase();
  if (lower.includes('nse') || lower.includes('bse') || lower.includes('sebi') || lower.includes('sensex') || lower.includes('nifty')) {
    return 'nse-bse';
  }
  if (lower.includes('rbi') || lower.includes('gdp') || lower.includes('inflation') || lower.includes('rupee') || lower.includes('fiscal')) {
    return 'economy';
  }
  if (lower.includes('q1') || lower.includes('q2') || lower.includes('q3') || lower.includes('q4') || lower.includes('dividend') || lower.includes('reliance') || lower.includes('tcs') || lower.includes('hdfc') || lower.includes('infosys')) {
    return 'corporate';
  }
  return fallback;
}

export async function getMarketNews(category?: string): Promise<{
  articles: NewsArticle[];
  isDemo: boolean;
  source: string;
}> {
  if (cache && cache.expiresAt > Date.now()) {
    const filtered =
      category && category !== 'all'
        ? cache.articles.filter((a) => a.category === category)
        : cache.articles;
    return {
      articles: filtered,
      isDemo: cache.isDemo,
      source: cache.isDemo ? 'StockPulse Demo News Feed' : 'Indian Financial RSS Feeds',
    };
  }

  let articles: NewsArticle[] = [];
  let isDemo = false;

  if (env.marketDataMode !== 'demo') {
    const settled = await Promise.allSettled(
      RSS_FEEDS.map(async (feed) => {
        const parsed = await parser.parseURL(feed.url);
        return (parsed.items || []).slice(0, 8).map((item, idx) => ({
          id: `${feed.source}-${idx}-${item.guid || item.link || item.title}`,
          title: (item.title || 'Market Update').trim(),
          summary: (item.contentSnippet || item.content || item.title || '')
            .replace(/<[^>]*>/g, '')
            .trim()
            .slice(0, 260),
          source: feed.source,
          category: inferCategory(item.title || '', feed.category),
          url: item.link || 'https://www.nseindia.com',
          publishedAt: item.isoDate || item.pubDate || new Date().toISOString(),
          isDemo: false,
        }));
      })
    );

    for (const res of settled) {
      if (res.status === 'fulfilled') {
        articles.push(...res.value);
      }
    }

    articles.sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
    articles = articles.slice(0, 28);
  }

  if (articles.length === 0) {
    articles = DEMO_FALLBACK_NEWS;
    isDemo = true;
  }

  cache = {
    articles,
    isDemo,
    expiresAt: Date.now() + 5 * 60 * 1000,
  };

  const filtered =
    category && category !== 'all' ? articles.filter((a) => a.category === category) : articles;

  return {
    articles: filtered,
    isDemo,
    source: isDemo ? 'StockPulse Demo News Feed (Offline/Demo)' : 'Indian Financial RSS Feeds',
  };
}
