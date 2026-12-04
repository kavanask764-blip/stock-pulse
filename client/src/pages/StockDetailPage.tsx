import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BellPlus,
  BookmarkPlus,
  CandlestickChart,
  Check,
  GitCompare,
  LineChart,
} from 'lucide-react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useMarketStream } from '../context/MarketStreamContext';
import type {
  AlertType,
  CandlePoint,
  ChartRange,
  DataMode,
  StockQuote,
  Watchlist,
} from '../types/market';
import {
  formatINR,
  formatISTTime,
  formatMarketCapINR,
  formatSignedPercent,
  formatSignedPoints,
  formatVolume,
} from '../utils/formatters';
import { StockChart } from '../components/StockChart';
import { DataFeedBadge, MarketStatusBadge } from '../components/DataFeedBadge';

const RANGES: ChartRange[] = ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y'];

export function StockDetailPage() {
  const { symbol } = useParams<{ symbol: string }>();
  const decodedSymbol = decodeURIComponent(symbol || 'RELIANCE.NS');
  const navigate = useNavigate();
  const { user } = useAuth();
  const { liveQuotes } = useMarketStream();

  const [stock, setStock] = useState<StockQuote | null>(null);
  const [candles, setCandles] = useState<CandlePoint[]>([]);
  const [range, setRange] = useState<ChartRange>('1M');
  const [chartType, setChartType] = useState<'candlestick' | 'line'>('candlestick');
  const [historyMode, setHistoryMode] = useState<DataMode>('DEMO');
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);

  const [watchlists, setWatchlists] = useState<Watchlist[]>([]);
  const [selectedWatchlistId, setSelectedWatchlistId] = useState<string>('');
  const [watchlistAdded, setWatchlistAdded] = useState(false);

  const [alertType, setAlertType] = useState<AlertType>('PRICE_ABOVE');
  const [alertTarget, setAlertTarget] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    apiFetch<{ stock: StockQuote }>(`/api/stocks/${encodeURIComponent(decodedSymbol)}`)
      .then((res) => {
        if (!mounted) return;
        setStock(res.stock);
        setAlertTarget(String(Math.round(res.stock.price * 1.03)));
      })
      .catch(() => {
        if (mounted) setStock(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [decodedSymbol]);

  useEffect(() => {
    let mounted = true;
    setChartLoading(true);
    apiFetch<{ candles: CandlePoint[]; dataMode: DataMode }>(
      `/api/stocks/${encodeURIComponent(decodedSymbol)}/history?range=${range}`
    )
      .then((res) => {
        if (!mounted) return;
        setCandles(res.candles);
        setHistoryMode(res.dataMode);
      })
      .catch(() => {
        if (mounted) setCandles([]);
      })
      .finally(() => {
        if (mounted) setChartLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [decodedSymbol, range]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ watchlists: Watchlist[] }>('/api/watchlist')
      .then((res) => {
        setWatchlists(res.watchlists);
        if (res.watchlists[0]) setSelectedWatchlistId(res.watchlists[0].id);
      })
      .catch(() => {});
  }, [user]);

  const activeStock = (stock && liveQuotes[stock.symbol]) || stock;

  const handleAddWatchlist = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!activeStock) return;
    try {
      await apiFetch('/api/watchlist', {
        method: 'POST',
        body: JSON.stringify({
          symbol: activeStock.symbol,
          watchlistId: selectedWatchlistId || undefined,
        }),
      });
      setWatchlistAdded(true);
      setFeedback(`Added ${activeStock.ticker} to watchlist.`);
      window.setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to add to watchlist');
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!activeStock) return;
    try {
      await apiFetch('/api/alerts', {
        method: 'POST',
        body: JSON.stringify({
          symbol: activeStock.symbol,
          alertType,
          targetValue: Number(alertTarget),
        }),
      });
      setFeedback(`Price alert created for ${activeStock.ticker}.`);
      window.setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to create alert');
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800/60" />;
  }

  if (!activeStock) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center">
        <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
          Stock &ldquo;{decodedSymbol}&rdquo; was not found.
        </p>
        <Link to="/nse" className="mt-3 inline-block text-sm font-semibold text-emerald-500">
          Browse NSE Stocks &rarr;
        </Link>
      </div>
    );
  }

  const isUp = activeStock.change >= 0;
  const daySpan = Math.max(0.01, activeStock.dayHigh - activeStock.dayLow);
  const dayPosPct = Math.min(
    100,
    Math.max(0, ((activeStock.price - activeStock.dayLow) / daySpan) * 100)
  );
  const w52Span = Math.max(0.01, activeStock.week52High - activeStock.week52Low);
  const w52PosPct = Math.min(
    100,
    Math.max(0, ((activeStock.price - activeStock.week52Low) / w52Span) * 100)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to={activeStock.exchange === 'BSE' ? '/bse' : '/nse'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {activeStock.exchange} Market
        </Link>
        <div className="flex items-center gap-2">
          <MarketStatusBadge status={activeStock.marketStatus} />
          <DataFeedBadge mode={activeStock.dataMode} source={activeStock.source} />
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
          {feedback}
        </div>
      )}

      {/* Header Quote Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {activeStock.companyName}
              </h1>
              <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                {activeStock.symbol}
              </span>
              <span className="rounded-lg bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {activeStock.sector}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-extrabold font-mono-nums text-slate-900 dark:text-white">
                {formatINR(activeStock.price)}
              </span>
              <span
                className={`text-base font-bold font-mono-nums ${
                  isUp ? 'text-emerald-500' : 'text-rose-500'
                }`}
              >
                {formatSignedPoints(activeStock.change)} ({formatSignedPercent(activeStock.changePercent)})
              </span>
              <span className="text-xs text-slate-400 font-mono-nums">
                Updated {formatISTTime(activeStock.lastUpdated)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {watchlists.length > 1 && (
              <select
                value={selectedWatchlistId}
                onChange={(e) => setSelectedWatchlistId(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
              >
                {watchlists.map((wl) => (
                  <option key={wl.id} value={wl.id}>
                    {wl.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={handleAddWatchlist}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
            >
              {watchlistAdded ? <Check className="h-4 w-4" /> : <BookmarkPlus className="h-4 w-4" />}
              {watchlistAdded ? 'In Watchlist' : 'Add to Watchlist'}
            </button>
            <Link
              to={`/compare?symbols=${encodeURIComponent(activeStock.symbol)},TCS.NS`}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <GitCompare className="h-4 w-4" />
              Compare
            </Link>
          </div>
        </div>
      </div>

      {/* Main Chart + Quick Alert Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <div className="xl:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${
                    range === r
                      ? 'bg-white dark:bg-slate-800 text-emerald-500 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <DataFeedBadge mode={historyMode} compact />
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => setChartType('candlestick')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold ${
                    chartType === 'candlestick'
                      ? 'bg-white dark:bg-slate-800 text-emerald-500 shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  <CandlestickChart className="h-3.5 w-3.5" />
                  Candles
                </button>
                <button
                  type="button"
                  onClick={() => setChartType('line')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold ${
                    chartType === 'line'
                      ? 'bg-white dark:bg-slate-800 text-emerald-500 shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  <LineChart className="h-3.5 w-3.5" />
                  Line
                </button>
              </div>
            </div>
          </div>

          {chartLoading ? (
            <div className="h-[420px] animate-pulse rounded-xl bg-slate-100 dark:bg-slate-900" />
          ) : (
            <StockChart candles={candles} chartType={chartType} height={420} />
          )}
        </div>

        {/* Fundamentals & Quick Price Alert */}
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Key Market Statistics
            </h2>

            {/* Day Range Bar */}
            <div>
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 font-mono-nums mb-1">
                <span>Day Low: {formatINR(activeStock.dayLow)}</span>
                <span>Day High: {formatINR(activeStock.dayHigh)}</span>
              </div>
              <div className="relative h-2 rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="absolute top-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900"
                  style={{ left: `calc(${dayPosPct}% - 7px)` }}
                />
              </div>
            </div>

            {/* 52W Range Bar */}
            <div>
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 font-mono-nums mb-1">
                <span>52W Low: {formatINR(activeStock.week52Low)}</span>
                <span>52W High: {formatINR(activeStock.week52High)}</span>
              </div>
              <div className="relative h-2 rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="absolute top-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full bg-sky-500 border-2 border-white dark:border-slate-900"
                  style={{ left: `calc(${w52PosPct}% - 7px)` }}
                />
              </div>
            </div>

            <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <StatRow label="Open Price" value={formatINR(activeStock.open)} />
              <StatRow label="Previous Close" value={formatINR(activeStock.previousClose)} />
              <StatRow label="Trading Volume" value={formatVolume(activeStock.volume)} />
              <StatRow label="Market Cap" value={formatMarketCapINR(activeStock.marketCap)} />
              <StatRow
                label="P/E Ratio"
                value={activeStock.peRatio != null ? activeStock.peRatio.toFixed(2) : 'N/A'}
              />
            </dl>
          </div>

          <form
            onSubmit={handleCreateAlert}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm space-y-3"
          >
            <div className="flex items-center gap-2">
              <BellPlus className="h-4 w-4 text-emerald-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Set Price Alert
              </h2>
            </div>

            <select
              value={alertType}
              onChange={(e) => setAlertType(e.target.value as AlertType)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="PRICE_ABOVE">Price rises above (₹)</option>
              <option value="PRICE_BELOW">Price falls below (₹)</option>
              <option value="PCT_UP">Percentage increase (%)</option>
              <option value="PCT_DOWN">Percentage decrease (%)</option>
            </select>

            <input
              type="number"
              step="0.01"
              required
              value={alertTarget}
              onChange={(e) => setAlertTarget(e.target.value)}
              placeholder={alertType.startsWith('PCT') ? 'e.g. 2.5' : 'e.g. 1500'}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-nums"
            />

            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 dark:bg-emerald-600 py-2 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
            >
              {user ? 'Create Alert' : 'Sign in to Set Alert'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2">
      <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="font-mono-nums font-semibold text-slate-900 dark:text-white">{value}</dd>
    </div>
  );
}
