export type Exchange = 'NSE' | 'BSE';
export type DataMode = 'LIVE' | 'DELAYED' | 'DEMO';
export type MarketStatus = 'OPEN' | 'CLOSED' | 'PRE_OPEN';
export type ChartRange = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y' | '5Y';
export type AlertType = 'PRICE_ABOVE' | 'PRICE_BELOW' | 'PCT_UP' | 'PCT_DOWN';

export interface CandlePoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StockQuote {
  symbol: string;
  ticker: string;
  companyName: string;
  exchange: Exchange;
  sector: string;
  price: number;
  previousClose: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  week52High: number;
  week52Low: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number | null;
  peRatio: number | null;
  currency: 'INR';
  dataMode: DataMode;
  source: string;
  marketStatus: MarketStatus;
  lastUpdated: string;
  sparkline?: number[];
}

export interface MarketIndex {
  id: string;
  symbol: string;
  name: string;
  exchange: Exchange;
  value: number;
  previousClose: number;
  change: number;
  changePercent: number;
  marketStatus: MarketStatus;
  dataMode: DataMode;
  source: string;
  lastUpdated: string;
  sparkline: { time: number; value: number }[];
}

export interface MarketSummary {
  advancing: number;
  declining: number;
  unchanged: number;
  totalTracked: number;
  advanceDeclineRatio: number;
  sentiment: 'Bullish' | 'Neutral' | 'Bearish';
  sentimentScore: number;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  source: string;
  category: 'markets' | 'nse-bse' | 'economy' | 'corporate';
  url: string;
  publishedAt: string;
  isDemo: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  preferences: {
    theme: 'dark' | 'light';
    defaultExchange: Exchange;
  };
  createdAt: string;
}

export interface WatchlistItem {
  symbol: string;
  exchange: Exchange;
  companyName: string;
  addedAt: string;
  quote?: StockQuote | null;
}

export interface Watchlist {
  id: string;
  userId: string;
  name: string;
  items: WatchlistItem[];
  createdAt: string;
  updatedAt: string;
}

export interface PriceAlert {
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
  currentPrice?: number | null;
  currentChangePercent?: number | null;
}
