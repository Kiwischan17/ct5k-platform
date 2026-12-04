import {useMemo,useState} from 'react';
import type {ReactNode} from 'react';
import {Glyph,PageNav} from '../../shared/components/ui';
import {fmt,missing,isMeasure,stats,exportCSV,type Frame,type Field} from './engine';
import {roleLabels,typeLabels,periodKind} from './recognition';
import {ChartView,chartOption,initialChart} from './charts';
import {classify,decimal,quality,duplicateRows,outlierRows,pearson,expected,statusNames,statuses,type Rule,type Status} from './profiling';
const colors:Record<Status,string>={pass:'#168C81',missing:'#A3AFBA',invalid:'#CB6262',review:'#D3A34C'};
const pct=(n:number,d:number)=>d?new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1}).format(100*n/d)+'%':'—';
const show=(v:unknown)=>v==null||typeof v==='number'&&!Number.isFinite(v)?'—':typeof v==='number'?new Intl.NumberFormat('vi-VN',{maximumSignificantDigits:8}).format(v):String(v);
const role=(c:Field)=>c.analysisRole?roleLabels[c.analysisRole]:c.role==='time'?'Thời gian':c.role==='value'?'Định lượng':c.role==='unit'?'Đơn vị':'Chưa xác nhận';
function Card({title,extra,children}:{title:string;extra?:ReactNode;children:ReactNode}){return <section className="m2-card"><div className="m2-card-head"><h3>{title}</h3>{extra}</div>{children}</section>}
function Btn({children,onClick,disabled=false}:{children:ReactNode;onClick:()=>void;disabled?:boolean}){return <button type="button" className="m2-btn" disabled={disabled} onClick={onClick}>{children}</button>}
function FieldSelect({label,fields,value,onChange,optional=false}:{label:string;fields:Field[];value:string;onChange:(s:string)=>void;optional?:boolean}){return <label className="m2-label">{label}<select value={value} onChange={e=>onChange(e.target.value)}>{optional&&<option value="">Không chọn</option>}{fields.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}</select></label>}
function Pages({count,page,setPage,size=20}:{count:number;page:number;setPage:(n:number)=>void;size?:number}){const last=Math.max(0,Math.ceil(count/size)-1);return <div className="m2-pagination"><span className="m2-page-range">{count?fmt(page*size+1)+'–'+fmt(Math.min(count,(page+1)*size))+' / '+fmt(count):'0 kết quả'}</span><PageNav page={page+1} pages={last+1} onChange={v=>setPage(v-1)}/></div>}
function FrequencyList({freq}:{freq:[string,number][]}){
 const [query,Q]=useState(''),[page,P]=useState(0),[size,S]=useState(10);
 const normalize=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase().trim();
 const found=useMemo(()=>{const q=normalize(query);return q?freq.filter(([v])=>normalize(v).includes(q)):freq},[freq,query]);
 const p=Math.min(page,Math.max(0,Math.ceil(found.length/size)-1));
 const max=freq[0]?.[1]??1;
 return <div className="m2-prof-frequency-panel">
 <div className="m2-prof-freq-tools"><div className="m2-search"><Glyph name="search"/><input aria-label="Tìm giá trị phân biệt" placeholder="Tìm giá trị..." value={query} onChange={e=>{Q(e.target.value);P(0)}}/></div><label className="m2-prof-page-size">Hiển thị<select aria-label="Số giá trị mỗi trang" value={size} onChange={e=>{S(Number(e.target.value));P(0)}}>{[10,25,50].map(n=><option key={n} value={n}>{n}</option>)}</select></label></div>
 <div className="m2-prof-frequency">{found.slice(p*size,(p+1)*size).map(([v,n])=><div key={v}><span title={v}>{v}</span><div><i style={{width:(100*n/Math.max(1,max))+'%'}}/></div><strong>{fmt(n)}</strong></div>)}</div>
 {!found.length&&<p className="m2-empty-small">Không tìm thấy giá trị phù hợp.</p>}
 <Pages count={found.length} page={p} setPage={P} size={size}/>
 </div>
}
function RuleEditor({field,rule,onSave}:{field:Field;rule?:Rule;onSave:(r?:Rule)=>void}){
 const [type,T]=useState(rule?.type??'auto'),[min,M]=useState(rule?.min?.toString()??''),[max,X]=useState(rule?.max?.toString()??''),[error,E]=useState('');
 const numericType=['number','integer'].includes(type==='auto'?expected(field):type);
 function save(){const lo=min.trim()?decimal(min):undefined,hi=max.trim()?decimal(max):undefined;if(numericType&&(lo===null||hi===null||lo!==undefined&&hi!==undefined&&lo>hi)){E('Giới hạn phải là số hữu hạn; tối thiểu không lớn hơn tối đa.');return}E('');onSave({type,min:numericType?lo??undefined:undefined,max:numericType?hi??undefined:undefined})}
 return <details className="m2-prof-rules"><summary><Glyph name="rule"/> Quy tắc kiểm tra {rule?'(tùy chỉnh)':''}</summary><div className="m2-form-row"><label className="m2-label">Kiểu mong đợi<select value={type} onChange={e=>T(e.target.value)}>{[['auto','Theo kiểu hiện tại'],['number','Số'],['integer','Số nguyên'],['text','Văn bản'],['boolean','Logic'],['date','Ngày YYYY-MM-DD'],['period','Kỳ thời gian']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>{numericType&&<><label className="m2-label">Tối thiểu<input value={min} placeholder="Không giới hạn" onChange={e=>M(e.target.value)}/></label><label className="m2-label">Tối đa<input value={max} placeholder="Không giới hạn" onChange={e=>X(e.target.value)}/></label></>}</div>{error&&<p className="m2-error">{error}</p>}<div className="m2-toolbar"><Btn onClick={save}>Áp dụng kiểm tra</Btn><Btn onClick={()=>{T('auto');M('');X('');E('');onSave(undefined)}}>Đặt lại</Btn></div></details>
}
function TimeProfile({values}:{values:string[]}){
 const periods=useMemo(()=>[...new Set(values)].sort((a,b)=>a.localeCompare(b,'vi',{numeric:true})),[values]);
 const kinds=new Set(periods.map(periodKind)),k=kinds.size===1?periodKind(periods[0]??''):null;
 const indexes=periods.map(p=>k==='year'?Number(p):k==='month'?Number(p.slice(0,4))*12+Number(p.slice(-2))-1:k==='quarter'?Number(p.slice(0,4))*4+Number(p.slice(-1))-1:NaN);
 const valid=k&&k!=='day'&&indexes.length>0&&indexes.every(Number.isFinite);
 const unique=[...new Set(indexes)].sort((a,b)=>a-b),start=unique[0],end=unique[unique.length-1],span=valid?end-start+1:0;
 const formatPeriod=(i:number)=>k==='year'?String(i):k==='month'?Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0'):Math.floor(i/4)+'-Q'+(i%4+1);
 const absent:number[]=[];if(valid&&span<=1200){const set=new Set(unique);for(let i=start;i<=end;i++)if(!set.has(i))absent.push(i)}
 return <><div className="m2-prof-mini"><div><small>Bắt đầu</small><strong>{periods[0]??'—'}</strong></div><div><small>Kết thúc</small><strong>{periods.at(-1)??'—'}</strong></div><div><small>Số kỳ phân biệt</small><strong>{fmt(valid?unique.length:periods.length)}</strong></div></div>{valid?<><div className="m2-prof-time"><span>{fmt(span-unique.length)} kỳ vắng trong khoảng quan sát</span>{span<=120&&Array.from({length:span},(_,j)=>start+j).map(i=><span className={unique.includes(i)?'present':'absent'} key={i}>{formatPeriod(i)}</span>)}</div>{absent.length>0&&span>120&&<p className="m2-muted">{absent.slice(0,20).map(formatPeriod).join(', ')}{absent.length>20?'…':''}</p>}</>:<p className="m2-muted">Chưa xác định được tần suất năm, tháng hoặc quý đồng nhất.</p>}</>
}
export default function DataProfiling({f,onClean,rules,setRules,initialKey='',onSave}:{f:Frame;onClean:(key:string,issue:string,keys:string[])=>void;rules:Record<string,Rule>;setRules:(fn:(r:Record<string,Rule>)=>Record<string,Rule>)=>void;initialKey?:string;onSave:()=>void}){
 const [key,K]=useState(initialKey),[view,V]=useState('distribution'),[filterKey,FK]=useState(''),[filterValue,FV]=useState(''),[method,Method]=useState('iqr'),[issue,I]=useState(''),[page,P]=useState(0),[keys,Keys]=useState<string[]>([]),[advanced,A]=useState(''),[matrixPage,MP]=useState(0),[matrixCol,MC]=useState(0),[pairA,PA]=useState(''),[pairB,PB]=useState('');
 const q=useMemo(()=>quality(f,rules),[f,rules]);
 const selected=q.find(c=>c.field.key===key)??q[0],field=selected?.field;
 const counts=useMemo(()=>q.reduce((a,c)=>{for(const s of statuses)a[s]+=c.counts[s];return a},{pass:0,missing:0,invalid:0,review:0}),[q]);
 const duplicates=useMemo(()=>duplicateRows(f,f.fields.map(c=>c.key),false),[f]);
 const keyDuplicates=useMemo(()=>duplicateRows(f,keys,true),[f,keys]);
 const filterFields=f.fields.filter(c=>c.key!==field?.key&&!isMeasure(c));
 const filterOptions=useMemo(()=>filterKey?[...new Set(f.rows.filter(r=>!missing(r[filterKey])).map(r=>String(r[filterKey])))].sort((a,b)=>a.localeCompare(b,'vi',{numeric:true})):[],[f,filterKey]);
 const filtered=useMemo(()=>f.rows.flatMap((r,i)=>!filterKey||!filterValue||String(r[filterKey]??'')===filterValue?[{r,row:i+1}]:[]),[f,filterKey,filterValue]);
 const passed=useMemo(()=>field?filtered.filter(({r})=>classify(r[field.key],field,rules[field.key]).status==='pass'):[],[filtered,field,rules]);
 const measures=useMemo(()=>field?passed.flatMap(({r,row})=>{const value=decimal(r[field.key]);return value===null?[]:[{row,value}]}):[],[passed,field]);
 const nums=useMemo(()=>measures.map(v=>v.value),[measures]),s=useMemo(()=>stats(nums),[nums]);
 const out=useMemo(()=>outlierRows(measures,method,method==='z'?3:1.5),[measures,method]);
 const isTime=!!field&&(field.analysisRole==='time'||field.role==='time'||['period','date'].includes(field.semanticType??''));
 const isNum=!!field&&isMeasure(field)&&['number','integer'].includes(expected(field,rules[field.key]));
 const isIdentifier=field?.analysisRole==='identifier';
 const freq=useMemo(()=>{const m=new Map<string,number>();if(field)for(const {r} of passed){const v=String(r[field.key]);m.set(v,(m.get(v)??0)+1)}return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'vi',{numeric:true}))},[passed,field]);
 const chart=useMemo(()=>isNum&&view!=='stats'?chartOption({...f,rows:passed.map(x=>x.r)},{...initialChart,type:view==='box'?'boxplot':'histogram',y:field?.key??'',xTitle:field?.label??'',yTitle:'Số quan sát',labels:view!=='box',legend:false}):null,[f,passed,field,view,isNum]);
 const issueRows=useMemo(()=>{
  if(issue==='duplicate'||issue==='key')return (issue==='duplicate'?duplicates:keyDuplicates).map(v=>({row:v.row,value:'Dòng '+v.first,reason:'Trùng với dòng trước'}));
  if(issue==='outlier')return out.rows.map(v=>({row:v.row,value:String(v.value),reason:'Ngoài ngưỡng '+(method==='z'?'Z-score':'IQR')}));
  if(!field||!statuses.includes(issue as Status))return [];
  return f.rows.flatMap((r,i)=>{const c=classify(r[field.key],field,rules[field.key]);return c.status===issue?[{row:i+1,value:String(r[field.key]??'∅'),reason:c.reason}]:[]});
 },[issue,duplicates,keyDuplicates,out,method,f,field,rules]);
 const issuePage=Math.min(page,Math.max(0,Math.ceil(issueRows.length/20)-1));
 const numericFields=f.fields.filter(c=>isMeasure(c)&&['number','integer'].includes(expected(c,rules[c.key])));
 const a=numericFields.find(c=>c.key===pairA)??numericFields[0],b=numericFields.find(c=>c.key===pairB&&c.key!==a?.key)??numericFields.find(c=>c.key!==a?.key);
 const corr=useMemo(()=>advanced==='correlation'&&a&&b?pearson(f,a,b,rules):null,[advanced,f,a,b,rules]);
 const missingRows=useMemo(()=>advanced==='missing'?f.rows.flatMap((r,i)=>f.fields.some(c=>missing(r[c.key]))?[{r,row:i+1}]:[]):[],[advanced,f]);
 function choose(k:string){K(k);V('distribution');FK('');FV('');I('');P(0)}
 function inspect(s:string){I(s);P(0)}
 function exportProfile(){exportCSV('ct5k-ho-so-du-lieu',['Biến','Kiểu kiểm tra','Vai trò','Tối thiểu','Tối đa','Đạt kiểm tra','Thiếu','Vi phạm','Cần xác minh','Giá trị phân biệt','Tỷ lệ thiếu (%)'],q.map(c=>[c.field.label,expected(c.field,rules[c.field.key]),role(c.field),rules[c.field.key]?.min??'',rules[c.field.key]?.max??'',c.counts.pass,c.counts.missing,c.counts.invalid,c.counts.review,c.distinct,f.rows.length?100*c.counts.missing/f.rows.length:null]));}
 if(!field||!selected)return <Card title="Khảo sát dữ liệu"><p>Không có biến để kiểm tra.</p></Card>;
 return <div className="m2-stack m2-profiling">
 <div className="m2-summary-strip"><div className="m2-kpis">{[['table_rows','Dòng dữ liệu',f.rows.length],['schema','Cột dữ liệu',f.fields.length],['warning','Ô thiếu',counts.missing],['content_copy','Dòng trùng',duplicates.length]].map(([icon,label,n])=><div className="m2-kpi" key={String(label)}><Glyph name={String(icon)}/><strong>{fmt(n)}</strong><span>{label}</span></div>)}</div></div>
 <Card title="Chất lượng theo biến" extra={<><Btn onClick={onSave}><Glyph name="add"/> Lưu kết quả</Btn><Btn onClick={exportProfile}><Glyph name="download"/> Xuất hồ sơ</Btn></>}>
 <div className="m2-prof-legend">{statuses.map(t=><span key={t}><i style={{background:colors[t]}}/>{statusNames[t]}</span>)}</div>
 <div className="m2-table-scroll m2-prof-table"><table className="m2-table"><thead><tr><th>Biến</th><th>Kiểu / vai trò</th><th>Trạng thái kiểm tra</th><th>Phân biệt</th><th>Thiếu</th></tr></thead><tbody>{q.map(c=><tr key={c.field.key} className={c.field.key===field.key?'selected':''}><td><button type="button" className="m2-prof-field" onClick={()=>choose(c.field.key)}>{c.field.label}<Glyph name="chevron_right"/></button></td><td>{rules[c.field.key]?.type&&rules[c.field.key].type!=='auto'?(rules[c.field.key].type==='integer'?'Số nguyên':typeLabels[rules[c.field.key].type as keyof typeof typeLabels]??rules[c.field.key].type):typeLabels[c.field.semanticType??c.field.kind]}<small className="m2-prof-field-role">{role(c.field)}</small></td><td><div className="m2-prof-bar" aria-label={statuses.map(t=>statusNames[t]+': '+c.counts[t]).join(', ')}>{statuses.map(t=>c.counts[t]>0&&<button type="button" key={t} style={{background:colors[t],flexGrow:c.counts[t],flexBasis:0}} aria-label={statusNames[t]+': '+fmt(c.counts[t])+' ('+pct(c.counts[t],f.rows.length)+')'} title={statusNames[t]+': '+fmt(c.counts[t])+' ('+pct(c.counts[t],f.rows.length)+')'} onClick={()=>{choose(c.field.key);inspect(t)}}/>)}</div></td><td>{fmt(c.distinct)}</td><td>{pct(c.counts.missing,f.rows.length)}</td></tr>)}</tbody></table></div>
 <p className="m2-muted">Quy tắc kiểm tra chỉ đánh giá định dạng và phạm vi đã chọn.</p>
 </Card>
 <div className="m2-prof-grid">
 <Card title="Hồ sơ biến" extra={<span className="m2-muted">{fmt(passed.length)} giá trị đạt kiểm tra</span>}>
 <FieldSelect label="Biến" fields={f.fields} value={field.key} onChange={choose}/>
 <div className="m2-form-row"><FieldSelect label="Lọc theo" fields={filterFields} value={filterKey} optional onChange={v=>{FK(v);FV('');I('')}}/>{filterKey&&<label className="m2-label">Giá trị<select value={filterValue} onChange={e=>{FV(e.target.value);I('')}}><option value="">Tất cả</option>{filterOptions.map(v=><option key={v}>{v}</option>)}</select></label>}</div>
 <RuleEditor key={field.key} field={field} rule={rules[field.key]} onSave={r=>{setRules(prev=>{const next={...prev};if(r)next[field.key]=r;else delete next[field.key];return next});I('');P(0)}}/>
 {isTime?<TimeProfile values={passed.map(({r})=>String(r[field.key]))}/>:isNum?<><div className="m2-prof-tabs">{[['distribution','Phân phối'],['box','Biểu đồ hộp'],['stats','Thống kê']].map(([id,l])=><button type="button" key={id} className={view===id?'active':''} onClick={()=>V(id)}>{l}</button>)}</div>{!nums.length?<p className="m2-empty-small">Không có giá trị số đạt kiểm tra.</p>:view==='stats'?<div className="m2-prof-mini">{[['Nhỏ nhất',s.min],['Lớn nhất',s.max],['Trung bình',s.mean],['Trung vị',s.median],['Độ lệch chuẩn mẫu',s.sd],['Q1',s.q1],['Q3',s.q3]].map(([l,v])=><div key={String(l)}><small>{l}</small><strong>{show(v)}</strong></div>)}</div>:chart?<ChartView option={chart} height={280}/>:null}</>:<><div className="m2-prof-mini"><div><small>Giá trị phân biệt</small><strong>{fmt(freq.length)}</strong></div><div><small>Giá trị lặp thêm</small><strong>{fmt(passed.length-freq.length)}</strong></div></div>{!isIdentifier&&<FrequencyList key={JSON.stringify([field.key,filterKey,filterValue])} freq={freq}/>}</>}
 </Card>
 <Card title="Vấn đề cần kiểm tra" extra={<Btn onClick={()=>onClean(field.key,issue,keys)}>Tiền xử lý <Glyph name="arrow_forward"/></Btn>}>
 <div className="m2-prof-alerts">{(['missing','invalid','review'] as Status[]).map(t=><button type="button" key={t} onClick={()=>inspect(t)} className={issue===t?'active':''}><i style={{background:colors[t]}}/><span>{statusNames[t]}</span><strong>{fmt(selected.counts[t])}</strong><Glyph name="chevron_right"/></button>)}{duplicates.length>0&&<button type="button" onClick={()=>inspect('duplicate')} className={issue==='duplicate'?'active':''}><Glyph name="content_copy"/><span>Dòng trùng hoàn toàn</span><strong>{fmt(duplicates.length)}</strong><Glyph name="chevron_right"/></button>}</div>
 <details className="m2-prof-rules"><summary><Glyph name="key"/> Kiểm tra trùng theo cột</summary><p className="m2-muted">Chọn các cột mà tổ hợp giá trị phải duy nhất.</p><div className="m2-prof-keylist">{f.fields.map(c=><label key={c.key}><input type="checkbox" checked={keys.includes(c.key)} onChange={()=>{Keys(k=>k.includes(c.key)?k.filter(v=>v!==c.key):[...k,c.key]);I('');P(0)}}/>{c.label}</label>)}</div>{keys.length>0&&<Btn onClick={()=>inspect('key')}>{fmt(keyDuplicates.length)} dòng trùng theo cột đã chọn</Btn>}<p className="m2-muted">Không tính bản ghi có ô khóa thiếu.</p></details>
 {isNum&&<div className="m2-prof-outlier"><label className="m2-label">Ngoại lệ thống kê<select value={method} onChange={e=>{Method(e.target.value);I('');P(0)}}><option value="iqr">IQR (1,5 × IQR)</option><option value="z">Z-score (|z| &gt; 3)</option></select></label>{out.lower!==null?<><Btn onClick={()=>inspect('outlier')}>{fmt(out.rows.length)} giá trị ngoại lệ <Glyph name="chevron_right"/></Btn><p className="m2-muted">Ngưỡng: {show(out.lower)} – {show(out.upper)}. Theo bộ lọc hồ sơ biến; không mặc nhiên là lỗi.</p></>:<p className="m2-muted">Chưa đủ điều kiện tính ngưỡng ngoại lệ.</p>}</div>}
 {selected.validDistinct===1&&<p className="m2-prof-note">Biến không đổi trong các giá trị đạt kiểm tra.</p>}
 </Card></div>
 {issue&&<Card title={issue==='duplicate'?'Dòng trùng hoàn toàn':issue==='key'?'Dòng trùng theo cột đã chọn':issue==='outlier'?'Ngoại lệ ('+field.label+')':statusNames[issue as Status]+' ('+field.label+')'} extra={<Btn onClick={()=>I('')}>Đóng</Btn>}><div className="m2-table-scroll"><table className="m2-table"><thead><tr><th>Dòng</th><th>Giá trị / tham chiếu</th><th>Nguyên nhân</th></tr></thead><tbody>{issueRows.slice(issuePage*20,(issuePage+1)*20).map(v=><tr key={v.row}><td>{v.row}</td><td>{v.value}</td><td>{v.reason}</td></tr>)}</tbody></table></div>{!issueRows.length&&<p className="m2-empty-small">Không phát hiện trường hợp phù hợp.</p>}<Pages count={issueRows.length} page={issuePage} setPage={P}/></Card>}
 {(counts.missing>0||numericFields.length>=2)&&<Card title="Khảo sát mở rộng"><div className="m2-toolbar">{counts.missing>0&&<Btn onClick={()=>{A(advanced==='missing'?'':'missing');MP(0);MC(0)}}><Glyph name="grid_on"/> Ma trận ô thiếu</Btn>}{numericFields.length>=2&&<Btn onClick={()=>A(advanced==='correlation'?'':'correlation')}><Glyph name="scatter_plot"/> Tương quan</Btn>}</div>
 {advanced==='missing'&&counts.missing>0&&<><div className="m2-table-scroll"><table className="m2-table m2-prof-matrix"><thead><tr><th>Dòng</th>{f.fields.slice(matrixCol*12,matrixCol*12+12).map(c=><th key={c.key} title={c.label}>{c.label}</th>)}</tr></thead><tbody>{missingRows.slice(matrixPage*20,matrixPage*20+20).map(({r,row})=><tr key={row}><td>{row}</td>{f.fields.slice(matrixCol*12,matrixCol*12+12).map(c=><td key={c.key}><span className={missing(r[c.key])?'absent':'present'} title={missing(r[c.key])?'Thiếu':'Không thiếu'}>{missing(r[c.key])?'×':'·'}</span></td>)}</tr>)}</tbody></table></div><Pages count={missingRows.length} page={matrixPage} setPage={MP}/><div className="m2-toolbar"><span className="m2-muted">Nhóm cột</span><PageNav page={matrixCol+1} pages={Math.ceil(f.fields.length/12)} onChange={v=>MC(v-1)} label="Nhóm cột"/></div><p className="m2-muted">Chỉ hiển thị dòng có ô thiếu.</p></>}
 {advanced==='correlation'&&a&&b&&<><div className="m2-form-row"><FieldSelect label="Biến X" fields={numericFields} value={a.key} onChange={v=>{PA(v);if(v===b.key)PB('')}}/><FieldSelect label="Biến Y" fields={numericFields.filter(c=>c.key!==a.key)} value={b.key} onChange={PB}/></div><div className="m2-prof-mini"><div><small>Pearson r</small><strong>{show(corr?.r)}</strong></div><div><small>Cặp giá trị đạt kiểm tra</small><strong>{fmt(corr?.n??0)}</strong></div></div><p className="m2-muted">Tương quan không hàm ý quan hệ nhân quả.</p></>}
 </Card>}
 </div>
}
