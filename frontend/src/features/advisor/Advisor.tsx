import {lazy, Suspense, useEffect, useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {Glyph} from '../../shared/components/ui';
import {fmt} from '../analytics/engine';
import {normalize, options, period, provider, readSelection, type Metadata} from '../datasets/dataSource';
import {analyze, type Answer, type Operation} from './analyze';
import {exportWord, reportText, uniqueCitations} from './Report';
import {systemSource, tableFields, uploadedSource, type Source} from './sources';
import './advisor.css';

const AdvisorChart = lazy(() => import('./AdvisorChart'));
const demoQuestions = [
  'Số doanh nghiệp thành lập mới năm 2025 tăng bao nhiêu so với 2024?',
  'Xu hướng số doanh nghiệp thành lập mới giai đoạn 2016–2025?',
  'Nên xem thông tin nào để ra quyết định?',
];

type Exchange = {id: string; question: string; answer: Answer};
type Panel = 'sources' | 'chat' | 'studio';
type Study = {exchange: Exchange; title: string; text: string};

async function geminiNote(question: string, answer: Answer, intent: 'advisor' | 'report', history: Exchange[] = []) {
  const response = await fetch('/api/m4', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    signal: AbortSignal.timeout(22_000),
    body: JSON.stringify({
      intent, question, answer: answer.text.slice(0, 2200),
      history: history.slice(-4).map(turn => ({question: turn.question.slice(0, 1000), answer: `${turn.answer.text}\n${turn.answer.ai ?? ''}`.slice(0, 1800)})),
      evidence: answer.evidence.slice(0, 8).map(item =>
        `${item.label} · ${item.value} · ${item.citation.title} · ${item.citation.reference ?? ''}`.slice(0, 1000),
      ),
    }),
  });
  const body = await response.json();
  if (!response.ok || typeof body.text !== 'string') throw Error(body.error ?? 'Tạm thời chưa có phần diễn giải Gemini.');
  return body.text as string;
}

function EvidenceList({answer}: {answer: Answer}) {
  if (!answer.evidence.length) return null;
  const excerpts = answer.evidence.some(item => typeof item.value === 'string');
  if (excerpts) return <div className="m4-quotes">{answer.evidence.map((item, index) =>
    <blockquote key={index}>
      <p>{String(item.value)}</p>
      <cite>{item.citation.title} · {item.citation.reference}</cite>
    </blockquote>)}</div>;

  return <div className="m4-table" tabIndex={0} aria-label="Bảng số liệu và nguồn">
    <table>
      <thead><tr><th scope="col">Kỳ / chỉ tiêu</th><th scope="col">Giá trị</th><th scope="col">Đối chiếu</th></tr></thead>
      <tbody>{answer.evidence.map((item, index) =>
        <tr key={index}>
          <th scope="row">{item.label}</th>
          <td>{fmt(item.value)}</td>
          <td>{item.citation.href
            ? <Link to={item.citation.href} aria-label={`Mở ${item.citation.title} · ${item.citation.reference}`}>{item.citation.reference}</Link>
            : item.citation.reference}</td>
        </tr>)}</tbody>
    </table>
  </div>;
}

function SourcePreview({source}: {source: Source}) {
  return <details className="m4-preview">
    <summary>Xem trước nguồn</summary>
    {source.kind === 'table' ? <>
      <div className="m4-table" tabIndex={0} aria-label="Bảng xem trước"><table>
        <thead><tr>{source.fields.slice(0, 4).map(field => <th key={field.key} scope="col">{field.label}</th>)}</tr></thead>
        <tbody>{source.rows.slice(0, 5).map((row, index) => <tr key={index}>{source.fields.slice(0, 4).map(field =>
          <td key={field.key}>{fmt(row[field.key])}</td>)}</tr>)}</tbody>
      </table></div>
      {source.metadata?.sourceUrl &&
        <a className="m4-link" href={source.metadata.sourceUrl} target="_blank" rel="noreferrer">Nguồn công bố PX-Web</a>}
    </> : <blockquote><p>{source.passages[0]?.text}</p><cite>{source.passages[0]?.location}</cite></blockquote>}
  </details>;
}

