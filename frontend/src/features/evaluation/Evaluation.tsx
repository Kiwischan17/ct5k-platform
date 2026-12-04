import {useState, type ReactNode} from 'react';
import {Link, NavLink, Route, Routes, useNavigate, useParams} from 'react-router-dom';
import {Glyph} from '../../shared/components/ui';
import {SpiAssessment, spiDimensions, type SpiResult, type SpiSector} from './SpiAssessment';
import esgReport from './esg-vnm-2024.json';
import './evaluation.css';

const models = {
  spi: {
    name: 'Chỉ số tiềm năng ngành',
    desc: 'Đánh giá tương đối các ngành cùng cấp dựa trên quy mô, tăng trưởng, ổn định, hiệu quả kinh tế và triển vọng thị trường.',
    icon: 'monitoring',
    availability: 'Tính từ dữ liệu của bạn',
  },
  esg: {
    name: 'Đánh giá ESG doanh nghiệp',
    desc: 'Tra cứu điểm môi trường, xã hội và quản trị, cùng bằng chứng theo từng chỉ tiêu trong kết quả nghiên cứu của nhóm.',
    icon: 'eco',
    availability: 'Kết quả nghiên cứu có sẵn',
  },
};
type ModelId = keyof typeof models;

const pillars = {E: 'Môi trường', S: 'Xã hội', G: 'Quản trị'};
const evidenceStatus: Record<string, string> = {
  supported: 'Có bằng chứng hỗ trợ',
  insufficient: 'Chưa đủ bằng chứng',
  contradicted: 'Bằng chứng mâu thuẫn',
};
const displayNumber = new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 2});
const format = (value: number | null) => value === null ? '—' : displayNumber.format(value);

function Heading({title, children, label}: {title: string; children: ReactNode; label?: string}) {
  return <div className="ev-heading">
    {label && <p className="ev-kicker">{label}</p>}
    <h1>{title}</h1>
    <p>{children}</p>
  </div>;
}

export function EvaluationLibrary() {
  return <div className="ev-page">
    <Heading title="Mô hình đánh giá">
      Tìm mô hình phù hợp để đánh giá tiềm năng ngành hoặc tra cứu kết quả ESG doanh nghiệp.
    </Heading>
    <div className="ev-models">
      {(Object.entries(models) as [ModelId, typeof models[ModelId]][]).map(([id, model]) =>
        <Link key={id} className="ev-model" to={`/evaluation/${id}`}>
          <span className="ev-icon"><Glyph name={model.icon}/></span>
          <span className="ev-kicker">{id.toUpperCase()}</span>
          <h2>{model.name}</h2>
          <p>{model.desc}</p>
          <span className="ev-chip">{model.availability}</span>
        </Link>
      )}
    </div>
  </div>;
}

const tabs = [
  ['', 'Tổng quan'],
  ['results', 'Kết quả'],
  ['compare', 'So sánh'],
  ['methodology', 'Phương pháp'],
] as const;

export function EvaluationModel() {
  const {modelId} = useParams();
  const [spi, setSpi] = useState<SpiResult | null>(null);
  const navigate = useNavigate();

  if (modelId !== 'spi' && modelId !== 'esg') {
    return <Empty title="Không tìm thấy mô hình"><Link to="/evaluation">Về thư viện mô hình</Link></Empty>;
  }

  const model = models[modelId];
  const path = `/evaluation/${modelId}`;
  const isSpi = modelId === 'spi';
  return <div className="ev-page">
    <Link className="ev-back" to="/evaluation"><Glyph name="chevron_left"/> Thư viện mô hình</Link>
    <Heading title={model.name} label={modelId.toUpperCase()}>{model.desc}</Heading>
    <nav className="ev-tabs" aria-label="Nội dung mô hình">
      {tabs.map(([slug, title]) =>
        <NavLink end={slug !== 'results'} key={slug} to={slug ? `${path}/${slug}` : path}>{title}</NavLink>
      )}
      {isSpi && <NavLink to={`${path}/assess`}>Tự đánh giá</NavLink>}
    </nav>
    <Routes>
      <Route index element={<Overview id={modelId}/>}/>
      <Route path="results" element={isSpi ? <SpiResults result={spi}/> : <EsgResults/>}/>
      <Route path="results/:entityId" element={isSpi ? <SpiProfile result={spi}/> : <EsgProfile/>}/>
      <Route path="compare" element={isSpi ? <SpiCompare result={spi}/> : <EsgCompare/>}/>
      <Route path="methodology" element={<Methodology id={modelId}/>}/>
      <Route path="assess" element={isSpi
        ? <SpiAssessment onResult={result => {setSpi(result); navigate(`${path}/results`);}}/>
        : <Empty title="Tra cứu kết quả ESG">
            <p>Phiên bản này hiển thị báo cáo nghiên cứu đã tính sẵn.</p>
            <Link className="ev-button ev-primary" to={`${path}/results`}>Xem báo cáo ESG</Link>
          </Empty>}/>
      <Route path="*" element={<Empty title="Không tìm thấy nội dung"><Link to={path}>Về tổng quan</Link></Empty>}/>
    </Routes>
  </div>;
}

