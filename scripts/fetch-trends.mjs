import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outputPath = path.join(rootDir, 'public', 'trends.json');

const COUNTRIES = ['BR', 'US', 'PT', 'ES', 'MX', 'AR', 'GB', 'IN'];
const FETCH_TIMEOUT_MS = 12000;
const MAX_NEWS_PER_ITEM = 3;

function decodeXmlEntities(input) {
  if (!input) return '';
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block, tagName) {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i'));
  return match ? decodeXmlEntities(match[1]) : '';
}

function extractAllBlocks(xml, tagName) {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'gi');
  const results = [];
  let match;
  while ((match = regex.exec(xml)) !== null) {
    results.push(match[1]);
  }
  return results;
}

function safeHttpUrl(raw) {
  if (!raw) return '';
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function parseTrafficValue(traffic) {
  if (!traffic) return 0;
  const cleaned = String(traffic).toUpperCase().replace(/\+/g, '').replace(/\s+/g, '').trim();
  const suffixMatch = cleaned.match(/^([\d.,]+)([KMB])?$/);
  if (!suffixMatch) {
    const digits = cleaned.replace(/[^\d]/g, '');
    return digits ? Number.parseInt(digits, 10) : 0;
  }

  let numStr = suffixMatch[1];
  const suffix = suffixMatch[2];
  if (suffix) {
    numStr = numStr.replace(',', '.');
  } else {
    numStr = numStr.replace(/[.,]/g, '');
  }

  const base = Number.parseFloat(numStr);
  if (!Number.isFinite(base)) return 0;

  const multiplier = suffix === 'B' ? 1_000_000_000 : suffix === 'M' ? 1_000_000 : suffix === 'K' ? 1_000 : 1;
  return Math.round(base * multiplier);
}

function parsePubDate(raw) {
  if (!raw) return '';
  const ts = Date.parse(raw);
  return Number.isFinite(ts) ? new Date(ts).toISOString() : '';
}

function parseRssXml(xml, country) {
  const itemBlocks = extractAllBlocks(xml, 'item');
  const items = [];

  for (const block of itemBlocks) {
    const term = extractTag(block, 'title');
    if (!term) continue;

    const traffic = extractTag(block, 'ht:approx_traffic') || '0+';
    const trafficValue = parseTrafficValue(traffic);
    const publishedAt = parsePubDate(extractTag(block, 'pubDate'));
    const image = safeHttpUrl(extractTag(block, 'ht:picture'));

    const newsBlocks = extractAllBlocks(block, 'ht:news_item');
    const news = [];
    for (const nb of newsBlocks) {
      if (news.length >= MAX_NEWS_PER_ITEM) break;
      const title = extractTag(nb, 'ht:news_item_title');
      const source = extractTag(nb, 'ht:news_item_source');
      const url = safeHttpUrl(extractTag(nb, 'ht:news_item_url'));
      if (title && url) {
        news.push({ title, source: source || 'Notícia', url });
      }
    }

    items.push({
      term,
      country,
      traffic,
      trafficValue,
      publishedAt,
      image,
      news,
    });
  }

  return items;
}

async function fetchCountryTrends(country) {
  const url = `https://trends.google.com/trending/rss?geo=${country}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; LegiaoCopilotoTrends/1.0)',
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const xml = await res.text();
    const items = parseRssXml(xml, country);
    if (items.length === 0) {
      throw new Error('Feed sem itens');
    }
    return items;
  } finally {
    clearTimeout(timeout);
  }
}

async function readExistingData() {
  try {
    const raw = await fs.readFile(outputPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.items)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function itemsFingerprint(items) {
  return JSON.stringify(
    items.map((item) => ({
      country: item.country,
      term: item.term,
      traffic: item.traffic,
      publishedAt: item.publishedAt,
      newsUrls: (item.news || []).map((n) => n.url),
    }))
  );
}

async function main() {
  const existing = await readExistingData();
  const existingByCountry = new Map();
  if (existing) {
    for (const item of existing.items) {
      if (!existingByCountry.has(item.country)) existingByCountry.set(item.country, []);
      existingByCountry.get(item.country).push(item);
    }
  }

  const results = await Promise.allSettled(COUNTRIES.map((c) => fetchCountryTrends(c)));

  const freshItems = [];
  const errors = {};
  let successCount = 0;

  results.forEach((result, index) => {
    const country = COUNTRIES[index];
    if (result.status === 'fulfilled') {
      successCount += 1;
      freshItems.push(...result.value);
      console.log(`[fetch-trends] ${country}: ${result.value.length} tendências`);
    } else {
      const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
      errors[country] = reason;
      console.warn(`[fetch-trends] ${country}: falhou (${reason})`);
      const fallback = existingByCountry.get(country);
      if (fallback && fallback.length > 0) {
        freshItems.push(...fallback);
      }
    }
  });

  if (successCount === 0) {
    if (existing && existing.items.length > 0) {
      console.warn('[fetch-trends] Todos os países falharam; mantendo public/trends.json anterior.');
      return;
    }
    throw new Error('Nenhum feed do Google Trends pôde ser baixado.');
  }

  if (existing && itemsFingerprint(existing.items) === itemsFingerprint(freshItems)) {
    console.log('[fetch-trends] Nenhuma alteração detectada; mantendo public/trends.json.');
    return;
  }

  const payload = {
    updatedAt: new Date().toISOString(),
    source: 'Google Trends',
    countries: COUNTRIES,
    items: freshItems,
    ...(Object.keys(errors).length > 0 ? { errors } : {}),
  };

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`[fetch-trends] public/trends.json salvo com ${freshItems.length} itens (${successCount}/${COUNTRIES.length} países atualizados).`);
}

main().catch((err) => {
  console.error('[fetch-trends] Erro fatal:', err);
  process.exit(1);
});
