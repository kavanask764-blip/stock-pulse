import { useEffect, useState } from 'react';
import { ExternalLink, Newspaper, Search } from 'lucide-react';
import { apiFetch } from '../services/api';
import type { NewsArticle } from '../types/market';
import { formatRelativeTime } from '../utils/formatters';

const CATEGORIES = [
  { id: 'all', label: 'All Headlines' },
  { id: 'markets', label: 'Indian Markets' },
  { id: 'nse-bse', label: 'NSE & BSE Updates' },
  { id: 'corporate', label: 'Company News' },
  { id: 'economy', label: 'Macro & RBI' },
];

export function NewsPage() {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [source, setSource] = useState('');
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ articles: NewsArticle[]; isDemo: boolean; source: string }>(
      `/api/news?category=${encodeURIComponent(category)}`
    )
      .then((res) => {
        setArticles(res.articles);
        setIsDemo(res.isDemo);
        setSource(res.source);
      })
      .finally(() => setLoading(false));
  }, [category]);

  const filtered = articles.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.summary.toLowerCase().includes(q) ||
      a.source.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Newspaper className="h-6 w-6 text-emerald-500" />
            Indian Financial &amp; Market News
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Source: {source || 'Indian Financial RSS Feeds'}
          </p>
        </div>
        {isDemo && (
          <span className="self-start rounded-full border border-sky-500/30 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-600 dark:text-sky-300">
            DEMO NEWS FEED (OFFLINE FALLBACK)
          </span>
        )}
      </div>

      {/* Category Pills & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                category === cat.id
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:border-emerald-500/40'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter headlines..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] py-2 pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center text-sm text-slate-500">
          No news articles found for this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((article) => (
            <a
              key={article.id}
              href={article.url}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm hover:border-emerald-500/40 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {article.source}
                  </span>
                  <span>{formatRelativeTime(article.publishedAt)}</span>
                </div>
                <h2 className="mt-2 text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-500">
                  {article.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-3">
                  {article.summary}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 capitalize text-slate-600 dark:text-slate-300">
                  {article.category}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-500">
                  Read Story <ExternalLink className="h-3.5 w-3.5" />
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
