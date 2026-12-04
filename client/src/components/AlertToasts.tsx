import { BellRing, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMarketStream } from '../context/MarketStreamContext';
import { formatINR } from '../utils/formatters';

export function AlertToasts() {
  const { toasts, dismissToast } = useMarketStream();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0">
      {toasts.map(({ id, alert }) => (
        <div
          key={id}
          className="flex items-start gap-3 rounded-xl border border-emerald-500/40 bg-white dark:bg-[#111827] p-4 shadow-2xl"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500">
            <BellRing className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-500">
              Price Alert Triggered
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {alert.companyName} ({alert.symbol})
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Triggered at{' '}
              <span className="font-mono-nums font-semibold">
                {formatINR(alert.triggeredPrice)}
              </span>{' '}
              ({alert.alertType.replace('_', ' ')} {alert.targetValue})
            </p>
            <Link
              to="/alerts"
              onClick={() => dismissToast(id)}
              className="mt-1.5 inline-block text-xs font-semibold text-emerald-500 hover:underline"
            >
              View Alerts &rarr;
            </Link>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(id)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
