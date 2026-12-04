import {XMLParser, XMLValidator} from 'fast-xml-parser';
import {decodeHTML, decodeHTMLAttribute} from 'entities';
import {canonicalLink, classify, publisherImage, sources} from '../src/features/news/catalog.mjs';

const feeds = Object.entries(sources).filter(([, source]) => source.feed);
const byteLimit = 512_000;
const maxItems = 40;

function publishedDate(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim().replace(/\s+/g, ' ');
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

const asList = value => Array.isArray(value) ? value : value ? [value] : [];

function itemImage(value, source) {
  return asList(value)
    .filter(item => !item?.['@_type'] || /^image\//i.test(item['@_type']))
    .map(item => publisherImage(item?.['@_url'], source))
    .find(Boolean);
}

function descriptionImage(description, source) {
  if (typeof description !== 'string') return null;
  // Some publishers include the thumbnail in the RSS description, instead of a media field.
  const images = description.slice(0, 20_000).matchAll(/<img\b[^<>]*?\ssrc\s*=\s*(?:"([^"]+)"|'([^']+)')/gi);
  for (const image of images) {
    const url = publisherImage(decodeHTMLAttribute(image[1] ?? image[2]), source);
    if (url) return url;
  }
  return null;
}

export function parseNewsFeed(xml, source = 'gov') {
  if (/<!\s*(?:DOCTYPE|ENTITY)/i.test(xml) || XMLValidator.validate(xml) !== true) throw Error('Invalid RSS');
  const parsed = new XMLParser({parseTagValue: false, processEntities: true, ignoreAttributes: false}).parse(xml);
  const list = parsed?.rss?.channel?.item;
  const items = asList(list);
  const articles = new Map();
  for (const item of items.slice(0, maxItems)) {
    const url = canonicalLink(item.link, source);
    const published = publishedDate(item.pubDate);
    const title = typeof item.title === 'string' ? decodeHTML(item.title).replace(/\s+/g, ' ').trim().slice(0, 280) : '';
    if (!url || !published || !title || articles.has(url)) continue;
    const thumbnail = itemImage(item['media:thumbnail'], source) ?? descriptionImage(item.description, source);
    const image = itemImage(item['media:content'], source) ?? itemImage(item.enclosure, source) ?? thumbnail;
    articles.set(url, {id: url, url, title, source, published, image, thumbnail, ...classify(title)});
  }
  return [...articles.values()];
}

async function readBounded(response, limit) {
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
      if (total > limit) {
        await reader.cancel();
        throw Error('Feed too large');
      }
      xml += decoder.decode(value, {stream: true});
    }
  } finally {
    reader.releaseLock();
  }
}

async function fetchFeed(sourceId, {feed, feedByteLimit = byteLimit}, fetcher, now) {
  const response = await fetcher(feed, {
    signal: AbortSignal.timeout(7500), redirect: 'error',
    headers: {Accept: 'application/rss+xml, application/xml, text/xml'},
  });
  if (!response.ok) throw Error('Feed unavailable');
  const articles = parseNewsFeed(await readBounded(response, feedByteLimit), sourceId)
    .filter(article => Date.parse(article.published) <= now);
  if (!articles.length) throw Error('Feed is empty');
  return {sourceId, articles};
}

export function createNewsHandler({fetcher = fetch, now = Date.now} = {}) {
  return async request => {
    if (request.method !== 'GET') return Response.json({error: 'Chỉ hỗ trợ tra cứu tin.'}, {status: 405, headers: {Allow: 'GET'}});
    const timestamp = now();
    const results = await Promise.allSettled(feeds.map(([id, source]) => fetchFeed(id, source, fetcher, timestamp)));
    const loaded = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
    if (!loaded.length) return Response.json({error: 'Chưa đọc được RSS.'}, {
      status: 503, headers: {'Cache-Control': 'no-store'},
    });
    const articles = loaded.flatMap(entry => entry.articles).sort((a, b) => b.published.localeCompare(a.published));
    return Response.json({
      articles, checkedAt: new Date(timestamp).toISOString(), liveSources: loaded.map(entry => entry.sourceId),
    }, {headers: {'Cache-Control': loaded.length === feeds.length
      ? 'public, max-age=60, s-maxage=600, stale-while-revalidate=120'
      : 'public, max-age=30, s-maxage=60, stale-while-revalidate=60'}});
  };
}

export const handleNews = createNewsHandler();
