import ModuleArt from '../../shared/components/ModuleArt';
import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {Link, useLocation, useNavigate, useSearchParams} from 'react-router-dom';
import {Glyph} from '../../shared/components/ui';
import {industries, sources, topics, type SourceId, type Topic} from './catalog.mjs';
import {
  downloadContext, filterArticles, formatDate, getFilters, mergeArticles, readArticles, readState,
  relatedDataset, timeline, topicCounts, withinRange, writeState,
  type Article, type Filters,
} from './newsData';
import './news.css';

const tabs = [
  {path: '/news', label: 'Bản tin', icon: 'newspaper'},
  {path: '/news/trends', label: 'Chủ đề nổi bật', icon: 'trending_up'},
  {path: '/news/analytics', label: 'Phân tích tin', icon: 'bar_chart'},
  {path: '/news/saved', label: 'Tin đã lưu', icon: 'bookmark'},
  {path: '/news/sources', label: 'Nguồn tin', icon: 'source'},
];
const number = new Intl.NumberFormat('vi-VN');
const checkedDate = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short',
});
const pageSize = 12;
const feedSources = Object.values(sources).filter(source => source.feed).length;

function urlFor(filters: Record<string, string>) {
  return '/news?' + new URLSearchParams(filters).toString();
}

type Feed = {items: Article[]; checkedAt: string | null; liveSources: SourceId[]; status: 'loading' | 'live' | 'archive'};
function useFeed() {
  const [feed, setFeed] = useState<Feed>({items: mergeArticles([]), checkedAt: null, liveSources: [], status: 'loading'});
  const running = useRef<AbortController | null>(null);

  async function refresh() {
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    setFeed(value => ({...value, status: 'loading'}));
    try {
      const response = await fetch('/api/news', {signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)])});
      if (!response.ok) throw Error('Feed unavailable');
      const body = await response.json();
      const live = readArticles(body.articles);
      if (!live.length) throw Error('Feed empty');
      const checkedAt = typeof body.checkedAt === 'string' && Number.isFinite(Date.parse(body.checkedAt)) ? body.checkedAt : new Date().toISOString();
      const liveSources = [...new Set(live.map(article => article.source))];
      if (!controller.signal.aborted) setFeed({items: mergeArticles(live), checkedAt, liveSources, status: 'live'});
    } catch {
      if (!controller.signal.aborted) setFeed(value => ({...value, status: 'archive'}));
    }
  }

  useEffect(() => {void refresh(); return () => running.current?.abort();}, []);
  return {...feed, refresh};
}

function Blank({icon, title, children}: {icon: string; title: string; children: ReactNode}) {
  return <section className="mk-empty">
    <span className="mk-icon"><Glyph name={icon}/></span>
    <h2>{title}</h2>
    <div>{children}</div>
  </section>;
}

function SourceLogo({id}: {id: SourceId}) {
  return <img className="mk-source-logo" src={`${import.meta.env.BASE_URL}news-sources/${sources[id].logo}`}
    alt="" width={38} height={38} decoding="async"/>;
}

function ArticlePhoto({article, variant = 'card'}: {article: Article; variant?: 'card' | 'hero' | 'rail'}) {
  const [broken, setBroken] = useState<string[]>([]);
  const compact = variant === 'rail';
  const candidates = compact ? [article.thumbnail, article.image] : [article.image, article.thumbnail];
  const image = candidates.find(url => url && !broken.includes(url));
  if (!image) return null;
  return <figure className={`mk-photo mk-photo-${variant}`}>
    <img src={image} alt="" decoding="async" loading={variant === 'hero' ? 'eager' : 'lazy'}
      fetchPriority={variant === 'hero' ? 'high' : undefined} referrerPolicy="no-referrer"
      onError={() => setBroken(urls => [...urls, image])}/>
    {!compact && <figcaption>Ảnh: {sources[article.source].short}</figcaption>}
  </figure>;
}

