import { normalizeText } from './text';

export const TREND_COUNTRIES = ['BR', 'US', 'PT', 'ES', 'MX', 'AR', 'GB', 'IN'] as const;
export type TrendCountryCode = (typeof TREND_COUNTRIES)[number];

export interface CountryMeta {
  code: TrendCountryCode;
  name: string;
  flag: string;
}

export const COUNTRY_META: Record<TrendCountryCode, CountryMeta> = {
  BR: { code: 'BR', name: 'Brasil', flag: '🇧🇷' },
  US: { code: 'US', name: 'EUA', flag: '🇺🇸' },
  PT: { code: 'PT', name: 'Portugal', flag: '🇵🇹' },
  ES: { code: 'ES', name: 'Espanha', flag: '🇪🇸' },
  MX: { code: 'MX', name: 'México', flag: '🇲🇽' },
  AR: { code: 'AR', name: 'Argentina', flag: '🇦🇷' },
  GB: { code: 'GB', name: 'Reino Unido', flag: '🇬🇧' },
  IN: { code: 'IN', name: 'Índia', flag: '🇮🇳' },
};

export interface TrendNewsItem {
  title: string;
  source: string;
  url: string;
}

export interface RawTrendItem {
  term: string;
  country: TrendCountryCode;
  traffic: string;
  trafficValue: number;
  publishedAt: string;
  image: string;
  news: TrendNewsItem[];
}

export type TrendNiche = 'Instagram' | 'YouTube' | 'Fora do nicho';

export interface ClassifiedTrendItem extends RawTrendItem {
  id: string;
  niche: TrendNiche;
  matchedKeywords: string[];
  score: number;
  volumeScore: number;
  nicheScore: number;
  scoreExplanation: string;
}

export interface TrendsFeedData {
  updatedAt: string;
  source: string;
  countries: TrendCountryCode[];
  items: RawTrendItem[];
  errors: Record<string, string>;
  usedFallback: boolean;
  notice?: string;
}

const INSTAGRAM_KEYWORDS_RAW = [
  'lula',
  'bolsonaro',
  'governo',
  'congresso',
  'stf',
  'senado',
  'camara',
  'eleicao',
  'emenda',
  'imposto',
  'salario minimo',
  'bolsa familia',
  'beneficio',
  'divida',
  'preco',
  'comida',
  'cuba',
  'trump',
  'presidente',
  'ministro',
  'fazenda',
  'economia',
  'dolar',
  'inflacao',
  'aposentadoria',
  'inss',
  'pix',
  'conta de luz',
  'gasolina',
  'president',
  'election',
  'tax',
  'taxes',
  'salary',
  'economy',
  'inflation',
  'minister',
  'government',
  'congress',
  'senate',
  'benefit',
  'retirement',
  'gas prices',
  'gobierno',
  'impuesto',
  'salario',
  'inflacion',
  'elecciones',
];

const YOUTUBE_KEYWORDS_RAW = [
  'tesla',
  'santos dumont',
  'espaco',
  'espaco-tempo',
  'universo',
  'buraco negro',
  'inventor',
  'invencao',
  'maquina',
  'robo',
  'inteligencia artificial',
  'drone',
  'aviao',
  'voo',
  'descoberta',
  'cientista',
  'fisica',
  'energia',
  'misterio',
  'ovni',
  'ufo',
  'nasa',
  'lua',
  'marte',
  'space',
  'universe',
  'black hole',
  'invention',
  'machine',
  'robot',
  'artificial intelligence',
  'discovery',
  'scientist',
  'physics',
  'mystery',
  'energy',
  'moon',
  'mars',
  'espacio',
  'agujero negro',
  'descubrimiento',
  'cientifico',
  'avion',
  'vuelo',
  'luna',
  'cohete',
];

function uniqueNormalized(list: string[]): string[] {
  return Array.from(new Set(list.map((item) => normalizeText(item)).filter(Boolean)));
}

const INSTAGRAM_KEYWORDS = uniqueNormalized(INSTAGRAM_KEYWORDS_RAW);
const YOUTUBE_KEYWORDS = uniqueNormalized(YOUTUBE_KEYWORDS_RAW);

function findMatches(normalizedHaystack: string, keywords: string[]): string[] {
  if (!normalizedHaystack) return [];
  const padded = ` ${normalizedHaystack} `;
  return keywords.filter((kw) => padded.includes(` ${kw} `));
}

export function buildTrendItemKey(item: Pick<RawTrendItem, 'country' | 'term' | 'publishedAt'>): string {
  const country = String(item.country || '').trim().toUpperCase();
  const term = normalizeText(item.term || '');
  const date = String(item.publishedAt || 'sem-data').trim();
  return `${country}__${term}__${date}`;
}

