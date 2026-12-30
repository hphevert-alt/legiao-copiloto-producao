import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Globe2,
  Newspaper,
  RefreshCw,
  Search,
  TrendingUp,
} from 'lucide-react';
import {
  COUNTRY_META,
  ClassifiedTrendItem,
  TrendsFeedData,
  buildIdeaCopyText,
  classifyTrendItem,
  dedupeRawTrends,
  formatExactTimePT,
  formatRelativeTimePT,
  getExploreUrl,
  loadTrendsData,
  sortClassifiedTrends,
} from '../utils/trends';
import { copyTextToClipboard } from '../utils/text';

type RadarFilter = 'todos' | 'instagram' | 'youtube' | 'mundo' | 'brasil';

const AUTO_REFRESH_MS = 10 * 60 * 1000; // 10 minutes

const FILTER_OPTIONS: { id: RadarFilter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'mundo', label: 'Mundo (fora do Brasil)' },
  { id: 'brasil', label: 'Brasil' },
];

export function TrendsRadar() {
  const [feed, setFeed] = useState<TrendsFeedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<RadarFilter>('todos');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [hiddenImages, setHiddenImages] = useState<Record<string, boolean>>({});
  const lastFetchRef = useRef(0);

  const fetchFeed = useCallback(async (isManual = false) => {
    const now = Date.now();
    if (!isManual && now - lastFetchRef.current < AUTO_REFRESH_MS && lastFetchRef.current > 0) {
      return;
    }
    lastFetchRef.current = now;
    if (isManual) setRefreshing(true);
    else setLoading((prev) => (prev ? true : false));

    try {
      const next = await loadTrendsData();
      setFeed(next);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Load when opening the tab and refresh at most every 10 minutes while open
  useEffect(() => {
    void fetchFeed(false);
    const interval = window.setInterval(() => {
      void fetchFeed(false);
    }, AUTO_REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [fetchFeed]);

  const classifiedItems = useMemo<ClassifiedTrendItem[]>(() => {
    if (!feed || feed.items.length === 0) return [];
    const deduped = dedupeRawTrends(feed.items);
    const maxTraffic = Math.max(1, ...deduped.map((item) => item.trafficValue || 0));
    return sortClassifiedTrends(deduped.map((item) => classifyTrendItem(item, maxTraffic)));
  }, [feed]);

  const counts = useMemo(() => {
    return {
      todos: classifiedItems.length,
      instagram: classifiedItems.filter((i) => i.niche === 'Instagram').length,
      youtube: classifiedItems.filter((i) => i.niche === 'YouTube').length,
      mundo: classifiedItems.filter((i) => i.country.toUpperCase() !== 'BR').length,
      brasil: classifiedItems.filter((i) => i.country.toUpperCase() === 'BR').length,
    };
  }, [classifiedItems]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matches = classifiedItems.filter((item) => {
      const code = item.country.toUpperCase();
      if (filter === 'instagram' && item.niche !== 'Instagram') return false;
      if (filter === 'youtube' && item.niche !== 'YouTube') return false;
      if (filter === 'mundo' && code === 'BR') return false;
      if (filter === 'brasil' && code !== 'BR') return false;

      if (!query) return true;
      const country = COUNTRY_META[item.country];
      const haystack = [
        item.term,
        country.name,
        code,
        item.niche,
        ...item.news.map((n) => `${n.title} ${n.source}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
    return sortClassifiedTrends(matches);
  }, [classifiedItems, filter, search]);

  async function handleCopyIdea(item: ClassifiedTrendItem) {
    const text = buildIdeaCopyText(item);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(item.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 2000);
    }
  }

  const errorEntries = feed ? Object.entries(feed.errors) : [];

  return (
    <div className="space-y-6">
      {/* Top info bar */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1220] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <Globe2 className="h-4 w-4 text-sky-400" aria-hidden="true" />
                Fonte: Google Trends
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>
                Última atualização:{' '}
                <strong className="font-medium text-slate-100">
                  {feed?.updatedAt
                    ? `${formatExactTimePT(feed.updatedAt)} (${formatRelativeTimePT(feed.updatedAt)})`
                    : '—'}
                </strong>
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-400">8 países</span>
            </div>
            {feed?.notice && <p className="text-xs text-amber-300">{feed.notice}</p>}
          </div>

          <button
            type="button"
            disabled={loading || refreshing}
            onClick={() => void fetchFeed(true)}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing || loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Atualizar agora
          </button>
        </div>

        {/* Honest warning */}
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs sm:text-sm text-amber-100">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-400" aria-hidden="true" />
          <p className="leading-relaxed">
            Tema em alta há muito tempo pode estar desgastado; confira a curva no Google Trends
            antes de criar.
          </p>
        </div>

        {/* Filters + Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtros do radar">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'border border-[#24344f] bg-[#080d18] text-slate-300 hover:bg-[#101829] hover:text-white'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-slate-900/80' : 'text-slate-500'
                    }`}
                  >
                    {counts[opt.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar termo, país ou notícia..."
              aria-label="Buscar no radar de tendências"
              className="w-full min-h-10 rounded-lg border border-[#24344f] bg-[#080d18] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Per-country friendly errors */}
      {errorEntries.length > 0 && (
        <section
          aria-label="Avisos por país"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-100 space-y-1"
        >
          <div className="font-semibold text-amber-200">
            Alguns países não atualizaram agora (os demais continuam normalmente):
          </div>
          <ul className="space-y-0.5 text-amber-100/90">
            {errorEntries.map(([code, message]) => {
              const meta = COUNTRY_META[code as keyof typeof COUNTRY_META];
              return (
                <li key={code}>
                  {meta ? `${meta.flag} ${meta.name}` : code}: {message}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Loading state */}
      {loading && (
        <div className="rounded-xl border border-[#1c2940] bg-[#0b1220] p-8 text-center text-sm text-slate-300">
          Carregando tendências do Google Trends...
        </div>
      )}

      {/* Empty state */}
      {!loading && filteredItems.length === 0 && (
        <div className="rounded-xl border border-[#1c2940] bg-[#0b1220] p-8 text-center space-y-2">
          <TrendingUp className="mx-auto h-6 w-6 text-slate-500" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-200">
            Nenhuma tendência encontrada para este filtro ou busca.
          </p>
          <p className="text-xs text-slate-400">
            Tente limpar a busca ou selecionar outro filtro acima.
          </p>
        </div>
      )}

      {/* Cards grid */}
      {!loading && filteredItems.length > 0 && (
        <div key={filter} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const country = COUNTRY_META[item.country];
            const copied = copiedId === item.id;
            const showImage = Boolean(item.image && !hiddenImages[item.id]);

            const nicheBadgeClass =
              item.niche === 'Instagram'
                ? 'border-pink-500/40 bg-pink-500/15 text-pink-200'
                : item.niche === 'YouTube'
                ? 'border-red-500/40 bg-red-500/15 text-red-200'
                : 'border-slate-600/50 bg-slate-800/70 text-slate-300';

            const scoreColorClass =
              item.score >= 70
                ? 'text-emerald-300'
                : item.score >= 45
                ? 'text-sky-300'
                : 'text-slate-300';

            return (
              <article
                key={item.id}
                className="flex flex-col rounded-xl border border-[#1c2940] bg-[#0b1220] p-4 sm:p-5 gap-3.5 transition-colors hover:border-sky-400/35"
              >
                {/* Header: term + image */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium text-slate-200">
                        {country.flag} {country.name}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="font-mono text-sky-300 tabular-nums">{item.traffic}</span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="text-slate-400">
                        {formatRelativeTimePT(item.publishedAt)}
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold leading-snug text-white break-words">
                      {item.term}
                    </h3>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${nicheBadgeClass}`}
                      >
                        {item.niche}
                      </span>
                      <span className={`font-mono text-xs font-semibold tabular-nums ${scoreColorClass}`}>
                        Nota {item.score}/100
                      </span>
                    </div>
                  </div>

                  {showImage && (
                    <img
                      src={item.image}
                      alt={item.term}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setHiddenImages((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-lg border border-[#24344f] object-cover bg-[#080d18]"
                    />
                  )}
                </div>

                {/* Score explanation */}
                <p className="text-xs text-slate-400 leading-relaxed">{item.scoreExplanation}</p>

                {/* Related news */}
                {item.news.length > 0 && (
                  <div className="space-y-1.5 border-t border-[#162238] pt-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      <Newspaper className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                      Notícias relacionadas
                    </div>
                    <ul className="space-y-2">
                      {item.news.slice(0, 3).map((news, idx) => (
                        <li key={`${item.id}_n_${idx}`} className="text-xs leading-snug">
                          <a
                            href={news.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-sky-200 hover:text-sky-100 hover:underline break-words"
                          >
                            {news.title}
                          </a>
                          <span className="ml-1.5 text-slate-500">({news.source})</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Actions */}
                <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-[#162238] pt-3">
                  <a
                    href={getExploreUrl(item.term, item.country)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-sky-500/25 whitespace-nowrap"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                    Ver no Google Trends
                  </a>

                  <button
                    type="button"
                    onClick={() => void handleCopyIdea(item)}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      copied
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-[#24344f] bg-[#101829] text-slate-100 hover:bg-[#162238]'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copiar ideia
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
