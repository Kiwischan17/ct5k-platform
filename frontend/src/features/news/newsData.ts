import {canonicalLink, fold, industries, publisherImage, sources, topics, type Industry, type SourceId, type Topic} from './catalog.mjs';
import archive from './snapshot.json';

export type Article = {
  id: string; url: string; title: string; source: SourceId; published: string;
  topics: Topic[]; industry: Industry; summary?: string; dataset?: string; featured?: boolean; image?: string; thumbnail?: string;
};
export type Filters = {
  query: string; source: string; topic: string; industry: string; range: string; dataset: string;
};
export type Follow = {topic: Topic; since: string};
export type Visit = {article: Article; at: string};

const dateFormat = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit'});
const dateLabel = new Intl.DateTimeFormat('vi-VN', {timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'medium'});
const day = 86_400_000;
const keys = {
  saved: 'ct5k.news.saved.v1', follows: 'ct5k.news.topics.v1', history: 'ct5k.news.history.v1',
};

export function localDay(value: string | number | Date): string {
  return dateFormat.format(new Date(value));
}
export function formatDate(value: string): string {
  return dateLabel.format(new Date(value));
}

export function readArticles(items: unknown): Article[] {
  if (!Array.isArray(items)) return [];
  return items.flatMap(item => {
    if (!item || typeof item !== 'object' || typeof item.source !== 'string' || !Object.hasOwn(sources, item.source)) return [];
    const url = canonicalLink(item.url, item.source);
    const headline = typeof item.title === 'string' ? item.title.trim().slice(0, 280) : '';
    const date = typeof item.published === 'string' ? Date.parse(item.published) : NaN;
    if (!url || !headline || !Number.isFinite(date)) return [];
    const tags: Topic[] = Array.isArray(item.topics)
      ? [...new Set((item.topics as unknown[]).filter((key: unknown): key is Topic => typeof key === 'string' && Object.hasOwn(topics, key)))]
      : [];
    return [{
      id: url, url, title: headline, source: item.source as SourceId, published: new Date(date).toISOString(),
      topics: tags.length ? tags : ['general'],
      industry: typeof item.industry === 'string' && Object.hasOwn(industries, item.industry) ? item.industry as Industry : 'economy',
      summary: typeof item.summary === 'string' ? item.summary.slice(0, 480) : undefined,
      
      featured: item.featured === true,
      image: publisherImage(item.image, item.source) ?? undefined,
      thumbnail: publisherImage(item.thumbnail, item.source) ?? undefined,
    }];
  });
}

export const snapshot = readArticles(archive);

export function mergeArticles(live: Article[], curated = snapshot) {
  const articles = new Map(live.map(article => [article.id, article]));
  for (const article of curated) {
    const current = articles.get(article.id);
    articles.set(article.id, current ? {...current, ...article, published: current.published, image: current.image ?? article.image,
      thumbnail: current.thumbnail ?? article.thumbnail} : article);
  }
  return [...articles.values()].sort((a, b) => b.published.localeCompare(a.published));
}

export function relatedDataset(article: Article) {
  // A dataset link requires direct evidence in the headline, not a broad
  // topic tag, an archived manual association, or a generic macro report.
  const title = fold(article.title);
  const direct = /\b(?:doanh nghiep (?:dang ky )?thanh lap moi|doanh nghiep moi thanh lap|thanh lap moi doanh nghiep|dang ky thanh lap (?:moi )?doanh nghiep|thanh lap (?:moi )?\d+(?: \d+)* (?:nghin |trieu )?doanh nghiep|\d+(?: \d+)* (?:nghin |trieu )?doanh nghiep (?:duoc )?thanh lap)\b/;
  const quantitative = /\b(?:so luong|so|them|gan|hon|vuot|tang|giam|ky luc|thang|quy|nam|nghin|trieu|\d+)\b/;
  // Exclude procedural guides and isolated company formation announcements.
  const procedural = /\b(?:thu tuc|ho so|huong dan|mau don|cach dang ky|le phi|giay phep|dieu kien thanh lap|thanh lap cong ty)\b/;
  return direct.test(title) && quantitative.test(title) && !procedural.test(title)
    ? 'nso-v05-01' : undefined;
}