function Empty({title, children}: {title: string; children: ReactNode}) {
  return <section className="ev-panel ev-empty"><h2>{title}</h2>{children}</section>;
}

function Overview({id}: {id: ModelId}) {
  const spi = id === 'spi';
  return <section className="ev-panel">
    <h2>{spi ? 'SPI đo lường điều gì?' : 'Báo cáo ESG hiện có'}</h2>
    {spi
      ? <p>SPI tổng hợp năm nhóm chỉ tiêu thành điểm 0–100. Kết quả phản ánh vị trí của mỗi ngành trong tập so sánh đã chọn.</p>
      : <p>Hồ sơ Vinamilk (VNM) năm 2024 gồm điểm tổng, ba điểm trụ cột và chi tiết chấm điểm theo bộ tiêu chí VNSI của nhóm.</p>}
    <div className="ev-actions">
      <Link className="ev-button ev-primary" to={spi ? '/evaluation/spi/assess' : '/evaluation/esg/results/vnm-2024'}>
        {spi ? 'Bắt đầu tự đánh giá' : 'Xem hồ sơ Vinamilk'}
      </Link>
      <Link className="ev-button" to={`/evaluation/${id}/methodology`}>Xem phương pháp</Link>
    </div>
  </section>;
}

function MissingSpi() {
  return <Empty title="Chưa có phiên đánh giá SPI">
    <p>Tải dữ liệu các ngành để tính điểm, xem hồ sơ và so sánh trong phiên này.</p>
    <Link className="ev-button ev-primary" to="/evaluation/spi/assess">Nhập dữ liệu đánh giá</Link>
  </Empty>;
}