function ArticleTile({article, saved, onSave, onOpen, lead = false}: {
  article: Article; saved: boolean; onSave: (article: Article) => void; onOpen: (article: Article) => void; lead?: boolean;
}) {
  const dataset = relatedDataset(article);
  return <article className={`mk-article ${lead ? 'mk-lead' : ''}`}>
    <ArticlePhoto article={article} variant={lead ? 'hero' : 'card'}/>
    <div className="mk-article-copy">
      <div className="mk-article-head">
        <SourceLogo id={article.source}/>
        <div><strong>{sources[article.source].short}</strong><time dateTime={article.published}>{formatDate(article.published)}</time></div>
        <button type="button" className="mk-save" aria-pressed={saved}
          aria-label={saved ? 'Bỏ lưu tin' : 'Lưu tin'} title={saved ? 'Bỏ lưu tin' : 'Lưu tin'}
          onClick={() => onSave(article)}><Glyph name={saved ? 'bookmark_added' : 'bookmark_border'}/></button>
      </div>
      <h3><a href={article.url} target="_blank" rel="noreferrer" onClick={() => onOpen(article)}>{article.title}</a></h3>
      {article.summary && <p>{article.summary}</p>}
      <div className="mk-tags">
        {article.topics.slice(0, 3).map(topic => <Link key={topic} to={urlFor({topic})}>{topics[topic].label}</Link>)}
      </div>
      <div className="mk-article-actions">
        <a href={article.url} target="_blank" rel="noreferrer" onClick={() => onOpen(article)}
          aria-label={`Đọc bài gốc, ${article.title}`}>Đọc bài gốc <Glyph name="open_in_new"/></a>
        {dataset && <Link to={`/datasets/${dataset}`} title="Mở bộ V05.01 trong Kho dữ liệu">Dữ liệu liên quan</Link>}
        <Link to="/ai-assistant" state={{newsArticle: article}} aria-label={`Hỏi Tami về ${article.title}`}>Hỏi Tami <Glyph name="auto_awesome"/></Link>
        <button type="button" className="mk-context-download" onClick={() => downloadContext(article)} title="Tải thông tin nguồn và tóm tắt (.txt) để sử dụng với AI khác" aria-label={`Tải ngữ cảnh AI của ${article.title}`}>Tải ngữ cảnh AI <Glyph name="download"/></button>
      </div>
    </div>
  </article>;
}