export function getFilters(params: URLSearchParams): Filters {
  const valid = (key: string, values: object) => {
    const value = params.get(key) ?? '';
    return value && Object.hasOwn(values, value) ? value : '';
  };
  const range = params.get('range') ?? '';
  return {
    query: params.get('q')?.slice(0, 130) ?? '', source: valid('source', sources),
    topic: valid('topic', topics), industry: valid('industry', industries),
    range: ['7', '30', '90'].includes(range) ? range : '', dataset: params.get('dataset')?.slice(0, 100) ?? '',
  };
}

export function withinRange(article: Article, range: string, now = Date.now()) {
  if (!range) return true;
  const today = Date.parse(localDay(now));
  const published = Date.parse(localDay(article.published));
  return published <= today && published >= today - (Number(range) - 1) * day;
}

export function filterArticles(articles: Article[], f: Filters) {
  const words = fold(f.query).split(' ').filter(Boolean);
  return articles.filter(article => {
    if ((f.source && article.source !== f.source) || (f.topic && !article.topics.includes(f.topic as Topic))
      || (f.industry && article.industry !== f.industry) || (f.dataset && relatedDataset(article) !== f.dataset)
      || !withinRange(article, f.range)) return false;
    if (!words.length) return true;
    const haystack = fold([article.title, article.summary, sources[article.source].name, industries[article.industry],
      ...article.topics.map(key => topics[key].label)].join(' '));
    return words.every(word => haystack.includes(word));
  });
}

export function topicCounts(articles: Article[]) {
  return (Object.keys(topics) as Topic[]).map(topic => ({
    key: topic, label: topics[topic].label, count: articles.filter(article => article.topics.includes(topic)).length,
  })).sort((a, b) => b.count - a.count);
}

export function timeline(articles: Article[], days: number, now = Date.now()) {
  const today = Date.parse(localDay(now));
  const counts = new Map<string, number>();
  for (const article of articles) {
    const date = localDay(article.published);
    counts.set(date, (counts.get(date) ?? 0) + 1);
  }
  return Array.from({length: days}, (_, i) => {
    const date = new Date(today - (days - i - 1) * day).toISOString().slice(0, 10);
    return {key: date, label: date.slice(8, 10) + '/' + date.slice(5, 7), count: counts.get(date) ?? 0};
  });
}

export function readState() {
  const read = (key: string): unknown[] => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      return Array.isArray(value) ? value.slice(0, 150) : [];
    } catch {return [];}
  };
  const saved = readArticles(read(keys.saved));
  const follows = read(keys.follows).flatMap(item => {
    const follow = item as Partial<Follow> | null;
    return follow && follow.topic && Object.hasOwn(topics, follow.topic) && typeof follow.since === 'string'
      && Number.isFinite(Date.parse(follow.since)) ? [{topic: follow.topic, since: follow.since}] : [];
  });
  const history = read(keys.history).flatMap(item => {
    const visit = item as Partial<Visit> | null;
    const [article] = readArticles([visit?.article]);
    return article && typeof visit?.at === 'string' && Number.isFinite(Date.parse(visit.at)) ? [{article, at: visit.at}] : [];
  });
  return {saved, follows, history};
}

export function writeState(type: keyof typeof keys, value: unknown[]) {
  try {
    localStorage.setItem(keys[type], JSON.stringify(value.slice(0, 150)));
    return true;
  } catch {return false;}
}

export function downloadContext(article: Article) {
  const body = [
    article.title, `Nguồn: ${sources[article.source].name}`,
    `Ngày đăng: ${formatDate(article.published)}`,
    `Bài gốc: ${article.url}`,
    `Chủ đề: ${article.topics.map(key => topics[key].label).join(', ')}`,
    article.summary && `Bối cảnh: ${article.summary}`,
    'Phạm vi nguồn: thông tin bản tin và tóm tắt RSS (nếu có), không phải toàn văn. Kiểm chứng chi tiết tại bài gốc.',
  ].filter(Boolean).join('\n');
  const url = URL.createObjectURL(new Blob([body], {type: 'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = `CT5K-ngu-canh-AI-${localDay(article.published)}.txt`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
