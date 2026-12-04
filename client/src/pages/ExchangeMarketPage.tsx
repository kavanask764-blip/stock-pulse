import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { GitCompare, Search } from 'lucide-react';
import { apiFetch } from '../services/api';
import { useMarketStream } from '../context/MarketStreamContext';
import { useAuth } from '../context/AuthContext';
import type { DataMode, Exchange, MarketStatus, StockQuote } from '../types/market';
import { StockTable, type SortField } from '../components/StockTable';
import { DataFeedBadge, MarketStatusBadge } from '../components/DataFeedBadge';

interface ExchangeResponse {
  exchange: Exchange;
  stocks: StockQuote[];
  sectors: string[];
  marketStatus: MarketStatus;
  dataMode: DataMode;
  source: string;
}

export function ExchangeMarketPage({ exchange }: { exchange: Exchange }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { liveQuotes } = useMarketStream();

  const [data, setData] = useState<ExchangeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState('all');
  const [sortField, setSortField] = useState<SortField>(
    (searchParams.get('sort') as SortField) || 'marketCap'
  );
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>(
    searchParams.get('order') === 'asc' ? 'asc' : 'desc'
  );
  const [selectedCompare, setSelectedCompare] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    apiFetch<ExchangeResponse>(`/api/market/${exchange.toLowerCase()}`)
      .then((res) => {
        if (mounted) setData(res);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [exchange]);

  const filteredStocks = useMemo(() => {
    if (!data) return [];
    const merged = data.stocks.map((s) => liveQuotes[s.symbol] || s);
    const q = search.trim().toLowerCase();
    const list = merged.filter((s) => {
      const matchQuery =
        !q ||
        s.ticker.toLowerCase().includes(q) ||
        s.companyName.toLowerCase().includes(q) ||
        s.symbol.toLowerCase().includes(q);
      const matchSector = sector === 'all' || s.sector === sector;
      return matchQuery && matchSector;
    });

    const dir = sortOrder === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (sortField) {
        case 'price':
          return (a.price - b.price) * dir;
        case 'changePercent':
          return (a.changePercent - b.changePercent) * dir;
        case 'volume':
          return (a.volume - b.volume) * dir;
        case 'name':
          return a.companyName.localeCompare(b.companyName) * dir;
        case 'marketCap':
        default:
          return ((a.marketCap || 0) - (b.marketCap || 0)) * dir;
      }
    });
  }, [data, liveQuotes, search, sector, sortField, sortOrder]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleAddWatchlist = async (stock: StockQuote) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await apiFetch('/api/watchlist', {
        method: 'POST',
        body: JSON.stringify({ symbol: stock.symbol }),
      });
      setNotice(`Added ${stock.ticker} (${stock.exchange}) to your watchlist.`);
      window.setTimeout(() => setNotice(null), 3000);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to add to watchlist');
    }
  };

  const toggleCompare = (symbol: string) => {
    setSelectedCompare((prev) =>
      prev.includes(symbol)
        ? prev.filter((s) => s !== symbol)
        : prev.length < 4
        ? [...prev, symbol]
        : prev
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {exchange === 'NSE'
              ? 'NSE — National Stock Exchange'
              : 'BSE — Bombay Stock Exchange'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {exchange === 'NSE'
              ? 'Monitor NSE-listed equities with live/delayed quotes, volume, and market cap.'
              : 'Explore BSE-listed companies, analyse movements, and compare performance.'}
          </p>
        </div>
        {data && (
          <div className="flex flex-wrap items-center gap-2">
            <MarketStatusBadge status={data.marketStatus} />
            <DataFeedBadge mode={data.dataMode} source={data.source} />
          </div>
        )}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
          {notice}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Filter ${exchange} stocks by symbol or company name...`}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Sectors</option>
            {data?.sectors.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          {selectedCompare.length >= 2 && (
            <button
              type="button"
              onClick={() =>
                navigate(`/compare?symbols=${encodeURIComponent(selectedCompare.join(','))}`)
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
            >
              <GitCompare className="h-4 w-4" />
              Compare ({selectedCompare.length})
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
      ) : filteredStocks.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center text-sm text-slate-500">
          No {exchange} stocks match your filter criteria.
        </div>
      ) : (
        <StockTable
          stocks={filteredStocks}
          sortField={sortField}
          sortOrder={sortOrder}
          onSort={handleSort}
          onAddWatchlist={handleAddWatchlist}
          selectedForCompare={selectedCompare}
          onToggleCompare={toggleCompare}
        />
      )}
    </div>
  );
}
