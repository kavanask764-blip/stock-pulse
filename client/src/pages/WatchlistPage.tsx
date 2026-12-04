import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, FolderPlus, Plus, Search, Trash2 } from 'lucide-react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useMarketStream } from '../context/MarketStreamContext';
import type { StockQuote, Watchlist } from '../types/market';
import {
  formatINR,
  formatMarketCapINR,
  formatSignedPercent,
  formatVolume,
} from '../utils/formatters';
import { MiniSparkline } from '../components/MiniSparkline';

export function WatchlistPage() {
  const { user } = useAuth();
  const { liveQuotes } = useMarketStream();

  const [watchlists, setWatchlists] = useState<Watchlist[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [newListName, setNewListName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<StockQuote[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadWatchlists = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch<{ watchlists: Watchlist[] }>('/api/watchlist');
      setWatchlists(res.watchlists);
      setActiveId((prev) =>
        res.watchlists.some((w) => w.id === prev) ? prev : res.watchlists[0]?.id || ''
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load watchlists');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadWatchlists();
  }, [loadWatchlists]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiFetch<{ stocks: StockQuote[] }>(
          `/api/stocks?q=${encodeURIComponent(q)}`
        );
        setSearchResults(res.stocks.slice(0, 6));
      } catch {
        setSearchResults([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleCreateWatchlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    try {
      const res = await apiFetch<{ watchlist: Watchlist }>('/api/watchlist', {
        method: 'POST',
        body: JSON.stringify({ action: 'create_list', name: newListName.trim() }),
      });
      setNewListName('');
      await loadWatchlists();
      setActiveId(res.watchlist.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create watchlist');
    }
  };

  const handleAddStock = async (symbol: string) => {
    try {
      await apiFetch('/api/watchlist', {
        method: 'POST',
        body: JSON.stringify({
          action: 'add_item',
          watchlistId: activeId || undefined,
          symbol,
        }),
      });
      setSearchQuery('');
      setSearchResults([]);
      await loadWatchlists();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add stock');
    }
  };

  const handleRemoveStock = async (watchlistId: string, symbol: string) => {
    try {
      await apiFetch(`/api/watchlist/${watchlistId}?symbol=${encodeURIComponent(symbol)}`, {
        method: 'DELETE',
      });
      await loadWatchlists();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove stock');
    }
  };

  const handleDeleteList = async (watchlistId: string) => {
    try {
      await apiFetch(`/api/watchlist/${watchlistId}`, { method: 'DELETE' });
      await loadWatchlists();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete watchlist');
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
          <Bookmark className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Personalised Stock Watchlists
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Sign in or create a free account to build multiple watchlists across NSE and BSE stocks,
          persisted securely in MongoDB.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            to="/login"
            className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Login
          </Link>
          <Link
            to="/register"
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  const activeList = watchlists.find((w) => w.id === activeId) || watchlists[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            My Watchlists
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track multiple NSE &amp; BSE portfolios with real-time price &amp; trend updates
          </p>
        </div>

        <form onSubmit={handleCreateWatchlist} className="flex items-center gap-2">
          <input
            type="text"
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            placeholder="New watchlist name..."
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            <FolderPlus className="h-4 w-4" />
            Create
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-500">
          {error}
        </div>
      )}

      {/* Watchlist Tabs */}
      {watchlists.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {watchlists.map((wl) => (
            <div
              key={wl.id}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${
                wl.id === activeList?.id
                  ? 'border-emerald-500 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300'
              }`}
            >
              <button type="button" onClick={() => setActiveId(wl.id)}>
                {wl.name} ({wl.items.length})
              </button>
              {watchlists.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteList(wl.id)}
                  title="Delete watchlist"
                  className="text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Quick Add Search */}
      <div className="relative max-w-md">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Add stock to current watchlist (e.g. INFY, HDFCBANK)..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] py-2.5 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
        {searchResults.length > 0 && (
          <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-xl z-30 divide-y divide-slate-100 dark:divide-slate-800">
            {searchResults.map((s) => (
              <button
                key={s.symbol}
                type="button"
                onClick={() => handleAddStock(s.symbol)}
                className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <div>
                  <span className="font-semibold text-sm">{s.ticker}</span>{' '}
                  <span className="text-xs text-slate-400">({s.exchange})</span>
                  <div className="text-xs text-slate-500">{s.companyName}</div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                  <Plus className="h-3.5 w-3.5" /> Add
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Watchlist Items */}
      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
      ) : !activeList || activeList.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-[#111827]/60 p-12 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            This watchlist is empty
          </p>
          <p className="text-xs text-slate-500">
            Use the search box above or click &ldquo;Add to Watchlist&rdquo; on any NSE/BSE stock.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Company</th>
                <th className="py-3.5 px-4 hidden md:table-cell">Mini Chart</th>
                <th className="py-3.5 px-4 text-right">Price (₹)</th>
                <th className="py-3.5 px-4 text-right">Change %</th>
                <th className="py-3.5 px-4 text-right hidden sm:table-cell">Volume</th>
                <th className="py-3.5 px-4 text-right hidden lg:table-cell">Market Cap</th>
                <th className="py-3.5 px-4 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
              {activeList.items.map((item) => {
                const quote = liveQuotes[item.symbol] || item.quote;
                const isUp = (quote?.changePercent ?? 0) >= 0;
                return (
                  <tr
                    key={item.symbol}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/stock/${encodeURIComponent(item.symbol)}`}
                        className="font-bold text-slate-900 dark:text-white hover:text-emerald-500"
                      >
                        {quote?.ticker || item.symbol}
                      </Link>
                      <span className="ml-2 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                        {item.exchange}
                      </span>
                      <div className="text-xs text-slate-500 truncate max-w-[210px]">
                        {item.companyName}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 hidden md:table-cell">
                      <MiniSparkline
                        values={quote?.sparkline || [quote?.previousClose || 100, quote?.price || 100]}
                        positive={isUp}
                        width={92}
                        height={30}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-nums font-semibold">
                      {quote ? formatINR(quote.price) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-nums">
                      {quote ? (
                        <span
                          className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${
                            isUp
                              ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatSignedPercent(quote.changePercent)}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-nums text-slate-500 hidden sm:table-cell">
                      {quote ? formatVolume(quote.volume) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-nums text-slate-500 hidden lg:table-cell">
                      {quote ? formatMarketCapINR(quote.marketCap) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveStock(activeList.id, item.symbol)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 transition-colors"
                        title="Remove from watchlist"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
