import React from 'react';
import { Header } from './Header';
import { AlertToasts } from './AlertToasts';
import { useMarketStream } from '../context/MarketStreamContext';
import { DataFeedBadge } from './DataFeedBadge';
import { formatISTTime } from '../utils/formatters';

export function Layout({ children }: { children: React.ReactNode }) {
  const { dataMode, lastTickAt } = useMarketStream();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      <Header />

      {/* Transparent Data Feed Notice Bar */}
      <div className="border-b border-slate-200/70 dark:border-slate-800/70 bg-slate-100/70 dark:bg-[#0F1522]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs text-slate-600 dark:text-slate-400 lg:px-6">
          <div className="flex items-center gap-2">
            <DataFeedBadge mode={dataMode} />
            <span>
              {dataMode === 'DEMO' &&
                'Simulated reference prices for NSE & BSE demonstration. Configure provider credentials or enable external network for real feeds.'}
              {dataMode === 'DELAYED' &&
                'Delayed exchange market feed (typically 15 min delayed). Not for high-frequency order execution.'}
              {dataMode === 'LIVE' &&
                'Live streaming exchange feed active via configured market data provider.'}
            </span>
          </div>
          <div className="font-mono-nums text-[11px]">
            {lastTickAt ? `Last stream update: ${formatISTTime(lastTickAt)}` : 'Syncing market stream...'}
          </div>
        </div>
      </div>

      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-6">
        {children}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-[#0B0F17] py-6">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-center justify-between gap-3 px-4 text-xs text-slate-500 dark:text-slate-400 lg:px-6">
          <p>
            <strong className="text-slate-700 dark:text-slate-200">STOCKPULSE</strong> — Indian Stock
            Market Intelligence Platform (NSE &amp; BSE). Currency displayed in INR (₹).
          </p>
          <p>
            Market figures are transparently tagged as LIVE, DELAYED, or DEMO. For informational &amp;
            analytical use only.
          </p>
        </div>
      </footer>

      <AlertToasts />
    </div>
  );
}