export function dedupeRawTrends(items: RawTrendItem[]): RawTrendItem[] {
  const seen = new Map<string, RawTrendItem>();
  for (const item of items) {
    const normalizedItem: RawTrendItem = {
      ...item,
      country: String(item.country || '').trim().toUpperCase() as TrendCountryCode,
    };
    const key = buildTrendItemKey(normalizedItem);
    const prev = seen.get(key);
    if (!prev || normalizedItem.trafficValue > prev.trafficValue || normalizedItem.news.length > prev.news.length) {
      seen.set(key, normalizedItem);
    }
  }
  return Array.from(seen.values());
}

export function classifyTrendItem(item: RawTrendItem, maxTrafficValue: number): ClassifiedTrendItem {
  const country = String(item.country || '').trim().toUpperCase() as TrendCountryCode;
  const normTerm = normalizeText(item.term);
  const normNews = normalizeText(item.news.map((n) => n.title).join(' '));

  const igTermMatches = findMatches(normTerm, INSTAGRAM_KEYWORDS);
  const igNewsMatches = findMatches(normNews, INSTAGRAM_KEYWORDS);
  const igDistinct = Array.from(new Set([...igTermMatches, ...igNewsMatches]));
  const igQualified = igTermMatches.length >= 1 || igNewsMatches.length >= 2;

  const ytTermMatches = findMatches(normTerm, YOUTUBE_KEYWORDS);
  const ytNewsMatches = findMatches(normNews, YOUTUBE_KEYWORDS);
  const ytDistinct = Array.from(new Set([...ytTermMatches, ...ytNewsMatches]));
  const ytQualified = ytTermMatches.length >= 1 || ytNewsMatches.length >= 2;

  let niche: TrendNiche = 'Fora do nicho';
  let matchedKeywords: string[] = [];

  if (igQualified && !ytQualified) {
    niche = 'Instagram';
    matchedKeywords = igDistinct;
  } else if (ytQualified && !igQualified) {
    niche = 'YouTube';
    matchedKeywords = ytDistinct;
  } else if (igQualified && ytQualified) {
    if (igDistinct.length > ytDistinct.length) {
      niche = 'Instagram';
      matchedKeywords = igDistinct;
    } else if (ytDistinct.length > igDistinct.length) {
      niche = 'YouTube';
      matchedKeywords = ytDistinct;
    } else if (ytTermMatches.length > igTermMatches.length) {
      niche = 'YouTube';
      matchedKeywords = ytDistinct;
    } else {
      niche = 'Instagram';
      matchedKeywords = igDistinct;
    }
  }

  // Volume component (0–55) using log scale so 200+ through 500K+ spread smoothly
  const ceiling = Math.max(maxTrafficValue, 50_000);
  const minLog = Math.log10(50);
  const maxLog = Math.max(Math.log10(ceiling), minLog + 1);
  const itemLog = Math.log10(Math.max(item.trafficValue || 0, 50));
  const volumeScore = Math.max(
    0,
    Math.min(55, Math.round(((itemLog - minLog) / (maxLog - minLog)) * 55))
  );

  // Niche fit component (0–45)
  const nicheScore =
    niche === 'Fora do nicho' ? 0 : Math.min(45, 25 + matchedKeywords.length * 5);

  const score = Math.max(0, Math.min(100, volumeScore + nicheScore));
  const hitLabel = matchedKeywords.length === 1 ? '1 palavra' : `${matchedKeywords.length} palavras`;
  const scoreExplanation =
    niche === 'Fora do nicho'
      ? `Volume ${item.traffic} (${volumeScore}/55) + fora do nicho (0/45)`
      : `Volume ${item.traffic} (${volumeScore}/55) + encaixe em ${niche} (${nicheScore}/45 — ${hitLabel})`;

  return {
    ...item,
    country,
    id: buildTrendItemKey({ country, term: item.term, publishedAt: item.publishedAt }),
    niche,
    matchedKeywords,
    score,
    volumeScore,
    nicheScore,
    scoreExplanation,
  };
}

export function sortClassifiedTrends(items: ClassifiedTrendItem[]): ClassifiedTrendItem[] {
  return [...items].sort((a, b) => {
    const aInNiche = a.niche === 'Instagram' || a.niche === 'YouTube' ? 1 : 0;
    const bInNiche = b.niche === 'Instagram' || b.niche === 'YouTube' ? 1 : 0;
    if (aInNiche !== bInNiche) return bInNiche - aInNiche;
    if (b.score !== a.score) return b.score - a.score;
    if (b.trafficValue !== a.trafficValue) return b.trafficValue - a.trafficValue;
    return a.term.localeCompare(b.term, 'pt-BR');
  });
}

