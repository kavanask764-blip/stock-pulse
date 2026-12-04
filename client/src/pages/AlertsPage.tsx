import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useMarketStream } from '../context/MarketStreamContext';
import type { AlertType, PriceAlert, StockQuote } from '../types/market';
import { formatINR, formatRelativeTime } from '../utils/formatters';

export function AlertsPage() {
  const { user } = useAuth();
  const { toasts } = useMarketStream();

  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [stocks, setStocks] = useState<StockQuote[]>([]);
  const [symbol, setSymbol] = useState('RELIANCE.NS');
  const [alertType, setAlertType] = useState<AlertType>('PRICE_ABOVE');
  const [targetValue, setTargetValue] = useState('1500');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAlerts = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch<{ alerts: PriceAlert[] }>('/api/alerts');
      setAlerts(res.alerts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load alerts');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    apiFetch<{ stocks: StockQuote[] }>('/api/stocks')
      .then((res) => setStocks(res.stocks))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts, toasts.length]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/alerts', {
        method: 'POST',
        body: JSON.stringify({
          symbol,
          alertType,
          targetValue: Number(targetValue),
        }),
      });
      await loadAlerts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create alert');
    }
  };

  const handleAcknowledge = async (id: string) => {
    await apiFetch(`/api/alerts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ acknowledged: true }),
    });
    await loadAlerts();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/alerts/${id}`, { method: 'DELETE' });
    await loadAlerts();
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
          <Bell className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Custom Stock Price Alerts
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Sign in to configure real-time price and percentage alerts for NSE and BSE stocks and
          receive instant in-app notifications.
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
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2 text-sm font-semibold"
          >
            Register
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Bell className="h-6 w-6 text-emerald-500" />
          Price Alerts &amp; Notifications
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Get instant notifications when NSE or BSE stocks hit your target price or percentage move
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-500">
          {error}
        </div>
      )}

      {/* Create Alert Form */}
      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Company</label>
          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
          >
            {stocks.map((s) => (
              <option key={s.symbol} value={s.symbol}>
                {s.ticker} ({s.exchange}) — {formatINR(s.price)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Condition</label>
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
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">
            {alertType.startsWith('PCT') ? 'Target % Move' : 'Target Price (₹)'}
          </label>
          <input
            type="number"
            step="0.01"
            required
            value={targetValue}
            onChange={(e) => setTargetValue(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-nums"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create Alert
          </button>
        </div>
      </form>

      {/* Alerts List */}
      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
      ) : alerts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
          No price alerts configured yet. Create your first alert above.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {alerts.map((a) => (
            <div
              key={a.id}
              className={`rounded-2xl border p-5 shadow-sm flex items-start justify-between gap-4 ${
                a.triggered
                  ? 'border-emerald-500/40 bg-emerald-500/5'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {a.triggered ? (
                    <BellRing className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Bell className="h-4 w-4 text-slate-400" />
                  )}
                  <Link
                    to={`/stock/${encodeURIComponent(a.symbol)}`}
                    className="font-bold text-slate-900 dark:text-white hover:text-emerald-500"
                  >
                    {a.companyName} ({a.symbol})
                  </Link>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Condition: <strong>{a.alertType.replace('_', ' ')}</strong>{' '}
                  <span className="font-mono-nums font-bold">
                    {a.alertType.startsWith('PCT')
                      ? `${a.targetValue}%`
                      : formatINR(a.targetValue)}
                  </span>
                </p>
                <p className="text-xs text-slate-500 font-mono-nums">
                  Current: {a.currentPrice != null ? formatINR(a.currentPrice) : '—'} • Created{' '}
                  {formatRelativeTime(a.createdAt)}
                </p>
                {a.triggered && (
                  <p className="text-xs font-semibold text-emerald-500">
                    Triggered at {formatINR(a.triggeredPrice)} (
                    {a.triggeredAt ? formatRelativeTime(a.triggeredAt) : 'recently'})
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {a.triggered && !a.acknowledged && (
                  <button
                    type="button"
                    onClick={() => handleAcknowledge(a.id)}
                    title="Acknowledge notification"
                    className="rounded-lg border border-emerald-500/40 px-2.5 py-1 text-xs font-semibold text-emerald-500 hover:bg-emerald-500/10 inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Ack
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(a.id)}
                  title="Delete alert"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
