import { useEffect, useRef } from 'react';
import { createChart, ColorType, type UTCTimestamp } from 'lightweight-charts';
import { useTheme } from '../context/ThemeContext';

const SERIES_COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EC4899'];

export interface ComparisonSeriesItem {
  symbol: string;
  ticker: string;
  series: { time: number; returnPct: number }[];
}

export function ComparisonChart({
  items,
  height = 380,
}: {
  items: ComparisonSeriesItem[];
  height?: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const isDark = theme === 'dark';

    const chart = createChart(el, {
      width: el.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: isDark ? '#111827' : '#FFFFFF' },
        textColor: isDark ? '#94A3B8' : '#475569',
      },
      grid: {
        vertLines: { color: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.06)' },
        horzLines: { color: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.06)' },
      },
      rightPriceScale: {
        borderColor: isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.12)',
      },
      timeScale: {
        borderColor: isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.12)',
        timeVisible: true,
      },
      localization: {
        priceFormatter: (val: number) => `${val > 0 ? '+' : ''}${val.toFixed(2)}%`,
      },
    });

    items.forEach((item, idx) => {
      const lineSeries = chart.addLineSeries({
        color: SERIES_COLORS[idx % SERIES_COLORS.length],
        lineWidth: 2,
        title: item.ticker,
      });
      const sorted = [...item.series].sort((a, b) => a.time - b.time);
      lineSeries.setData(
        sorted.map((pt) => ({
          time: pt.time as UTCTimestamp,
          value: pt.returnPct,
        }))
      );
    });

    chart.timeScale().fitContent();

    const observer = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      chart.remove();
    };
  }, [items, theme, height]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-3">
        {items.map((item, idx) => (
          <div
            key={item.symbol}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3 py-1 text-xs font-semibold"
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
            />
            <span>{item.ticker}</span>
            <span className="text-slate-400">({item.symbol})</span>
          </div>
        ))}
      </div>
      <div
        ref={containerRef}
        className="w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
      />
    </div>
  );
}