export function formatRelativeTimePT(iso: string): string {
  if (!iso) return 'agora';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'agora';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'agora';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return diffDays === 1 ? 'há 1 dia' : `há ${diffDays} dias`;
}

export function formatExactTimePT(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getExploreUrl(term: string, country: TrendCountryCode): string {
  return `https://trends.google.com/trends/explore?q=${encodeURIComponent(term)}&geo=${country}`;
}

export function buildIdeaCopyText(item: ClassifiedTrendItem): string {
  const country = COUNTRY_META[item.country];
  const lines = [
    `Tendência: ${item.term}`,
    `País: ${country.flag} ${country.name} (${item.country})`,
    `Volume aproximado: ${item.traffic}`,
    `Nicho: ${item.niche}`,
    `Nota: ${item.score}/100 (${item.scoreExplanation})`,
    `Google Trends: ${getExploreUrl(item.term, item.country)}`,
  ];
  if (item.news.length > 0) {
    lines.push('', 'Notícias relacionadas:');
    item.news.slice(0, 3).forEach((n, idx) => {
      lines.push(`${idx + 1}. ${n.title} (${n.source}) — ${n.url}`);
    });
  }
  return lines.join('\n');
}

function safeHttpUrl(raw: string | null | undefined): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function parseTrafficValue(traffic: string): number {
  if (!traffic) return 0;
  const cleaned = String(traffic).toUpperCase().replace(/\+/g, '').replace(/\s+/g, '').trim();
  const suffixMatch = cleaned.match(/^([\d.,]+)([KMB])?$/);
  if (!suffixMatch) {
    const digits = cleaned.replace(/[^\d]/g, '');
    return digits ? Number.parseInt(digits, 10) : 0;
  }
  let numStr = suffixMatch[1];
  const suffix = suffixMatch[2];
  numStr = suffix ? numStr.replace(',', '.') : numStr.replace(/[.,]/g, '');
  const base = Number.parseFloat(numStr);
  if (!Number.isFinite(base)) return 0;
  const multiplier =
    suffix === 'B' ? 1_000_000_000 : suffix === 'M' ? 1_000_000 : suffix === 'K' ? 1_000 : 1;
  return Math.round(base * multiplier);
}

function getXmlText(parent: Element, tagName: string): string {
  const nodes = parent.getElementsByTagName(tagName);
  if (nodes.length > 0 && nodes[0].textContent) {
    return nodes[0].textContent.trim();
  }
  const local = tagName.includes(':') ? tagName.split(':')[1] : tagName;
  const fallback = parent.getElementsByTagNameNS('*', local);
  return fallback.length > 0 && fallback[0].textContent ? fallback[0].textContent.trim() : '';
}

function parseRssDocument(xmlText: string, country: TrendCountryCode): RawTrendItem[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('XML inválido');
  }

  const itemEls = Array.from(doc.getElementsByTagName('item'));
  const items: RawTrendItem[] = [];

  for (const el of itemEls) {
    const term = getXmlText(el, 'title');
    if (!term) continue;
    const traffic = getXmlText(el, 'ht:approx_traffic') || '0+';
    const pubRaw = getXmlText(el, 'pubDate');
    const pubTs = pubRaw ? Date.parse(pubRaw) : NaN;
    const publishedAt = Number.isFinite(pubTs) ? new Date(pubTs).toISOString() : '';
    const image = safeHttpUrl(getXmlText(el, 'ht:picture'));

    const newsEls = Array.from(el.getElementsByTagName('ht:news_item'));
    const fallbackNewsEls =
      newsEls.length > 0 ? newsEls : Array.from(el.getElementsByTagNameNS('*', 'news_item'));

    const news: TrendNewsItem[] = [];
    for (const ne of fallbackNewsEls) {
      if (news.length >= 3) break;
      const title = getXmlText(ne, 'ht:news_item_title');
      const source = getXmlText(ne, 'ht:news_item_source');
      const url = safeHttpUrl(getXmlText(ne, 'ht:news_item_url'));
      if (title && url) {
        news.push({ title, source: source || 'Notícia', url });
      }
    }

    items.push({
      term,
      country,
      traffic,
      trafficValue: parseTrafficValue(traffic),
      publishedAt,
      image,
      news,
    });
  }

  return items;
}

const STALE_JSON_MS = 3 * 60 * 60 * 1000; // 3 hours

function isValidCountry(code: string): code is TrendCountryCode {
  return (TREND_COUNTRIES as readonly string[]).includes(code);
}

