import { ArrowDown, ArrowUp, ArrowUpDown, BookmarkPlus, GitCompare } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { StockQuote } from '../types/market';
import {
  formatINR,
  formatMarketCapINR,
  formatSignedPercent,
  formatVolume,
} from '../utils/formatters';
import { MiniSparkline } from './MiniSparkline';

export type SortField = 'price' | 'changePercent' | 'volume' | 'marketCap' | 'name';

interface StockTableProps {
  stocks: StockQuote[];
  sortField?: SortField;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: SortField) => void;
  onAddWatchlist?: (stock: StockQuote) => void;
  selectedForCompare?: string[];
  onToggleCompare?: (symbol: string) => void;
}

export function StockTable({
  stocks,
  sortField,
  sortOrder,
  onSort,
  onAddWatchlist,
  selectedForCompare,
  onToggleCompare,
}: StockTableProps) {
  const renderSortIcon = (field: SortField) => {
    if (!onSort) return null;
    if (sortField !== field) return <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />;
    return sortOrder === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-emerald-500" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-emerald-500" />
    );
  };

  const SortButton = ({ field, label }: { field: SortField; label: string }) =>
    onSort ? (
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition-colors"
      >
        <span>{label}</span>
        {renderSortIcon(field)}
      </button>
    ) : (
      <span>{label}</span>
    );

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {onToggleCompare && <th className="py-3.5 pl-4 pr-2 w-10">Cmp</th>}
            <th className="py-3.5 px-4">
              <SortButton field="name" label="Symbol / Company" />
            </th>
            <th className="py-3.5 px-4 hidden md:table-cell">Trend</th>
            <th className="py-3.5 px-4 text-right">
              <SortButton field="price" label="Price (₹)" />
            </th>
            <th className="py-3.5 px-4 text-right">
              <SortButton field="changePercent" label="Change %" />
            </th>
            <th className="py-3.5 px-4 text-right hidden sm:table-cell">
              <SortButton field="volume" label="Volume" />
            </th>
            <th className="py-3.5 px-4 text-right hidden lg:table-cell">
              <SortButton field="marketCap" label="Market Cap" />
            </th>
            <th className="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
          {stocks.map((s) => {
            const isPositive = s.changePercent >= 0;
            const isSelected = selectedForCompare?.includes(s.symbol);
            return (
              <tr
                key={s.symbol}
                className="group hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
              >
                {onToggleCompare && (
                  <td className="py-3.5 pl-4 pr-2">
                    <input
                      type="checkbox"
                      checked={Boolean(isSelected)}
                      onChange={() => onToggleCompare(s.symbol)}
                      aria-label={`Select ${s.ticker} for comparison`}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                  </td>
                )}
                <td className="py-3.5 px-4">
                  <Link
                    to={`/stock/${encodeURIComponent(s.symbol)}`}
                    className="block group-hover:text-emerald-500 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white group-hover:text-emerald-500">
                        {s.ticker}
                      </span>
                      <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                        {s.exchange}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
                      {s.companyName}
                    </div>
                  </Link>
                </td>
                <td className="py-3.5 px-4 hidden md:table-cell">
                  <MiniSparkline
                    values={s.sparkline || [s.previousClose, s.price]}
                    positive={isPositive}
                    width={88}
                    height={28}
                  />
                </td>
                <td className="py-3.5 px-4 text-right font-mono-nums font-semibold text-slate-900 dark:text-white">
                  {formatINR(s.price)}
                </td>
                <td className="py-3.5 px-4 text-right font-mono-nums">
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ${
                      isPositive
                        ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                        : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatSignedPercent(s.changePercent)}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right font-mono-nums text-slate-600 dark:text-slate-300 hidden sm:table-cell">
                  {formatVolume(s.volume)}
                </td>
                <td className="py-3.5 px-4 text-right font-mono-nums text-slate-600 dark:text-slate-300 hidden lg:table-cell">
                  {formatMarketCapINR(s.marketCap)}
                </td>
                <td className="py-3.5 px-4 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    {onAddWatchlist && (
                      <button
                        type="button"
                        onClick={() => onAddWatchlist(s)}
                        title="Add to Watchlist"
                        className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 hover:border-emerald-500/50 hover:text-emerald-500 transition-colors"
                      >
                        <BookmarkPlus className="h-4 w-4" />
                      </button>
                    )}
                    <Link
                      to={`/compare?symbols=${encodeURIComponent(s.symbol)},RELIANCE.NS`}
                      title="Compare"
                      className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 hover:border-sky-500/50 hover:text-sky-500 transition-colors"
                    >
                      <GitCompare className="h-4 w-4" />
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