function SearchFilters({filters, setFilter, clear}: {
  filters: Filters; setFilter: (name: string, value: string) => void; clear: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const active = [filters.topic, filters.industry, filters.source, filters.range].filter(Boolean).length;
  return <section className="mk-filters" aria-label="Tìm kiếm và lọc bản tin">
    <div className="mk-filter-top">
      <label className="mk-search">
        <Glyph name="search"/>
        <input type="search" aria-label="Tìm tin thị trường" value={filters.query} maxLength={130}
          onChange={event => setFilter('q', event.target.value)} placeholder="Tìm bài viết"/>
      </label>
      <button type="button" className="mk-button mk-filter-toggle" aria-expanded={expanded} aria-controls="mk-filter-fields"
        onClick={() => setExpanded(value => !value)}><Glyph name="tune"/> Bộ lọc{active > 0 ? ` (${active})` : ''}</button>
      {(filters.query || active > 0) && <button className="mk-inline" type="button" onClick={clear}>Xóa bộ lọc</button>}
    </div>
    <div className="mk-selects" id="mk-filter-fields" hidden={!expanded}>
      <label>Chủ đề<select value={filters.topic} onChange={event => setFilter('topic', event.target.value)}>
        <option value="">Tất cả chủ đề</option>
        {Object.entries(topics).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
      </select></label>
      <label>Lĩnh vực<select value={filters.industry} onChange={event => setFilter('industry', event.target.value)}>
        <option value="">Tất cả lĩnh vực</option>
        {Object.entries(industries).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>Nguồn tin<select value={filters.source} onChange={event => setFilter('source', event.target.value)}>
        <option value="">Tất cả nguồn</option>
        {Object.entries(sources).map(([key, source]) => <option key={key} value={key}>{source.short}</option>)}
      </select></label>
      <label>Thời gian<select value={filters.range} onChange={event => setFilter('range', event.target.value)}>
        <option value="">Mọi thời điểm</option>
        <option value="7">7 ngày gần đây</option>
        <option value="30">30 ngày gần đây</option>
        <option value="90">90 ngày gần đây</option>
      </select></label>
    </div>
  </section>;
}

function Pulse({items}: {items: Article[]}) {
  const windowItems = items.filter(article => withinRange(article, '7'));
  const counts = timeline(windowItems, 7);
  const max = Math.max(1, ...counts.map(entry => entry.count));
  return <Link className="mk-pulse" to="/news/analytics?range=7" aria-label={`Phân tích tin. Có ${windowItems.length} tin trong 7 ngày.`}>
    <div><span>Nhịp tin 7 ngày</span><strong>{number.format(windowItems.length)} <small>tin</small></strong></div>
    <div className="mk-pulse-bars" aria-hidden="true">{counts.map(entry =>
      <span key={entry.key} title={`${entry.label}: ${entry.count} tin`} style={{height: `${entry.count ? 12 + 88 * entry.count / max : 5}%`}}/>)}
    </div>
  </Link>;
}

export default function News() {
  const {pathname} = useLocation();
  const navigate = useNavigate();
  const activeTab = tabs.find(tab => tab.path === pathname.replace(/\/$/, '')) ?? tabs[0];
  const [params, setParams] = useSearchParams();
  const {items, checkedAt, liveSources, status, refresh} = useFeed();
  const [user, setUser] = useState(readState);
  const [notice, setNotice] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const [alerts, setAlerts] = useState(false);
  const filters = getFilters(params);
  const section = pathname.split('/').filter(Boolean)[1] ?? '';
  const followingOnly = params.get('following') === '1';
  const visible = useMemo(() => filterArticles(items, getFilters(params)), [items, params]);
  const follows = new Set(user.follows.map(entry => entry.topic));
  const matchingFollow = (article: Article) => article.topics.some(topic => follows.has(topic));
  const news = followingOnly ? visible.filter(matchingFollow) : visible;
  const newFollowed = items.filter(article => user.follows.some(entry =>
    article.topics.includes(entry.topic) && article.published > entry.since));
  const savedIds = new Set(user.saved.map(article => article.id));

  function setFilter(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setLimit(pageSize);
    setParams(next, {replace: true});
  }

  function clearFilters() {
    setLimit(pageSize);
    setParams({}, {replace: true});
  }

  function save(article: Article) {
    const saved = savedIds.has(article.id) ? user.saved.filter(item => item.id !== article.id) : [article, ...user.saved].slice(0, 150);
    setUser(state => ({...state, saved}));
    if (!writeState('saved', saved)) setNotice('Trình duyệt chưa lưu được tin sau khi tải lại trang.');
    else setNotice(savedIds.has(article.id) ? 'Đã bỏ lưu tin.' : 'Đã lưu tin.');
  }

  function open(article: Article) {
    const history = [{article, at: new Date().toISOString()}, ...user.history.filter(item => item.article.id !== article.id)].slice(0, 150);
    setUser(state => ({...state, history}));
    writeState('history', history);
  }

  function follow(topic: Topic) {
    const changed = follows.has(topic) ? user.follows.filter(item => item.topic !== topic)
      : [...user.follows, {topic, since: new Date().toISOString()}];
    setUser(state => ({...state, follows: changed}));
    if (!writeState('follows', changed)) setNotice('Trình duyệt chưa lưu được chủ đề sau khi tải lại trang.');
    else setNotice(follows.has(topic) ? `Đã bỏ theo dõi ${topics[topic].label}.` : `Đang theo dõi ${topics[topic].label}.`);
  }

  function clearAlerts() {
    const since = new Date().toISOString();
    const changed = user.follows.map(entry => ({...entry, since}));
    setUser(state => ({...state, follows: changed}));
    writeState('follows', changed);
  }

  const tile = (article: Article, lead = false) => <ArticleTile key={article.id} article={article} lead={lead}
    saved={savedIds.has(article.id)} onSave={save} onOpen={open}/>;
  const noFilters = !followingOnly && !Object.values(filters).some(Boolean);
  const lead = noFilters ? news.find(article => article.featured && article.image && withinRange(article, '7'))
    ?? news.find(article => article.image) ?? news.find(article => article.featured) ?? news[0] : null;
  const used = new Set([lead?.source]);
  const headlines = lead ? news.filter(article => {
    if (used.has(article.source)) return false;
    used.add(article.source);
    return true;
  }).slice(0, 5) : [];
  const featuredIds = new Set([lead?.id, ...headlines.map(article => article.id)]);
  const listed = news.filter(article => !featuredIds.has(article.id));
  const isHistory = params.get('view') === 'history';
  const personal = (isHistory ? user.history.map(item => item.article) : user.saved)
    .map(article => items.find(item => item.id === article.id) ?? article);
  const feedState = status === 'loading' ? 'Đang kiểm tra nguồn RSS…' : status === 'live' && checkedAt
    ? `${liveSources.length}/${feedSources} nguồn RSS (${checkedDate.format(new Date(checkedAt))})`
    : checkedAt ? `RSS tạm gián đoạn. Lần nhận tin gần nhất: ${checkedDate.format(new Date(checkedAt))}` : 'Bản tin đã lưu (04/12/2026)';

  return <div className="mk-page">
    <div className="mk-hero">
      <div>
        <div className="ct-module-kicker">NEWS</div><h1>Tin tức thị trường</h1>
        
      </div>
      {section === 'analytics' ? <Pulse items={items}/> : <div className="ct-news-art" aria-hidden="true"><ModuleArt kind="news"/></div>}
    </div>
    <nav className="mk-nav" aria-label="Điều hướng thị trường">
      <div className="mk-nav-select">
        <span className="mk-nav-leading" aria-hidden="true"><Glyph name={activeTab.icon}/></span>
        <select aria-label="Chọn mục tin tức" value={activeTab.path} onChange={event => navigate(event.target.value)}>
          {tabs.map(tab => <option key={tab.path} value={tab.path}>{tab.label}</option>)}
        </select>
        <span className="mk-nav-chevron" aria-hidden="true"><Glyph name="expand_more"/></span>
      </div>
    </nav>
    <div className="mk-status">
      <p role="status"><span className={status === 'live' ? 'mk-live' : ''}/>{feedState}</p>
      <div>
        <button className="mk-inline" type="button" onClick={() => setAlerts(value => !value)} aria-expanded={alerts} aria-controls="mk-alerts">
          <Glyph name="notifications"/> Tin theo dõi{newFollowed.length > 0 && <strong> {newFollowed.length}</strong>}
        </button>
        <button className="mk-inline" type="button" disabled={status === 'loading'} onClick={() => void refresh()}><Glyph name="refresh"/> Làm mới</button>
      </div>
    </div>
    {alerts && <section className="mk-alerts" id="mk-alerts" aria-label="Cập nhật theo chủ đề">
      <div className="mk-section-title"><h2>Tin theo chủ đề đang theo dõi</h2>
        <div className="ct-inline-actions">{newFollowed.length > 0 && <button className="mk-inline" type="button" onClick={clearAlerts}>Đánh dấu đã xem</button>}<button className="mk-inline" type="button" aria-label="Đóng thông báo" onClick={()=>setAlerts(false)}><Glyph name="close"/></button></div>
      </div>
      {follows.size === 0 ? <p>Chưa theo dõi chủ đề nào. <Link to="/news/trends">Chọn chủ đề</Link></p>
        : newFollowed.length > 0 ? <ul>{newFollowed.map(article => <li key={article.id}>
          <a href={article.url} target="_blank" rel="noreferrer" onClick={() => open(article)}>{article.title}</a>
          <small> {sources[article.source].short}, {formatDate(article.published)}</small>
        </li>)}</ul> : <p>Chưa có tin mới.</p>}
    </section>}
    {notice && <p className="mk-sr" role="status">{notice}</p>}

    {section === '' ? <>
      <SearchFilters filters={filters} setFilter={setFilter} clear={clearFilters}/>
      {filters.dataset && <div className="mk-context">
        <Glyph name="database"/>
        <span>Tin liên quan đến {filters.dataset === 'nso-v05-01' ? 'bộ V05.01 (Doanh nghiệp thành lập mới)' : 'bộ dữ liệu đang xem'}</span>
        <button className="mk-inline" onClick={() => setFilter('dataset', '')}>Bỏ phạm vi</button>
      </div>}
      <div className="mk-section-title mk-feed-title">
        <h2>{filters.dataset?"Tin liên quan":"Bản tin thị trường"} <small>{number.format(news.length)} tin</small></h2>
        <button className="mk-button" type="button" aria-pressed={followingOnly} onClick={() => setFilter('following', followingOnly ? '' : '1')}>
          <Glyph name="notifications"/> Đang theo dõi
        </button>
      </div>
      {lead && <div className="mk-feature">
        {tile(lead, true)}
        {headlines.length > 0 && <section className="mk-panel mk-headlines">
          <h2>Mới từ các nguồn</h2>
          <ul>{headlines.map(article => <li key={article.id}>
            <a href={article.url} target="_blank" rel="noreferrer" onClick={() => open(article)}>
              <ArticlePhoto article={article} variant="rail"/>
              <span className="mk-headline-copy">
                <small><SourceLogo id={article.source}/>{sources[article.source].short}, {formatDate(article.published)}</small>
                <strong>{article.title}</strong>
              </span>
            </a>
            <button className="mk-save" type="button" aria-pressed={savedIds.has(article.id)}
              aria-label={savedIds.has(article.id) ? 'Bỏ lưu tin' : 'Lưu tin'} onClick={() => save(article)}>
              <Glyph name={savedIds.has(article.id) ? 'bookmark_added' : 'bookmark_border'}/>
            </button>
          </li>)}</ul>
        </section>}
      </div>}
      {news.length > 0 ? <div className="mk-grid">{listed.slice(0, limit).map(article => tile(article))}</div>
        : <Blank icon="search_off" title={filters.dataset?"Chưa có tin phù hợp với bộ dữ liệu":"Không tìm thấy tin phù hợp"}>
          {!filters.dataset&&<p>{followingOnly && !follows.size ? 'Chọn chủ đề để xây dựng bản tin theo dõi.' : 'Thử đổi từ khóa hoặc bỏ bớt điều kiện lọc.'}</p>}
          {followingOnly && !follows.size ? <Link className="mk-button" to="/news/trends">Chọn chủ đề</Link>
            : <button className="mk-button" type="button" onClick={clearFilters}>{filters.dataset?"Xem tất cả tin":"Xóa bộ lọc"}</button>}
        </Blank>}
      {listed.length > limit && <div className="mk-more"><button className="mk-button" type="button" onClick={() => setLimit(value => value + pageSize)}>Xem thêm tin</button></div>}
    </> : section === 'trends' ? <Trends items={items} follows={follows} onFollow={follow} onOpen={open}/>
      : section === 'analytics' ? <>
        <SearchFilters filters={filters} setFilter={setFilter} clear={clearFilters}/>
        <Analytics items={visible} range={filters.range}/>
      </> : section === 'saved' ? <>
        <div className="mk-section-title mk-feed-title">
          <h2>{isHistory ? 'Bài đã mở' : 'Tin đã lưu'} <small>{number.format(personal.length)} tin</small></h2>
          <div className="mk-view-toggle" aria-label="Bộ sưu tập cá nhân">
            <button className="mk-button" aria-pressed={!isHistory} onClick={() => setParams({})}>Đã lưu</button>
            <button className="mk-button" aria-pressed={isHistory} onClick={() => setParams({view: 'history'})}>Đã mở</button>
          </div>
        </div>
        {personal.length ? <div className="mk-grid">{personal.map(article => tile(article))}</div>
          : <Blank icon={isHistory ? 'history' : 'bookmark_border'} title={isHistory ? 'Chưa có bài đã mở' : 'Chưa lưu tin nào'}>
            <Link className="mk-button" to="/news">Về bản tin</Link>
          </Blank>}
      </> : section === 'sources' ? <Sources items={items} status={status} liveSources={liveSources}/>
      : <Blank icon="search_off" title="Không tìm thấy mục này"><Link className="mk-button" to="/news">Về bản tin</Link></Blank>}
  </div>;
}

function Trends({items, follows, onFollow, onOpen}: {
  items: Article[]; follows: Set<Topic>; onFollow: (topic: Topic) => void; onOpen: (article: Article) => void;
}) {
  const recent = items.filter(article => withinRange(article, '30'));
  const counts = topicCounts(recent);
  return <div className="mk-trends">
    <div className="mk-section-title"><h2>Chủ đề trong 30 ngày</h2><small>Theo số tin được tổng hợp</small></div>
    <div className="mk-grid">{counts.map(item => <article className="mk-panel mk-topic" key={item.key}>
      <span className="mk-icon"><Glyph name={topics[item.key].icon}/></span>
      <div><h3><Link to={urlFor({topic: item.key, range: '30'})}>{item.label}</Link></h3><p>{item.count} tin</p></div>
      <button className="mk-button" aria-pressed={follows.has(item.key)} type="button" onClick={() => onFollow(item.key)}>
        {follows.has(item.key) ? 'Đang theo dõi' : 'Theo dõi'}
        <span className="mk-sr"> {item.label}</span>
      </button>
    </article>)}</div>
    {recent.length > 0 && <section className="mk-panel mk-timeline">
      <h2>Dòng thời gian tin mới</h2>
      <ol>{recent.slice(0, 8).map(article => <li key={article.id}>
        <time dateTime={article.published}>{formatDate(article.published)}</time>
        <a href={article.url} target="_blank" rel="noreferrer" onClick={() => onOpen(article)}>{article.title}</a>
        <small>{sources[article.source].short}</small>
      </li>)}</ol>
    </section>}
  </div>;
}

type Count = {key: string; label: string; count: number};
function Bars({data, filter}: {data: Count[]; filter: 'topic' | 'industry'}) {
  const maximum = Math.max(1, ...data.map(item => item.count));
  return <ul className="mk-horizontal">{data.map(item => <li key={item.key}>
    <Link to={urlFor({[filter]: item.key})}>{item.label}</Link>
    <span className="mk-track" aria-hidden="true"><span style={{width: `${100 * item.count / maximum}%`}}/></span>
    <strong>{item.count}</strong>
  </li>)}</ul>;
}

function Analytics({items, range}: {items: Article[]; range: string}) {
  if (!items.length) return <Blank icon="bar_chart" title="Chưa có tin trong phạm vi này"><p>Thử mở rộng thời gian hoặc bỏ bộ lọc.</p></Blank>;
  const days = range === '7' ? 7 : range === '90' ? 90 : 30;
  const daily = timeline(items, days);
  const activity = days !== 90 ? daily : daily.reduce<Count[]>((bins, item, index) => {
    if (index % 7 === 0) {
      const last = daily[Math.min(index + 6, daily.length - 1)];
      bins.push({key: item.key, label: `${item.label}-${last.label}`, count: 0});
    }
    bins[bins.length - 1].count += item.count;
    return bins;
  }, []);
  const max = Math.max(1, ...activity.map(entry => entry.count));
  const byTopic = topicCounts(items).filter(item => item.count);
  const byIndustry = Object.entries(industries).map(([key, label]) => ({
    key, label, count: items.filter(article => article.industry === key).length,
  })).filter(item => item.count).sort((a,b) => b.count - a.count);
  return <div className="mk-analytics">
    <div className="mk-kpis">
      <div><small>Tin trong phạm vi lọc</small><strong>{number.format(items.length)}</strong></div>
      <div><small>Nguồn xuất hiện</small><strong>{new Set(items.map(item => item.source)).size}</strong></div>
      <div><small>Chủ đề có tin</small><strong>{byTopic.length}</strong></div>
    </div>
    <section className="mk-panel">
      <h2>Tần suất đăng tin trong {days} ngày gần đây</h2>
      <p className="mk-muted">Đếm theo {days === 90 ? 'nhóm 7 ngày' : 'ngày'} công bố của nguồn, giờ Việt Nam.</p>
      <div className={`mk-frequency ${days === 30 ? 'is-long' : days === 90 ? 'is-week' : ''}`} aria-label="Số tin theo ngày">
        {activity.map((item, index) => <div key={item.key} aria-label={`${item.label}: ${item.count} tin`}>
          <span className="mk-frequency-bar" title={`${item.label}: ${item.count} tin`}
            style={{height: `${100 * item.count / max}%`}}>{item.count > 0 && <strong>{item.count}</strong>}</span>
          {(days === 7 || index % (days === 30 ? 5 : 3) === 0 || index === activity.length - 1) && <small>{item.label}</small>}
        </div>)}
      </div>
      <details className="mk-count-table"><summary>Xem số tin theo kỳ</summary><ul>
        {activity.map(item => <li key={item.key}>{item.label}: {item.count} tin</li>)}
      </ul></details>
    </section>
    <div className="mk-columns">
      <section className="mk-panel"><h2>Phân bố theo chủ đề</h2><Bars data={byTopic} filter="topic"/><p className="mk-muted">Một tin có thể xuất hiện ở nhiều chủ đề.</p></section>
      <section className="mk-panel"><h2>Phân bố theo lĩnh vực</h2><Bars data={byIndustry} filter="industry"/></section>
    </div>
  </div>;
}

function Sources({items, status, liveSources}: {items: Article[]; status: Feed['status']; liveSources: SourceId[]}) {
  return <>
    <div className="mk-section-title mk-feed-title"><h2>Danh mục nguồn tin</h2></div>
    <div className="mk-grid">
      {(Object.entries(sources) as [SourceId, (typeof sources)[SourceId]][]).map(([key, source]) => {
        const count = items.filter(article => article.source === key).length;
        const mode = source.feed ? status === 'loading' ? 'Đang kiểm tra RSS'
          : status === 'live' && liveSources.includes(key) ? 'RSS đang cập nhật' : 'Bản tin đã lưu'
          : 'Tin chọn lọc';
        return <article className="mk-panel mk-source" key={key}>
          <SourceLogo id={key}/>
          <h3>{source.name}</h3>
          <p>{source.description}</p>
          <small>{mode} ({count} tin)</small>
          <div className="mk-article-actions">
            <Link to={urlFor({source: key})}>Tin từ nguồn này</Link>
            <a href={source.url} target="_blank" rel="noreferrer">Trang nguồn <Glyph name="open_in_new"/></a>
            {source.rssPage && <a href={source.rssPage} target="_blank" rel="noreferrer">Thông tin RSS</a>}
          </div>
        </article>;
      })}
    </div>
  </>;
}
