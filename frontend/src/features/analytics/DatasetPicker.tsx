import {useEffect,useMemo,useRef,useState} from 'react';
import {Glyph} from '../../shared/components/ui';
import {datasetTopics,normalize,period,type Metadata} from '../datasets/dataSource';
import {csaLabels,csaEnglish} from '../datasets/csa';

const compact=(s:string)=>normalize(s).replace(/[^a-z0-9]/g,'');
const PAGE_SIZE=12;
function searchIndex(m:Metadata){
 const topics=datasetTopics(m);
 return {m,topics,code:normalize(m.tableCode??''),compactCode:compact(m.tableCode??''),title:normalize(m.title),
 text:normalize([m.tableCode,m.id,m.title,m.description,...m.topicPath,...topics.flatMap(c=>[c,csaLabels[c],csaEnglish[c]]),...m.indicators,...m.geography,m.source,m.frequency,...m.years].filter(v=>v!=null).join(' '))};
}
export default function DatasetPicker({catalog,value,onChange,disabled=false}:{catalog:Metadata[];value:string;onChange:(id:string)=>void;disabled?:boolean}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[topic,setTopic]=useState(''),[region,setRegion]=useState(''),[page,setPage]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null),search=useRef<HTMLInputElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const selected=catalog.find(m=>m.id===value);
 const index=useMemo(()=>catalog.map(searchIndex),[catalog]);
 const topicOptions=useMemo(()=>[...new Set(index.flatMap(x=>x.topics))].sort((a,b)=>a.localeCompare(b)),[index]);
 const regions=useMemo(()=>[...new Set(catalog.flatMap(m=>m.geography).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi')),[catalog]);
 const results=useMemo(()=>{
  const q=normalize(query),tokens=q.split(/\s+/).filter(Boolean),cq=compact(q);
  return index.filter(x=>(!topic||x.topics.includes(topic))&&(!region||x.m.geography.includes(region))&&(!tokens.length||tokens.every(t=>x.text.includes(t))||!!cq&&!!x.compactCode&&x.compactCode.includes(cq)))
   .map(x=>({m:x.m,score:!q?0:(x.code===q||!!cq&&x.compactCode===cq?1000:0)+(x.title===q?200:x.title.startsWith(q)?80:x.title.includes(q)?40:0)+(x.code&&x.code.startsWith(q)?100:0)}))
   .sort((a,b)=>b.score-a.score||a.m.title.localeCompare(b.m.title,'vi',{numeric:true})).map(x=>x.m);
 },[index,query,topic,region]);
 const pages=Math.max(1,Math.ceil(results.length/PAGE_SIZE)),p=Math.min(page,pages-1);
 useEffect(()=>{const d=dialog.current;if(open&&d){if(!d.open)d.showModal();search.current?.focus()}},[open]);
 function close(){dialog.current?.close();setOpen(false);trigger.current?.focus()}
 function reset(){setQuery('');setTopic('');setRegion('');setPage(0)}
 return <div className="m2-picker">
 <label className="m2-label">Bộ dữ liệu</label>
 <button ref={trigger} type="button" disabled={disabled||!catalog.length} className="m2-picker-trigger" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}><Glyph name="search"/><span>{selected?'Đổi bộ dữ liệu':'Tìm bộ dữ liệu'}</span><Glyph name="expand_more"/></button>
 {selected&&<div className="m2-picker-selected"><small>{selected.tableCode?'Mã bảng: '+selected.tableCode:'Bảng đã chọn'}</small><strong>{selected.title}</strong><span>{[selected.years.length?period(selected):'',selected.frequency].filter(Boolean).join(' · ')}</span></div>}
 {!catalog.length&&<p className="m2-muted">Chưa có bộ dữ liệu trong danh mục.</p>}
 {open&&<dialog ref={dialog} className="m2-catalog-dialog" aria-labelledby="m2-catalog-title" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
 <div className="m2-catalog-content">
 <header className="m2-catalog-header"><div><span className="m2-rec-kicker">KHO DỮ LIỆU CT5K</span><h2 id="m2-catalog-title">Tìm và chọn bộ dữ liệu</h2><p>Tìm theo mã bảng, tên, chỉ tiêu hoặc chủ đề thống kê.</p></div><button type="button" className="m2-btn" onClick={close} aria-label="Đóng danh mục"><Glyph name="close"/></button></header>
 <div className="m2-catalog-filters">
 <div className="m2-catalog-search"><Glyph name="search"/><input ref={search} aria-label="Tìm bộ dữ liệu" placeholder="Ví dụ: doanh nghiệp, GDP, mã bảng..." value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/>{query&&<button type="button" className="m2-btn" aria-label="Xóa từ khóa" onClick={()=>{setQuery('');setPage(0);search.current?.focus()}}><Glyph name="close"/></button>}</div>
 <div className="m2-catalog-filter-row"><label className="m2-label">Chủ đề<select value={topic} onChange={e=>{setTopic(e.target.value);setPage(0)}}><option value="">Tất cả chủ đề</option>{topicOptions.map(c=><option key={c} value={c}>{c==='unclassified'?'Chưa phân loại':c+' · '+(csaLabels[c]??c)}</option>)}</select></label><label className="m2-label">Phạm vi địa lý<select value={region} onChange={e=>{setRegion(e.target.value);setPage(0)}}><option value="">Tất cả phạm vi</option>{regions.map(g=><option key={g} value={g}>{g}</option>)}</select></label><button type="button" className="m2-btn" onClick={reset} disabled={!query&&!topic&&!region}><Glyph name="restart_alt"/> Đặt lại</button></div>
 <p className="m2-catalog-count" aria-live="polite">{results.length.toLocaleString('vi-VN')} / {catalog.length.toLocaleString('vi-VN')} bộ dữ liệu</p></div>
 <div className="m2-catalog-results">{results.slice(p*PAGE_SIZE,(p+1)*PAGE_SIZE).map(m=><button type="button" key={m.id} className={'m2-catalog-result'+(value===m.id?' active':'')} onClick={()=>{onChange(m.id);close()}}><span className="m2-catalog-icon"><Glyph name="table_chart"/></span><span className="m2-catalog-result-text"><span className="m2-catalog-meta">{m.tableCode&&<span className="m2-catalog-code">{m.tableCode}</span>}{m.topicPath.at(-1)&&<span>{m.topicPath.at(-1)}</span>}</span><strong>{m.title}</strong><small>{[m.years.length?period(m):'',m.frequency,m.geography.join(', '),m.source].filter(Boolean).join(' · ')}</small></span><Glyph name={value===m.id?'check_circle':'chevron_right'}/></button>)}
 {!results.length&&<div className="m2-catalog-empty"><Glyph name="search_off"/><strong>Không tìm thấy bộ dữ liệu phù hợp</strong><p>Thử từ khóa khác hoặc bỏ bớt điều kiện lọc.</p><button type="button" className="m2-btn" onClick={reset}>Xóa điều kiện tìm kiếm</button></div>}</div>
 <footer className="m2-catalog-footer"><span>{results.length?(p*PAGE_SIZE+1)+'–'+Math.min((p+1)*PAGE_SIZE,results.length)+' / '+results.length:'0 kết quả'}</span><button type="button" className="m2-btn" disabled={p===0} onClick={()=>setPage(p-1)}><Glyph name="chevron_left"/> Trước</button><span>Trang {p+1}/{pages}</span><button type="button" className="m2-btn" disabled={p+1>=pages} onClick={()=>setPage(p+1)}>Sau <Glyph name="chevron_right"/></button></footer>
 </div></dialog>}
 </div>
}