export default function Advisor() {
  const [params] = useSearchParams();
  const dataset = params.get('dataset');
  const routeQuery = params.toString();
  const [catalog, setCatalog] = useState<Metadata[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [activeId, setActiveId] = useState('');
  const [choice, setChoice] = useState('');
  const [loadingSource, setLoadingSource] = useState(false);
  const [sourceError, setSourceError] = useState('');
  const [panel, setPanel] = useState<Panel>('chat');
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [focused, setFocused] = useState<Exchange | null>(null);
  const [question, setQuestion] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [cloudOn, setCloudOn] = useState(false);
  const [cloudAvailable, setCloudAvailable] = useState(false);
  const [metric, setMetric] = useState('');
  const [group, setGroup] = useState('');
  const [operation, setOperation] = useState<Operation | ''>('');
  const [report, setReport] = useState<Study | null>(null);
  const [reportBusy, setReportBusy] = useState(false);
  const [studioMessage, setStudioMessage] = useState('');
  const conversation = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const reportPanel = useRef<HTMLElement>(null);

  useEffect(() => {
    let current = true;
    setLoadingSource(true);
    setSourceError('');
    async function load() {
      try {
        const inventory = await provider.list();
        if (!current) return;
        setCatalog(inventory);
        const starter = inventory.find(item => item.id === dataset) ?? inventory[0];
        if (!starter) return;
        const keys = starter.columns.filter(field => field.filter ?? ['dimension', 'time'].includes(field.role)).map(field => field.key);
        const selection = dataset === starter.id ? readSelection(new URLSearchParams(routeQuery), 'd.', keys) : {};
        const source = await systemSource(starter, selection);
        if (!current) return;
        setSources(items => [...items.filter(item => item.id !== source.id), source]);
        setSelected(ids => [...new Set([...ids, source.id])]);
        setActiveId(source.id);
        setMetric('');
        setGroup('');
        setChoice(starter.id);
      } catch (error) {
        if (current) setSourceError(error instanceof Error ? error.message : 'Không đọc được kho dữ liệu.');
      } finally {
        if (current) setLoadingSource(false);
      }
    }
    void load();
    return () => {current = false;};
  }, [dataset, routeQuery]);

  useEffect(() => {
    const abort = new AbortController();
    fetch('/api/m4', {signal: abort.signal}).then(response => response.json())
      .then(body => setCloudAvailable(body.available === true)).catch(() => {});
    return () => abort.abort();
  }, []);

  useEffect(() => {
    const thread = conversation.current;
    const last = thread?.querySelector('.m4-exchange:last-of-type');
    if (thread && last) {
      thread.scrollTop += last.getBoundingClientRect().top - thread.getBoundingClientRect().top - 12;
    }
  }, [exchanges.length, panel]);

  const reportId = report?.exchange.id;
  useEffect(() => {
    if (reportId) reportPanel.current?.scrollIntoView({block: 'nearest'});
  }, [reportId]);

  const usedSources = sources.filter(source => selected.includes(source.id));
  const active = usedSources.find(source => source.id === activeId) ?? usedSources[0];
  const fields = active?.kind === 'table' ? tableFields(active) : undefined;
  const dimension = fields?.dimensions[0];
  const groups = active?.kind === 'table' && dimension ? options(active.rows, dimension.key).slice(0, 250) : [];
  const latest = focused ?? exchanges.at(-1);

  function chooseSource(id: string) {
    setSelected(ids => [...new Set([...ids, id])]);
    setActiveId(id);
    setMetric('');
    setGroup('');
  }

  function toggleSource(id: string) {
    if (selected.includes(id)) {
      setSelected(ids => ids.filter(item => item !== id));
      if (id === active?.id) {
        setActiveId(selected.find(item => item !== id) ?? '');
        setMetric('');
        setGroup('');
      }
    } else chooseSource(id);
  }

  async function addSystem() {
    const metadata = catalog.find(item => item.id === choice);
    if (!metadata || loadingSource) return;
    setLoadingSource(true);
    setSourceError('');
    try {
      const source = await systemSource(metadata);
      setSources(items => [...items.filter(item => item.id !== source.id), source]);
      chooseSource(source.id);
    } catch (reason) {
      setSourceError(reason instanceof Error ? reason.message : 'Không thêm được nguồn.');
    } finally {
      setLoadingSource(false);
    }
  }

  async function addFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || loadingSource) return;
    setLoadingSource(true);
    setSourceError('');
    try {
      const source = await uploadedSource(file);
      setSources(items => [...items, source]);
      chooseSource(source.id);
    } catch (reason) {
      setSourceError(reason instanceof Error ? reason.message : 'Không đọc được tệp.');
    } finally {
      setLoadingSource(false);
    }
  }

  async function ask(raw: string, mode?: Operation) {
    const content = raw.trim();
    if (!content || busy) return;
    if (!active) {
      setMessage('Hãy chọn ít nhất một nguồn trước khi đặt câu hỏi.');
      setPanel('sources');
      return;
    }
    setPanel('chat');
    setQuestion('');
    setMessage('');
    setBusy(true);
    try {
      const previous = /^(con|the con|vay|tiep theo)\b/.test(normalize(content))
        ? exchanges.filter(item => item.answer.datasetId === active.id && item.answer.context).at(-1)?.answer
        : undefined;
      const answer = analyze(usedSources, active.id, content, {
        metric, group, operation: mode, dimension: dimension?.key, previous: previous?.context,
      });
      const exchange = {id: crypto.randomUUID(), question: content, answer};
      setFocused(null);
      setExchanges(items => [...items, exchange]);
      if (cloudOn && cloudAvailable) {
        try {
          const ai = await geminiNote(content, answer, 'advisor', exchanges);
          setExchanges(items => items.map(item => item.id === exchange.id ? {...item, answer: {...answer, ai}} : item));
        } catch (reason) {
          setMessage(reason instanceof Error ? reason.message : 'Tạm thời chưa có phần diễn giải Gemini.');
        }
      }
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Chưa thể phân tích câu hỏi.');
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(question);
  }

  function pin(exchange: Exchange) {
    setFocused(exchange);
    setPanel('studio');
  }

  async function makeReport(exchange: Exchange) {
    if (reportBusy) return;
    setStudioMessage('');
    setPanel('studio');
    const {answer} = exchange;
    const title = `Báo cáo phân tích · ${sources.find(source => source.id === answer.datasetId)?.title ?? 'CT5K'}`;
    setReport({exchange, title, text: reportText(exchange.question, answer)});
    if (cloudOn && cloudAvailable) {
      setReportBusy(true);
      try {
        const note = await geminiNote(exchange.question, answer, 'report', exchanges.slice(0, Math.max(0, exchanges.findIndex(item => item.id === exchange.id))));
        setReport(item => item?.exchange.id === exchange.id
          ? {...item, text: `${item.text}\n\n**Gợi ý diễn giải cho báo cáo**\n${note}`} : item);
      } catch (reason) {
        setStudioMessage(reason instanceof Error ? reason.message : 'Tạm thời chưa có phần diễn giải Gemini.');
      } finally {
        setReportBusy(false);
      }
    }
  }

  const runLabels: Record<Operation, string> = {
    lookup: 'Tra cứu năm gần nhất', compare: 'So sánh hai năm gần nhất',
    trend: 'Xu hướng theo năm', summary: 'Thống kê mô tả', guide: 'Nên xem thông tin nào để ra quyết định?',
  };
  const suggestions = active?.kind === 'table' && active.metadata?.id === 'nso-v05-01' ? demoQuestions
    : active?.kind === 'table' ? [runLabels.summary, runLabels.guide] : [];
  const panes = [
    {key: 'sources', title: 'Nguồn', icon: 'folder_open'},
    {key: 'chat', title: 'Hội thoại', icon: 'chat_bubble_outline'},
    {key: 'studio', title: 'Studio', icon: 'auto_awesome_motion'},
  ] as const;

  return <div className="m4-page">
    <div className="m4-heading">
      <div>
        <h1>Trợ lý dữ liệu AI</h1>
        <p>Đặt câu hỏi từ dữ liệu và lưu phần phân tích thành báo cáo.</p>
      </div>
      <div className="m4-ai-state">
        {cloudAvailable ? <label><input type="checkbox" checked={cloudOn} onChange={e => setCloudOn(e.target.checked)}/> Dùng Gemini</label>
          : <span><Glyph name="calculate"/> Phân tích từ nguồn</span>}
        {cloudOn && <small>Gửi câu hỏi và phần dữ liệu trích dẫn đến Gemini.</small>}
      </div>
    </div>
    <nav className="m4-mobile-nav" aria-label="Khu vực làm việc">
      {panes.map(item => <button key={item.key} aria-pressed={panel === item.key} onClick={() => setPanel(item.key)}>
        <Glyph name={item.icon}/> {item.title}
      </button>)}
    </nav>
    <div className="m4-layout" data-panel={panel}>
      <section className="m4-pane m4-sources" aria-labelledby="m4-sources-title">
        <div className="m4-pane-title"><Glyph name="folder_open"/><h2 id="m4-sources-title">Nguồn dữ liệu</h2><span>{usedSources.length}</span></div>
        <div className="m4-pane-body">
          <label className="m4-field">Kho dữ liệu CT5K
            <select value={choice} onChange={event => setChoice(event.target.value)} disabled={loadingSource || !catalog.length}>
              {!catalog.length && <option value="">Chưa có bộ dữ liệu</option>}
              {catalog.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>
          <button className="m4-button" disabled={!choice || loadingSource} onClick={addSystem}>
            <Glyph name="add"/> Thêm từ kho
          </button>
          <label className="m4-button m4-upload">
            <Glyph name="upload_file"/> Thêm tệp của bạn
            <input type="file" accept=".csv,.xlsx,.pdf,.docx,.txt,.md" onChange={addFile} disabled={loadingSource}/>
          </label>
          <small className="m4-muted">CSV, XLSX, PDF, DOCX, TXT, MD</small>
          {loadingSource && <p className="m4-muted" role="status">Đang đọc nguồn…</p>}
          {sourceError && <p className="m4-error" role="alert">{sourceError}</p>}
          {sources.map(source => <article key={source.id} className={`m4-source ${active?.id === source.id ? 'is-active' : ''}`}>
            <label className="m4-source-check">
              <input type="checkbox" checked={selected.includes(source.id)} onChange={() => toggleSource(source.id)}/>
              <strong>{source.title}</strong>
            </label>
            <p className="m4-muted">{source.kind === 'table'
              ? `${source.metadata ? period(source.metadata) + ' · ' : ''}${fmt(source.rows.length)} dòng`
              : `${fmt(source.passages.length)} đoạn văn bản`}</p>
            {active?.id !== source.id && <button className="m4-inline" onClick={() => chooseSource(source.id)}>Dùng làm nguồn chính</button>}
            {active?.id === source.id && usedSources.length > 1 && <span className="m4-muted">Nguồn chính</span>}
            <SourcePreview source={source}/>
          </article>)}
        </div>
      </section>

      <section className="m4-pane m4-chat" aria-labelledby="m4-chat-title">
        <div className="m4-pane-title"><Glyph name="chat_bubble_outline"/><h2 id="m4-chat-title">Hội thoại</h2></div>
        <div className="m4-conversation" ref={conversation} aria-live="polite">
          {!exchanges.length && <div className="m4-welcome">
            <span className="m4-welcome-icon"><Glyph name="insights"/></span>
            <h3>Bạn muốn biết gì từ dữ liệu?</h3>
            <p>{active?.kind === 'document' ? 'Hỏi theo một từ khóa xuất hiện trong tài liệu.' : 'Thử tra cứu một năm, so sánh hai kỳ hoặc tìm xu hướng.'}</p>
            <div className="m4-prompts">{suggestions.map(item => <button disabled={busy} key={item} onClick={() => void ask(item)}>{item}</button>)}</div>
          </div>}
          {exchanges.map(exchange => <article className="m4-exchange" key={exchange.id}>
            <p className="m4-question">{exchange.question}</p>
            <div className="m4-answer">
              <h3>{exchange.answer.title}</h3>
              <p>{exchange.answer.text}</p>
              <EvidenceList answer={exchange.answer}/>
              <p className="m4-muted">Nguồn · {exchange.answer.source.href
                ? <Link className="m4-link" to={exchange.answer.source.href}>{exchange.answer.source.title}</Link>
                : exchange.answer.source.title} · {exchange.answer.source.publisher}</p>
              {exchange.answer.ai && <div className="m4-ai-note"><strong>Diễn giải Gemini</strong><div style={{whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>{exchange.answer.ai}</div></div>}
              {exchange.answer.limits.map(note => <p className="m4-muted" key={note}>{note}</p>)}
              <div className="m4-reply-actions">
                <button className="m4-inline" onClick={() => pin(exchange)}>Xem trong Studio</button>
                <button className="m4-inline" disabled={reportBusy} onClick={() => void makeReport(exchange)}>Tạo báo cáo</button>
              </div>
            </div>
          </article>)}
          {busy && <p className="m4-muted" role="status">Đang xử lý câu hỏi…</p>}
          {message && <p className="m4-error" role="status">{message}</p>}
        </div>
        <form className="m4-composer" onSubmit={submit}>
          <label htmlFor="m4-question">Câu hỏi</label>
          <div>
            <textarea id="m4-question" ref={composer} value={question} maxLength={1000} rows={2}
              onChange={event => setQuestion(event.target.value)}
              placeholder="Ví dụ: Số doanh nghiệp năm 2025 thay đổi thế nào?"/>
            <button type="submit" className="m4-button m4-primary" disabled={busy || !question.trim()} aria-label="Gửi câu hỏi">
              <Glyph name="send"/><span>Gửi</span>
            </button>
          </div>
          {active && <small className="m4-muted">Nguồn chính · {active.title}</small>}
        </form>
      </section>

      <section className="m4-pane m4-studio" aria-labelledby="m4-studio-title">
        <div className="m4-pane-title"><Glyph name="auto_awesome_motion"/><h2 id="m4-studio-title">Studio</h2></div>
        <div className="m4-pane-body">
          <section className="m4-tool">
            <h3><Glyph name="monitoring"/> Data Advisor</h3>
            {fields?.measures.length ? <>
              <label className="m4-field">Chỉ tiêu
                <select value={metric} onChange={e => setMetric(e.target.value)}>
                  <option value="">Theo câu hỏi</option>
                  {fields.measures.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
                </select>
              </label>
              {groups.length > 0 && <label className="m4-field">Nhóm
                <select value={group} onChange={e => setGroup(e.target.value)}>
                  <option value="">Theo câu hỏi</option>
                  {groups.map(item => <option key={item}>{item}</option>)}
                </select>
              </label>}
              <label className="m4-field">Cách phân tích
                <select value={operation} onChange={e => setOperation(e.target.value as Operation | '')}>
                  <option value="">Chọn một cách phân tích</option>
                  {Object.entries(runLabels).filter(([key]) => fields.time || ['summary', 'guide'].includes(key))
                    .map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <button className="m4-button" disabled={!operation || busy} onClick={() => operation && void ask(runLabels[operation], operation)}>
                Chạy phân tích
              </button>
            </> : <p className="m4-muted">Chọn một nguồn dạng bảng để dùng công cụ phân tích.</p>}
            {latest && <div className="m4-studio-result">
              <strong>{latest.answer.title}</strong>
              <p>{latest.answer.text}</p>
              {latest.answer.chart && <Suspense fallback={<p className="m4-muted">Đang tải biểu đồ…</p>}><AdvisorChart answer={latest.answer}/></Suspense>}
              <EvidenceList answer={latest.answer}/>
              {latest.answer.next.slice(0, 2).map(item => <button key={item} className="m4-inline" disabled={busy}
                onClick={() => {setQuestion(item); setPanel('chat'); requestAnimationFrame(() => composer.current?.focus());}}>{item}</button>)}
            </div>}
          </section>
          <section className="m4-tool">
            <h3><Glyph name="description"/> AI Report</h3>
            <p className="m4-muted">{latest ? 'Dùng kết quả đang xem để tạo báo cáo.' : 'Báo cáo sẽ dùng kết quả từ Hội thoại hoặc Data Advisor.'}</p>
            <button className="m4-button" disabled={!latest || reportBusy} onClick={() => latest && void makeReport(latest)}>Tạo báo cáo</button>
          </section>
          {report && <section className="m4-tool m4-report" ref={reportPanel}>
            <h3>Báo cáo phân tích</h3>
            <label className="m4-field">Tiêu đề báo cáo<input value={report.title} onChange={e => setReport({...report, title: e.target.value})}/></label>
            <label className="m4-field">Nội dung báo cáo<textarea rows={8} value={report.text} onChange={e => setReport({...report, text: e.target.value})}/></label>
            <details className="m4-preview"><summary>Nguồn tham chiếu</summary><ul>
              {uniqueCitations(report.exchange.answer).map(citation => <li key={citation.id + citation.reference}>
                {citation.href ? <Link to={citation.href}>{citation.title}</Link> : citation.title} · {citation.reference}
              </li>)}
            </ul></details>
            <div className="m4-reply-actions">
              <button className="m4-button" onClick={() => void exportWord(report.title, report.text, report.exchange.answer).catch(() => setStudioMessage('Chưa thể xuất tệp Word.'))}>Tải Word</button>
              <button className="m4-button" onClick={() => window.print()}>In / lưu PDF</button>
            </div>
            {reportBusy && <p className="m4-muted" role="status">Đang bổ sung diễn giải Gemini…</p>}
            {studioMessage && <p className="m4-error" role="status">{studioMessage}</p>}
          </section>}
        </div>
      </section>
    </div>
    {report && <article className="m4-print">
      <h1>{report.title}</h1>
      <p>{report.text.replace(/\*\*/g, '')}</p>
      <h2>Số liệu và bằng chứng</h2>
      <EvidenceList answer={report.exchange.answer}/>
      <h2>Nguồn tham chiếu</h2>
      <ul>{uniqueCitations(report.exchange.answer).map(citation => <li key={citation.id + citation.reference}>
        {citation.title} · {citation.publisher} · {citation.reference}
      </li>)}</ul>
    </article>}
  </div>;
}