function downloadSpi(result: SpiResult) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], {type: 'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = `CT5K-SPI-${result.metadata.evaluation_year}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SpiResults({result}: {result: SpiResult | null}) {
  const [search, setSearch] = useState('');
  if (!result) return <MissingSpi/>;
  const {metadata, sectors} = result;
  const visible = sectors.filter(s => `${s.sector_id} ${s.sector_name}`.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')));
  return <section className="ev-panel">
    <div className="ev-toolbar">
      <div><h2>Kết quả SPI</h2><p>Kỳ {metadata.start_year}–{metadata.evaluation_year} · {sectors.filter(s => s.spi !== null).length}/{sectors.length} ngành đủ điểm</p></div>
      <button type="button" className="ev-button" onClick={() => downloadSpi(result)}><Glyph name="download"/> Tải kết quả JSON</button>
    </div>
    <label className="ev-field ev-search">Tìm ngành<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Nhập mã hoặc tên ngành"/></label>
    {visible.length > 0 ? <div className="ev-table" tabIndex={0} aria-label="Bảng kết quả SPI"><table>
      <thead><tr><th scope="col">Hạng</th><th scope="col">Ngành</th><th scope="col">SPI / 100</th><th scope="col">Mức tiềm năng</th></tr></thead>
      <tbody>{visible.map(row => <tr key={row.sector_id}>
        <td>{format(row.rank)}</td>
        <th scope="row"><Link to={`/evaluation/spi/results/${encodeURIComponent(row.sector_id)}`}>{row.sector_name}</Link></th>
        <td>{format(row.spi)}</td><td>{row.classification ?? 'Chưa đủ dữ liệu'}</td>
      </tr>)}</tbody>
    </table></div> : <p role="status">Không tìm được ngành phù hợp.</p>}
  </section>;
}

function ScoreBar({label, value}: {label: string; value: number | null}) {
  return <div className="ev-score">
    <div><span>{label}</span><strong>{value === null ? 'Chưa đủ dữ liệu' : `${format(value)} / 100`}</strong></div>
    <div className="ev-track" aria-hidden="true"><span style={{width: `${value ?? 0}%`}}/></div>
  </div>;
}

function SpiProfile({result}: {result: SpiResult | null}) {
  const {entityId} = useParams();
  if (!result) return <MissingSpi/>;
  const row = result.sectors.find(s => s.sector_id === entityId);
  if (!row) return <Empty title="Không tìm thấy ngành"><Link to="/evaluation/spi/results">Về bảng kết quả</Link></Empty>;
  return <section className="ev-panel">
    <Link className="ev-back" to="/evaluation/spi/results"><Glyph name="chevron_left"/> Bảng kết quả SPI</Link>
    <h2>{row.sector_name}</h2>
    <p>Kỳ {result.metadata.start_year}–{row.year} · {row.classification ?? 'Chưa đủ dữ liệu'}</p>
    <ScoreBar label="SPI tổng hợp" value={row.spi}/>
    {spiDimensions.map(d => <ScoreBar key={d.key} label={d.title} value={row[d.key]}/>)}
    <details className="ev-input-help">
      <summary>Chỉ tiêu gốc và lưu ý</summary>
      <dl className="ev-metrics">
        {spiDimensions.map(d => <div key={d.key}><dt>{d.title}</dt><dd>{format(row[d.metric])}{row[d.metric] !== null && ` ${d.unit}`}</dd></div>)}
        <div><dt>Năng suất lao động</dt><dd>{format(row.productivity_million)}{row.productivity_million !== null && ' triệu đồng/người'}</dd></div>
        <div><dt>Mô hình dự báo năm {result.metadata.forecast_year}</dt><dd>{row.forecast_model ?? '—'}</dd></div>
      </dl>
      {row.forecast_note && <p>{row.forecast_note}</p>}
      {[...row.data_issues, ...row.warnings].length > 0 &&
        <ul>{[...row.data_issues, ...row.warnings].map(note => <li key={note}>{note}</li>)}</ul>}
    </details>
    <div className="ev-actions"><Link className="ev-button" to="/evaluation/spi/compare">So sánh các ngành</Link></div>
  </section>;
}

function SpiCompare({result}: {result: SpiResult | null}) {
  if (!result) return <MissingSpi/>;
  return <CompareSectors key={result.sectors.map(s => s.sector_id).join('|')} sectors={result.sectors}/>;
}

function CompareSectors({sectors}: {sectors: SpiSector[]}) {
  const [firstId, setFirstId] = useState(sectors[0]?.sector_id ?? '');
  const [secondId, setSecondId] = useState(sectors[1]?.sector_id ?? '');
  const first = sectors.find(s => s.sector_id === firstId) ?? sectors[0];
  const second = sectors.find(s => s.sector_id === secondId) ?? sectors[1];
  if (!first || !second) return <Empty title="Cần ít nhất hai ngành để so sánh"><Link to="/evaluation/spi/results">Xem bảng kết quả</Link></Empty>;
  return <section className="ev-panel">
    <h2>So sánh điểm SPI</h2><p>Điểm lấy từ cùng một phiên đánh giá, trên cùng tập ngành tham chiếu.</p>
    <div className="ev-fields ev-two">
      <label className="ev-field">Ngành thứ nhất<select value={firstId} onChange={e => setFirstId(e.target.value)}>{sectors.map(s => <option disabled={s.sector_id === secondId} key={s.sector_id} value={s.sector_id}>{s.sector_name}</option>)}</select></label>
      <label className="ev-field">Ngành thứ hai<select value={secondId} onChange={e => setSecondId(e.target.value)}>{sectors.map(s => <option disabled={s.sector_id === firstId} key={s.sector_id} value={s.sector_id}>{s.sector_name}</option>)}</select></label>
    </div>
    <div className="ev-table" tabIndex={0} aria-label="Bảng so sánh hai ngành"><table>
      <thead><tr><th scope="col">Chỉ tiêu</th><th scope="col">{first.sector_name}</th><th scope="col">{second.sector_name}</th></tr></thead>
      <tbody>
        <tr><th scope="row">SPI tổng hợp</th><td>{format(first.spi)}</td><td>{format(second.spi)}</td></tr>
        {spiDimensions.map(d => <tr key={d.key}><th scope="row">{d.title}</th><td>{format(first[d.key])}</td><td>{format(second[d.key])}</td></tr>)}
      </tbody>
    </table></div>
  </section>;
}

function EsgResults() {
  return <section className="ev-panel">
    <h2>Báo cáo ESG đã tính</h2>
    <p>Điểm ước tính phục vụ nghiên cứu, theo bộ tiêu chí VNSI mà nhóm áp dụng.</p>
    <Link className="ev-report" to={`/evaluation/esg/results/${esgReport.id}`}>
      <span className="ev-icon"><Glyph name="business"/></span>
      <span><strong>{esgReport.name} ({esgReport.company})</strong><small>{esgReport.industry} · {esgReport.year}</small></span>
      <strong>{format(esgReport.score)} / 100</strong>
    </Link>
  </section>;
}

function EsgPillars() {
  return <div className="ev-pillar-grid">
    {(Object.keys(pillars) as (keyof typeof pillars)[]).map(key =>
      <ScoreBar key={key} label={`${pillars[key]} (${key})`} value={esgReport.pillars[key]}/>
    )}
  </div>;
}

function EsgProfile() {
  const {entityId} = useParams();
  const [factor, setFactor] = useState('');
  if (entityId !== esgReport.id) return <Empty title="Không tìm thấy hồ sơ"><Link to="/evaluation/esg/results">Về danh sách báo cáo</Link></Empty>;
  const items = esgReport.items.filter(item => !factor || item.factor === factor);
  return <>
    <section className="ev-panel">
      <Link className="ev-back" to="/evaluation/esg/results"><Glyph name="chevron_left"/> Danh sách báo cáo</Link>
      <div className="ev-toolbar">
        <h2>{esgReport.name} ({esgReport.company}) · {esgReport.year}</h2>
        <strong className="ev-total">{format(esgReport.score)} <small>/ 100</small></strong>
      </div>
      <p>Điểm nghiên cứu · Điểm gốc {format(esgReport.rawScore)} / {format(esgReport.rawMax)}</p>
      <EsgPillars/>
    </section>
    <section className="ev-panel">
      <h2>Điểm theo nhóm tiêu chí</h2>
      <div className="ev-table" tabIndex={0} aria-label="Bảng điểm theo nhóm tiêu chí ESG"><table>
        <thead><tr><th scope="col">Nhóm</th><th scope="col">Điểm gốc</th><th scope="col">Tỷ lệ đạt</th></tr></thead>
        <tbody>{esgReport.factors.map(group => <tr key={group.id}>
          <th scope="row">{group.id} · {group.label.replace(/^\d+\.\s*/, '')}</th>
          <td>{format(group.score)} / {format(group.maxScore)}</td><td>{format(group.percentage)}%</td>
        </tr>)}</tbody>
      </table></div>
    </section>
    <section className="ev-panel">
      <div className="ev-toolbar">
        <div><h2>Chỉ tiêu và bằng chứng</h2><p>{items.length} chỉ tiêu · Trích từ báo cáo đầu ra của nhóm.</p></div>
        <label className="ev-field">Nhóm tiêu chí<select value={factor} onChange={e => setFactor(e.target.value)}>
          <option value="">Tất cả các nhóm</option>
          {esgReport.factors.map(group => <option key={group.id} value={group.id}>{group.id} · {group.label.replace(/^\d+\.\s*/, '')}</option>)}
        </select></label>
      </div>
      <div className="ev-evidence-list">{items.map(item => <details key={item.id}>
        <summary><span>{item.id} · {item.question.startsWith(item.id) ? item.question.slice(item.id.length).trim() : item.question}</span><strong>{format(item.score)} / {format(item.maxScore)}</strong></summary>
        <div>
          <p>Đáp án ghi nhận <strong>{item.answer && item.answer !== 'NULL' ? item.answer : 'Chưa xác định'}</strong></p>
          {item.selectedLabels.length > 0 && <ul>{item.selectedLabels.map(label => <li key={label}>{label}</li>)}</ul>}
          {item.status && evidenceStatus[item.status] &&
            <p className="ev-hint">Trạng thái theo báo cáo · {evidenceStatus[item.status]}</p>}
          {item.evidence.length > 0 ? item.evidence.map((e, index) =>
            <blockquote key={index}><p>{e.quote}</p><cite>{e.source}</cite></blockquote>
          ) : <p className="ev-hint">Báo cáo đầu ra chưa kèm bằng chứng cho chỉ tiêu này.</p>}
        </div>
      </details>)}</div>
      <p className="ev-hint">Nguồn kết quả {esgReport.source}.</p>
    </section>
  </>;
}

function EsgCompare() {
  return <section className="ev-panel">
    <h2>So sánh điểm theo trụ cột</h2>
    <p>Hiện có một hồ sơ ESG đã tính, Vinamilk năm 2024. Cần thêm hồ sơ cùng kỳ và cùng phương pháp để so sánh giữa doanh nghiệp.</p>
    <EsgPillars/>
    <Link className="ev-button" to={`/evaluation/esg/results/${esgReport.id}`}>Xem chi tiết hồ sơ</Link>
  </section>;
}

function Methodology({id}: {id: ModelId}) {
  return <section className="ev-panel ev-method">
    <h2>Phương pháp {id.toUpperCase()}</h2>
    {id === 'spi' ? <>
      <dl>
        <div><dt>Quy mô</dt><dd>Doanh thu năm đánh giá.</dd></div>
        <div><dt>Tăng trưởng</dt><dd>Tăng trưởng kép (CAGR) của giá trị gia tăng thực.</dd></div>
        <div><dt>Ổn định</dt><dd>Độ lệch chuẩn mẫu của tốc độ tăng giá trị gia tăng thực hằng năm. Biến động thấp nhận điểm cao hơn.</dd></div>
        <div><dt>Hiệu quả kinh tế</dt><dd>Trung bình điểm biên lợi nhuận trước thuế (ROS) và điểm năng suất lao động.</dd></div>
        <div><dt>Triển vọng thị trường</dt><dd>Tăng trưởng doanh thu dự báo một năm. Chọn Holt hoặc Naïve bằng MAE kiểm định theo cửa sổ mở rộng, ưu tiên Naïve khi sai số bằng nhau.</dd></div>
      </dl>
      <p>Chấm mỗi chỉ tiêu theo các mốc phân vị P15, P25, P65, P85 và P95 trong tập ngành có dữ liệu hợp lệ. Điểm SPI là trung bình của năm nhóm, mỗi nhóm 20%. Thiếu bất kỳ nhóm nào thì bỏ trống điểm tổng.</p>
      <p>Với kỳ dữ liệu đã qua, dự báo là kết quả hồi cứu từ thời điểm đánh giá. Điểm phản ánh vị trí tương đối trong tập ngành được khảo sát.</p>
    </> : <>
      <p>CT5K hiển thị kết quả mà nhóm đã tính theo bộ tiêu chí VNSI, gồm môi trường, xã hội và quản trị. Hồ sơ ghi cả điểm gốc theo bộ tiêu chí lẫn điểm quy đổi về thang 100.</p>
      <p>Kết quả là ước tính nghiên cứu. Trang chi tiết cho phép truy vết về câu hỏi, điểm ghi nhận và tài liệu bằng chứng khi báo cáo đầu ra có thông tin.</p>
    </>}
  </section>;
}
