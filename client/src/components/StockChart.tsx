import { useEffect, useRef, useState } from 'react';
import {
  createChart,
  ColorType,
  CrosshairMode,
  type IChartApi,
  type UTCTimestamp,
} from 'lightweight-charts';
import { useTheme } from '../context/ThemeContext';
import type { CandlePoint } from '../types/market';
import { formatINR, formatVolume } from '../utils/formatters';

interface StockChartProps {
  candles: CandlePoint[];
  chartType: 'candlestick' | 'line';
  height?: number;
}

export function StockChart({ candles, chartType, height = 420 }: StockChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const { theme } = useTheme();
  const [hovered, setHovered] = useState<CandlePoint | null>(null);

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
        fontFamily: "'Inter', sans-serif",
      },
      grid: {
        vertLines: { color: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.06)' },
        horzLines: { color: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.06)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
      },
      rightPriceScale: {
        borderColor: isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.12)',
      },
      timeScale: {
        borderColor: isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.12)',
        timeVisible: true,
        secondsVisible: false,
      },
    });
    chartRef.current = chart;

    const sortedCandles = [...candles].sort((a, b) => a.time - b.time);

    if (chartType === 'candlestick') {
      const candleSeries = chart.addCandlestickSeries({
        upColor: '#10B981',
        downColor: '#EF4444',
        borderVisible: false,
        wickUpColor: '#10B981',
        wickDownColor: '#EF4444',
      });
      candleSeries.setData(
        sortedCandles.map((c) => ({
          time: c.time as UTCTimestamp,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }))
      );
    } else {
      const first = sortedCandles[0]?.close ?? 0;
      const last = sortedCandles[sortedCandles.length - 1]?.close ?? 0;
      const isUp = last >= first;
      const lineColor = isUp ? '#10B981' : '#EF4444';
      const areaSeries = chart.addAreaSeries({
        lineColor,
        topColor: isUp ? 'rgba(16, 185, 129, 0.28)' : 'rgba(239, 68, 68, 0.28)',
        bottomColor: isUp ? 'rgba(16, 185, 129, 0.0)' : 'rgba(239, 68, 68, 0.0)',
        lineWidth: 2,
      });
      areaSeries.setData(
        sortedCandles.map((c) => ({
          time: c.time as UTCTimestamp,
          value: c.close,
        }))
      );
    }

    // Volume histogram at bottom 20%
    const volumeSeries = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.82, bottom: 0 },
    });
    volumeSeries.setData(
      sortedCandles.map((c) => ({
        time: c.time as UTCTimestamp,
        value: c.volume,
        color:
          c.close >= c.open
            ? 'rgba(16, 185, 129, 0.28)'
            : 'rgba(239, 68, 68, 0.28)',
      }))
    );

    chart.timeScale().fitContent();

    const candleByTime = new Map(sortedCandles.map((c) => [c.time, c]));
    chart.subscribeCrosshairMove((param) => {
      if (!param.time || typeof param.time !== 'number') {
        setHovered(null);
        return;
      }
      setHovered(candleByTime.get(param.time) || null);
    });

    const observer = new ResizeObserver(() => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: containerRef.current.clientWidth });
      }
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, chartType, theme, height]);

  const activePoint = hovered || candles[candles.length - 1] || null;

  return (
    <div className="relative w-full">
      {activePoint && (
        <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-nums text-slate-600 dark:text-slate-300">
          <span>
            O <strong className="text-slate-900 dark:text-white">{formatINR(activePoint.open)}</strong>
          </span>
          <span>
            H <strong className="text-emerald-500">{formatINR(activePoint.high)}</strong>
          </span>
          <span>
            L <strong className="text-rose-500">{formatINR(activePoint.low)}</strong>
          </span>
          <span>
            C <strong className="text-slate-900 dark:text-white">{formatINR(activePoint.close)}</strong>
          </span>
          <span>
            Vol <strong className="text-slate-900 dark:text-white">{formatVolume(activePoint.volume)}</strong>
          </span>
        </div>
      )}
      <div
        ref={containerRef}
        className="w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
      />
    </div>
  );
}
