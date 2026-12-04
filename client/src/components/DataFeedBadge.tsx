import type { DataMode, MarketStatus } from '../types/market';

export function DataFeedBadge({
  mode,
  source,
  compact = false,
}: {
  mode: DataMode;
  source?: string;
  compact?: boolean;
}) {
  const styles: Record<DataMode, { bg: string; dot: string; label: string }> = {
    LIVE: {
      bg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
      dot: 'bg-emerald-500 animate-pulse',
      label: 'LIVE FEED',
    },
    DELAYED: {
      bg: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
      dot: 'bg-amber-500',
      label: 'DELAYED FEED',
    },
    DEMO: {
      bg: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
      dot: 'bg-sky-500',
      label: 'DEMO MODE',
    },
  };

  const s = styles[mode] || styles.DEMO;

  return (
    <span
      title={source || s.label}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${s.bg}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {compact ? mode : s.label}
    </span>
  );
}

export function MarketStatusBadge({ status }: { status: MarketStatus }) {
  const map: Record<MarketStatus, { cls: string; label: string }> = {
    OPEN: {
      cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
      label: 'NSE/BSE OPEN',
    },
    PRE_OPEN: {
      cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
      label: 'PRE-OPEN',
    },
    CLOSED: {
      cls: 'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/25',
      label: 'MARKET CLOSED',
    },
  };
  const cfg = map[status] || map.CLOSED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${cfg.cls}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'OPEN' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
        }`}
      />
      {cfg.label}
    </span>
  );
}
