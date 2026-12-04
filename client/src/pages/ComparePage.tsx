import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { GitCompare, Plus, X } from 'lucide-react';
import { apiFetch } from '../services/api';
import type { ChartRange, StockQuote } from '../types/market';
import {
  formatINR,
  formatMarketCapINR,
  formatSignedPercent,
  formatVolume,
} from '../utils/formatters';
import { ComparisonChart } from '../components/ComparisonChart';

interface CompareItem {
  quote: StockQuote;
  periodReturnPct: number;
  series: { time: number; close: number; returnPct: number }[];
}

const RANGES: ChartRange[] = ['1W', '1M', '3M', '6M', '1Y', '5Y'];

export function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSymbols = (searchParams.get('symbols') || 'RELIANCE.NS,TCS.NS,HDFCBANK.NS')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 4);

  const [symbols, setSymbols] = useState<string[]>(initialSymbols);
  const [allStocks, setAllStocks] = useState<StockQuote[]>([]);
  const [range, setRange] = useState<ChartRange>('3M');
  const [items, setItems] = useState<CompareItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pickerValue, setPickerValue] = useState('');

  useEffect(() => {
    apiFetch<{ stocks: StockQuote[] }>('/api/stocks')
      .then((res) => setAllStocks(res.stocks))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (symbols.length === 0) {
      setItems([]);
      setLoading(false);
      return;
    }
    setSearchParams({ symbols: symbols.join(',') }, { replace: true });
    setLoading(true);
    apiFetch<{ items: CompareItem[] }>(
      `/api/stocks/compare?symbols=${encodeURIComponent(symbols.join(','))}&range=${range}`
    )
      .then((res) => setItems(res.items))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [symbols, range, setSearchParams]);

  const addSymbol = (sym: string) => {
    if (!sym || symbols.includes(sym) || symbols.length >= 4) return;
    setSymbols([...symbols, sym]);
    setPickerValue('');
  };

  const removeSymbol = (sym: string) => {
    if (symbols.length <= 1) return;
    setSymbols(symbols.filter((s) => s !== sym));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <GitCompare className="h-6 w-6 text-emerald-500" />
            Stock Comparison
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Compare up to 4 NSE &amp; BSE companies across normalized returns, valuation, and volume
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={pickerValue}
            onChange={(e) => addSymbol(e.target.value)}
            disabled={symbols.length >= 4}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          >
            <option value="">
              {symbols.length >= 4 ? 'Max 4 stocks selected' : '+ Add company to compare...'}
            </option>
            {allStocks
              .filter((s) => !symbols.includes(s.symbol))
              .map((s) => (
                <option key={s.symbol} value={s.symbol}>
                  {s.ticker} ({s.exchange}) — {s.companyName}
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* Selected Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {symbols.map((sym) => (
          <span
            key={sym}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3 py-1.5 text-xs font-bold"
          >
            <span>{sym}</span>
            {symbols.length > 1 && (
              <button
                type="button"
                onClick={() => removeSymbol(sym)}
                className="text-slate-400 hover:text-rose-500"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </span>
        ))}
        {symbols.length < 4 && (
          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
            <Plus className="h-3.5 w-3.5" /> Select another stock above
          </span>
        )}
      </div>

      {/* Normalized Performance Chart */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Normalized Historical Performance (% Return)
          </h2>
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${
                  range === r
                    ? 'bg-white dark:bg-slate-800 text-emerald-500 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-[380px] animate-pulse rounded-xl bg-slate-100 dark:bg-slate-900" />
        ) : (
          <ComparisonChart
            items={items.map((i) => ({
              symbol: i.quote.symbol,
              ticker: i.quote.ticker,
              series: i.series,
            }))}
          />
        )}
      </div>

      {/* Side-by-Side Metrics Table */}
      {items.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-xs font-semibold text-slate-500">
                <th className="py-3.5 px-4">Metric</th>
                {items.map((item) => (
                  <th key={item.quote.symbol} className="py-3.5 px-4">
                    <Link
                      to={`/stock/${encodeURIComponent(item.quote.symbol)}`}
                      className="font-bold text-slate-900 dark:text-white hover:text-emerald-500"
                    >
                      {item.quote.ticker} ({item.quote.exchange})
                    </Link>
                    <div className="text-[11px] font-normal text-slate-400">
                      {item.quote.companyName}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono-nums">
              <tr>
                <td className="py-3 px-4 font-sans text-slate-500">Current Price</td>
                {items.map((i) => (
                  <td key={i.quote.symbol} className="py-3 px-4 font-bold">
                    {formatINR(i.quote.price)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-sans text-slate-500">Daily Change %</td>
                {items.map((i) => (
                  <td
                    key={i.quote.symbol}
                    className={`py-3 px-4 font-semibold ${
                      i.quote.changePercent >= 0 ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {formatSignedPercent(i.quote.changePercent)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-sans text-slate-500">{range} Return</td>
                {items.map((i) => (
                  <td
                    key={i.quote.symbol}
                    className={`py-3 px-4 font-semibold ${
                      i.periodReturnPct >= 0 ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {formatSignedPercent(i.periodReturnPct)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-sans text-slate-500">Trading Volume</td>
                {items.map((i) => (
                  <td key={i.quote.symbol} className="py-3 px-4">
                    {formatVolume(i.quote.volume)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-sans text-slate-500">Market Cap</td>
                {items.map((i) => (
                  <td key={i.quote.symbol} className="py-3 px-4">
                    {formatMarketCapINR(i.quote.marketCap)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-sans text-slate-500">P/E Ratio</td>
                {items.map((i) => (
                  <td key={i.quote.symbol} className="py-3 px-4">
                    {i.quote.peRatio != null ? i.quote.peRatio.toFixed(2) : 'N/A'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-sans text-slate-500">52W High / Low</td>
                {items.map((i) => (
                  <td key={i.quote.symbol} className="py-3 px-4 text-xs">
                    {formatINR(i.quote.week52High)} / {formatINR(i.quote.week52Low)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
