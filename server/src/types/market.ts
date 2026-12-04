export type Exchange = 'NSE' | 'BSE';
export type DataMode = 'LIVE' | 'DELAYED' | 'DEMO';
export type MarketStatus = 'OPEN' | 'CLOSED' | 'PRE_OPEN';
export type ChartRange = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y' | '5Y';
export type AlertType = 'PRICE_ABOVE' | 'PRICE_BELOW' | 'PCT_UP' | 'PCT_DOWN';

export interface CandlePoint {
  time: number; // Unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StockQuote {
  symbol: string;       // e.g. RELIANCE.NS or RELIANCE.BO
  ticker: string;       // e.g. RELIANCE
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
  marketCap: number | null; // in INR
  peRatio: number | null;
  currency: 'INR';
  dataMode: DataMode;
  source: string;
  marketStatus: MarketStatus;
  lastUpdated: string; // ISO string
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
  sentimentScore: number; // 0 to 100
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
