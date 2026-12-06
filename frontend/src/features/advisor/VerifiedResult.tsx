import SelectableTable from '../../shared/components/SelectableTable';
import {lazy,Suspense} from 'react';
import {Link} from 'react-router-dom';
import type {Answer} from './analyze';
const AdvisorChart=lazy(()=>import('./AdvisorChart'));
const fmt=(n:number|null|undefined)=>n==null||!Number.isFinite(n)?'—':new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(n);
const pct=(n:number|null|undefined)=>n==null?'—':fmt(n)+'%';
function KPI({label,value}:{label:string;value:string}){return <div className="m4-kpi"><small>{label}</small><strong>{value}</strong></div>}
export default function VerifiedResult({answer:a,chart}:{answer:Answer;chart:boolean}){
 const p=a.seriesProfile,s=a.sectorProfile,x=a.alignment,r=a.researchProfile;
 return <section className="m4-block m4-verified"><h3>Kết quả tính toán từ dữ liệu</h3><p>{a.text}</p>
 {r&&<><SelectableTable className="m4-table" label="Bảng kết quả nghiên cứu"><table><thead><tr><th>Năm</th>{r.columns.map(c=><th key={c.label}>{c.label}{c.unit?' ('+c.unit+')':''}</th>)}</tr></thead><tbody>{r.rows.map(row=><tr key={row.year}><th scope="row">{row.year}</th>{row.values.map((v,i)=><td key={i}>{fmt(v)}</td>)}</tr>)}</tbody></table></SelectableTable><div className="m4-refs"><h4>Nguồn và công thức</h4>{r.sources.map(s=><div key={s.id}>{s.href?<Link to={s.href}>{s.title}</Link>:s.title}</div>)}{r.columns.filter(c=>c.formula).map(c=><p key={c.label}>{c.label}: {c.formula}</p>)}</div></>}
 {p&&<><div className="m4-kpis"><KPI label={'Năm '+p.series.at(-1)!.year+(p.unit?' ('+p.unit+')':'')} value={fmt(p.series.at(-1)!.value)}/><KPI label="YoY năm cuối" value={pct(p.series.at(-1)!.yoy)}/><KPI label="CAGR" value={pct(p.cagr)}/><KPI label="Độ lệch chuẩn YoY (điểm %)" value={fmt(p.volatility)}/></div>
 <SelectableTable className="m4-table" label="Bảng kết quả nghiên cứu"><table><thead><tr><th>Năm</th><th>{p.metric}{p.unit?' ('+p.unit+')':''}</th><th>YoY (%)</th><th>Ô nguồn</th></tr></thead><tbody>{p.series.map(r=><tr key={r.year}><th scope="row">{r.year}</th><td>{fmt(r.value)}</td><td>{pct(r.yoy)}</td><td>{r.ref}</td></tr>)}</tbody></table></SelectableTable></>}
 {s&&<SelectableTable className="m4-table" label="Bảng kết quả nghiên cứu"><table><thead><tr><th>Ngành</th><th>{s.years[0]}</th><th>{s.years.at(-1)}</th><th>CAGR (%)</th><th>YoY TB (%)</th><th>Độ lệch chuẩn YoY (điểm %)</th><th>Ô nguồn</th></tr></thead><tbody>{s.records.map(r=><tr key={r.name}><th scope="row">{r.name}</th><td>{fmt(r.values[0])}</td><td>{fmt(r.values.at(-1))}</td><td>{pct(r.cagr)}</td><td>{pct(r.mean)}</td><td>{fmt(r.sd)}</td><td>{r.refs.join(', ')}</td></tr>)}</tbody></table></SelectableTable>}
 {x&&<><p><strong>{x.name} ({x.code}, {x.year})</strong></p><div className="m4-kpis"><KPI label="Doanh nghiệp mới" value={fmt(x.registrations)}/><KPI label="YoY" value={pct(x.yoy)}/><KPI label="Điểm SPI" value={fmt(x.spi)}/><KPI label="Xếp hạng SPI" value={fmt(x.rank)}/></div><SelectableTable className="m4-table" label="Bảng kết quả nghiên cứu"><table><thead><tr><th>Chỉ tiêu</th><th>Giá trị</th><th>Nguồn</th></tr></thead><tbody><tr><td>Doanh nghiệp mới 2023</td><td>{fmt(x.previous)}</td><td>Bảng V05.01</td></tr><tr><td>Doanh nghiệp mới 2024</td><td>{fmt(x.registrations)}</td><td>{x.ref}</td></tr><tr><td>SPI 2024</td><td>{fmt(x.spi)} ({x.classification})</td><td><Link to="/evaluation/spi">SPI ngành {x.code}</Link></td></tr></tbody></table></SelectableTable></>}
 {chart&&(a.chart||p&&p.series.length>1)&&<Suspense fallback={<p>Đang tải biểu đồ…</p>}><AdvisorChart answer={a}/></Suspense>}
 <p className="m4-muted">Nguồn: {a.source.href?<Link to={a.source.href}>{a.source.title}</Link>:a.source.title} ({a.source.publisher})</p>{a.limits.map(t=><p key={t} className="m4-muted">{t}</p>)}</section>
}
