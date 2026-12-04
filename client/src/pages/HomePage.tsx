import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Flame,
  Newspaper,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { apiFetch } from '../services/api';
import { useMarketStream } from '../context/MarketStreamContext';
import type {
  MarketIndex,
  MarketStatus,
  MarketSummary,
  NewsArticle,
  StockQuote,
} from '../types/market';
import {
  formatINR,
  formatNumber,
  formatRelativeTime,
  formatSignedPercent,
  formatSignedPoints,
  formatVolume,
} from '../utils/formatters';
import { DataFeedBadge, MarketStatusBadge } from '../components/DataFeedBadge';
import { MiniSparkline } from '../components/MiniSparkline';

interface OverviewResponse {
  indices: MarketIndex[];
  summary: MarketSummary;
  gainers: StockQuote[];
  losers: StockQuote[];
  active: StockQuote[];
  marketStatus: MarketStatus;
  dataMode: 'LIVE' | 'DELAYED' | 'DEMO';
  source: string;
  timestamp: string;
}

export function HomePage() {
  const { liveIndices, liveQuotes } = useMarketStream();
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [ov, nw] = await Promise.all([
          apiFetch<OverviewResponse>('/api/market/overview'),
          apiFetch<{ articles: NewsArticle[] }>('/api/news'),
        ]);
        if (!mounted) return;
        setOverview(ov);
        setNews(nw.articles.slice(0, 6));
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'Failed to load market overview');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  // Merge initial API response with real-time WebSocket ticks
  const indices = useMemo(() => {
    if (!overview) return [];
    return overview.indices.map((idx) => liveIndices[idx.symbol] || idx);
  }, [overview, liveIndices]);

  const mergeQuotes = (list: StockQuote[]) =>
    list.map((q) => liveQuotes[q.symbol] || q);

  const gainers = useMemo(() => (overview ? mergeQuotes(overview.gainers) : []), [overview, liveQuotes]);
  const losers = useMemo(() => (overview ? mergeQuotes(overview.losers) : []), [overview, liveQuotes]);
  const active = useMemo(() => (overview ? mergeQuotes(overview.active) : []), [overview, liveQuotes]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
        <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
        <p className="text-sm font-semibold text-rose-500">{error || 'Market data unavailable'}</p>
      </div>
    );
  }

  const { summary } = overview;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Indian Market Pulse
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time intelligence across National Stock Exchange (NSE) &amp; Bombay Stock Exchange (BSE)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MarketStatusBadge status={overview.marketStatus} />
          <DataFeedBadge mode={overview.dataMode} source={overview.source} />
        </div>
      </div>

      {/* 1. Market Overview: NIFTY 50, SENSEX, BANK NIFTY, NIFTY IT */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {indices.map((idx, i) => {
          const isUp = idx.change >= 0;
          return (
            <motion.div
              key={idx.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.05 }}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {idx.name}
                    </span>
                    <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                      {idx.exchange}
                    </span>
                  </div>
                  <div className="mt-2 text-2xl font-bold font-mono-nums text-slate-900 dark:text-white">
                    {formatNumber(idx.value)}
                  </div>
                </div>
                <MiniSparkline
                  values={idx.sparkline.map((p) => p.value)}
                  positive={isUp}
                  width={96}
                  height={42}
                />
              </div>

              <div className="mt-3 flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <div
                  className={`inline-flex items-center gap-1 text-xs font-mono-nums font-semibold ${
                    isUp ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {isUp ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                  <span>{formatSignedPoints(idx.change)}</span>
                  <span>({formatSignedPercent(idx.changePercent)})</span>
                </div>
                <span className="text-[11px] font-medium text-slate-400">
                  {idx.marketStatus}
                </span>
              </div>
            </motion.div>
          );
        })}
      </section>

      {/* 2. Market Summary & Breadth */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Market Breadth &amp; Sentiment
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tracked NSE benchmark constituents ({summary.totalTracked} stocks)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 max-w-2xl">
            <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/20 px-3.5 py-2">
              <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                Advancing
              </div>
              <div className="text-lg font-bold font-mono-nums text-emerald-600 dark:text-emerald-400">
                {summary.advancing}
              </div>
            </div>
            <div className="rounded-xl bg-rose-500/8 border border-rose-500/20 px-3.5 py-2">
              <div className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                Declining
              </div>
              <div className="text-lg font-bold font-mono-nums text-rose-600 dark:text-rose-400">
                {summary.declining}
              </div>
            </div>
            <div className="rounded-xl bg-slate-500/8 border border-slate-500/20 px-3.5 py-2">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Unchanged
              </div>
              <div className="text-lg font-bold font-mono-nums text-slate-700 dark:text-slate-200">
                {summary.unchanged}
              </div>
            </div>
            <div className="rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3.5 py-2">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Sentiment
              </div>
              <div
                className={`text-lg font-bold ${
                  summary.sentiment === 'Bullish'
                    ? 'text-emerald-500'
                    : summary.sentiment === 'Bearish'
                    ? 'text-rose-500'
                    : 'text-amber-500'
                }`}
              >
                {summary.sentiment}
              </div>
            </div>
          </div>
        </div>

        {/* Advance / Decline visual progress bar */}
        <div className="mt-4">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="bg-emerald-500 transition-all duration-500"
              style={{ width: `${(summary.advancing / Math.max(1, summary.totalTracked)) * 100}%` }}
            />
            <div
              className="bg-slate-400 transition-all duration-500"
              style={{ width: `${(summary.unchanged / Math.max(1, summary.totalTracked)) * 100}%` }}
            />
            <div
              className="bg-rose-500 transition-all duration-500"
              style={{ width: `${(summary.declining / Math.max(1, summary.totalTracked)) * 100}%` }}
            />
          </div>
        </div>
      </section>

      {/* 3. Top Gainers, Top Losers, Most Active */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <MoverCard
          title="Top Gainers"
          icon={<TrendingUp className="h-4 w-4 text-emerald-500" />}
          stocks={gainers}
          mode="change"
          linkTo="/nse?sort=changePercent&order=desc"
        />
        <MoverCard
          title="Top Losers"
          icon={<TrendingDown className="h-4 w-4 text-rose-500" />}
          stocks={losers}
          mode="change"
          linkTo="/nse?sort=changePercent&order=asc"
        />
        <MoverCard
          title="Most Active by Volume"
          icon={<Flame className="h-4 w-4 text-amber-500" />}
          stocks={active}
          mode="volume"
          linkTo="/nse?sort=volume&order=desc"
        />
      </section>

      {/* 4. Market News */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <Newspaper className="h-5 w-5 text-emerald-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Latest Financial &amp; Market News
            </h2>
          </div>
          <Link
            to="/news"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500 hover:underline"
          >
            All Market News <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {news.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col justify-between rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 hover:border-emerald-500/40 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <span className="uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold">
                    {item.source}
                  </span>
                  <span>{formatRelativeTime(item.publishedAt)}</span>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white group-hover:text-emerald-500 line-clamp-2">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                  {item.summary}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="rounded bg-slate-200/70 dark:bg-slate-800 px-2 py-0.5 capitalize text-slate-600 dark:text-slate-300">
                  {item.category}
                </span>
                <span className="text-emerald-500 font-medium">Read &rarr;</span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Quick Market Navigation */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          to="/nse"
          className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-emerald-500/10 to-transparent p-5 hover:border-emerald-500/40 transition-colors"
        >
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Explore NSE Equity Market
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Screen NIFTY constituents, filter by sector, and sort by volume &amp; market cap.
            </p>
          </div>
          <Activity className="h-6 w-6 text-emerald-500 shrink-0" />
        </Link>
        <Link
          to="/bse"
          className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-sky-500/10 to-transparent p-5 hover:border-sky-500/40 transition-colors"
        >
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Explore BSE Listed Companies
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Track SENSEX heavyweights, inspect price action, and compare stocks side-by-side.
            </p>
          </div>
          <Activity className="h-6 w-6 text-sky-500 shrink-0" />
        </Link>
      </section>
    </div>
  );
}

function MoverCard({
  title,
  icon,
  stocks,
  mode,
  linkTo,
}: {
  title: string;
  icon: React.ReactNode;
  stocks: StockQuote[];
  mode: 'change' | 'volume';
  linkTo: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
        </div>
        <Link to={linkTo} className="text-xs font-semibold text-emerald-500 hover:underline">
          View all
        </Link>
      </div>
      <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
        {stocks.map((s) => {
          const isUp = s.changePercent >= 0;
          return (
            <Link
              key={s.symbol}
              to={`/stock/${encodeURIComponent(s.symbol)}`}
              className="flex items-center justify-between py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg transition-colors"
            >
              <div className="min-w-0 pr-2">
                <div className="font-semibold text-sm text-slate-900 dark:text-white">
                  {s.ticker}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                  {s.companyName}
                </div>
              </div>
              <div className="text-right font-mono-nums shrink-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {formatINR(s.price)}
                </div>
                {mode === 'volume' ? (
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Vol {formatVolume(s.volume)}
                  </div>
                ) : (
                  <div
                    className={`text-xs font-semibold ${
                      isUp ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {formatSignedPercent(s.changePercent)}
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