async function fetchDirectRssFallback(): Promise<{
  items: RawTrendItem[];
  errors: Record<string, string>;
}> {
  const results = await Promise.allSettled(
    TREND_COUNTRIES.map(async (country) => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 9000);
      try {
        const res = await fetch(`https://trends.google.com/trending/rss?geo=${country}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const xml = await res.text();
        return { country, items: parseRssDocument(xml, country) };
      } finally {
        window.clearTimeout(timeout);
      }
    })
  );

  const items: RawTrendItem[] = [];
  const errors: Record<string, string> = {};

  results.forEach((result, idx) => {
    const country = TREND_COUNTRIES[idx];
    if (result.status === 'fulfilled' && result.value.items.length > 0) {
      items.push(...result.value.items);
    } else if (result.status === 'rejected') {
      errors[country] = 'Bloqueado pelo navegador (CORS) ou indisponível.';
    } else {
      errors[country] = 'Feed sem itens no momento.';
    }
  });

  return { items, errors };
}

export async function loadTrendsData(): Promise<TrendsFeedData> {
  const baseUrl = import.meta.env.BASE_URL || './';
  let jsonData: TrendsFeedData | null = null;

  try {
    const res = await fetch(`${baseUrl}trends.json?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const parsed = (await res.json()) as Partial<TrendsFeedData> & {
        errors?: Record<string, string>;
      };
      if (parsed && Array.isArray(parsed.items)) {
        const validItems: RawTrendItem[] = parsed.items
          .filter(
            (i): i is RawTrendItem =>
              Boolean(i && typeof i.term === 'string' && isValidCountry(String(i.country)))
          )
          .map((i) => ({
            term: i.term,
            country: i.country,
            traffic: typeof i.traffic === 'string' ? i.traffic : '0+',
            trafficValue:
              typeof i.trafficValue === 'number' && Number.isFinite(i.trafficValue)
                ? i.trafficValue
                : parseTrafficValue(i.traffic || ''),
            publishedAt: typeof i.publishedAt === 'string' ? i.publishedAt : '',
            image: safeHttpUrl(i.image),
            news: Array.isArray(i.news)
              ? i.news
                  .filter((n) => Boolean(n && typeof n.title === 'string' && safeHttpUrl(n.url)))
                  .slice(0, 3)
                  .map((n) => ({
                    title: n.title,
                    source: typeof n.source === 'string' && n.source ? n.source : 'Notícia',
                    url: safeHttpUrl(n.url),
                  }))
              : [],
          }));

        if (validItems.length > 0) {
          jsonData = {
            updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
            source: 'Google Trends',
            countries: [...TREND_COUNTRIES],
            items: validItems,
            errors: parsed.errors && typeof parsed.errors === 'object' ? parsed.errors : {},
            usedFallback: false,
          };
        }
      }
    }
  } catch {
    // Proceed to direct RSS fallback below
  }

  const jsonAgeMs =
    jsonData && jsonData.updatedAt ? Date.now() - Date.parse(jsonData.updatedAt) : Infinity;
  const jsonFresh = Boolean(jsonData && Number.isFinite(jsonAgeMs) && jsonAgeMs < STALE_JSON_MS);

  if (jsonData && jsonFresh) {
    return jsonData;
  }

  // Fallback: direct RSS fetch with DOMParser
  const rssResult = await fetchDirectRssFallback();

  if (rssResult.items.length > 0) {
    const merged: RawTrendItem[] = [...rssResult.items];
    const remainingErrors: Record<string, string> = {};

    for (const country of TREND_COUNTRIES) {
      if (rssResult.errors[country]) {
        const previousForCountry = jsonData?.items.filter((i) => i.country === country) ?? [];
        if (previousForCountry.length > 0) {
          merged.push(...previousForCountry);
        }
        remainingErrors[country] = rssResult.errors[country];
      }
    }

    return {
      updatedAt: new Date().toISOString(),
      source: 'Google Trends',
      countries: [...TREND_COUNTRIES],
      items: merged,
      errors: remainingErrors,
      usedFallback: true,
    };
  }

  // If direct RSS fails (e.g., CORS) but we still have cached trends.json, keep displaying it!
  if (jsonData) {
    return {
      ...jsonData,
      notice:
        'Exibindo o último trends.json salvo (atualização direta pelo navegador indisponível por CORS).',
    };
  }

  return {
    updatedAt: '',
    source: 'Google Trends',
    countries: [...TREND_COUNTRIES],
    items: [],
    errors: rssResult.errors,
    usedFallback: true,
    notice: 'Não foi possível carregar os feeds do Google Trends agora.',
  };
}
