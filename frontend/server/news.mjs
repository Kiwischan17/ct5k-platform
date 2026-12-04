import {XMLParser, XMLValidator} from 'fast-xml-parser';
import {canonicalLink, classify, sources} from '../src/features/news/catalog.mjs';

const source = 'gov';
const byteLimit = 512_000;
const maxItems = 50;

function publishedDate(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  const local = /^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2}):(\d{2}) (AM|PM)$/i.exec(text);
  if (local) {
    const [, month, day, year, hour, minute, second, cycle] = local;
    if (+month < 1 || +month > 12 || +day < 1 || +day > 31 || +hour < 1 || +hour > 12 || +minute > 59 || +second > 59) return null;
    const pad = value => String(value).padStart(2, '0');
    const h = pad(Number(hour) % 12 + (cycle.toUpperCase() === 'PM' ? 12 : 0));
    const date = `${year}-${pad(month)}-${pad(day)}`;
    const stamp = new Date(`${date}T${h}:${minute}:${second}+07:00`);
    const localDate = new Date(stamp.getTime() + 7 * 3600000);
    if (!Number.isFinite(stamp.getTime()) || localDate.toISOString().slice(0, 10) !== date) return null;
    return stamp.toISOString();
  }
  // RSS standards use RFC 822/1123 dates with explicit zone offsets.
  if (!/(?:[+-]\d{4}|GMT|UTC|Z|[+-]\d{2}:\d{2})$/i.test(text)) return null;
  const timestamp = Date.parse(text);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

export function parseNewsFeed(xml) {
  if (/<!\s*(?:DOCTYPE|ENTITY)/i.test(xml) || XMLValidator.validate(xml) !== true) throw Error('Invalid RSS');
  const parsed = new XMLParser({parseTagValue: false, processEntities: true}).parse(xml);
  const list = parsed?.rss?.channel?.item;
  const items = Array.isArray(list) ? list : list ? [list] : [];
  const articles = new Map();
  for (const item of items.slice(0, maxItems)) {
    const url = canonicalLink(item.link, source);
    const published = publishedDate(item.pubDate);
    const title = typeof item.title === 'string' ? item.title.replace(/\s+/g, ' ').trim().slice(0, 280) : '';
    if (!url || !published || !title || articles.has(url)) continue;
    articles.set(url, {id: url, url, title, source, published, ...classify(title)});
  }
  return [...articles.values()];
}

async function readBounded(response) {
  const reader = response.body?.getReader();
  if (!reader) throw Error('No feed');
  const decoder = new TextDecoder('utf-8', {fatal: true});
  let total = 0;
  let xml = '';
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) return xml + decoder.decode();
      total += value.byteLength;
      if (total > byteLimit) {
        await reader.cancel();
        throw Error('Feed too large');
      }
      xml += decoder.decode(value, {stream: true});
    }
  } finally {
    reader.releaseLock();
  }
}

export function createNewsHandler({fetcher = fetch} = {}) {
  return async request => {
    if (request.method !== 'GET') return Response.json({error: 'Chỉ hỗ trợ tra cứu tin.'}, {status: 405, headers: {Allow: 'GET'}});
    try {
      const response = await fetcher(sources[source].feed, {
        signal: AbortSignal.timeout(5500), redirect: 'error', headers: {Accept: 'application/rss+xml, application/xml, text/xml'},
      });
      if (!response.ok) throw Error('Feed unavailable');
      const articles = parseNewsFeed(await readBounded(response)).filter(article =>
        Date.parse(article.published) <= Date.now());
      if (!articles.length) throw Error('Feed is empty');
      return Response.json({articles, checkedAt: new Date().toISOString()}, {
        headers: {'Cache-Control': 'public, max-age=60, s-maxage=600, stale-while-revalidate=120'},
      });
    } catch {
      return Response.json({error: 'Chưa đọc được RSS.'}, {status: 503, headers: {'Cache-Control': 'no-store'}});
    }
  };
}

export const handleNews = createNewsHandler();
