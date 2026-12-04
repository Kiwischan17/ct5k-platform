import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {Glyph} from '../../shared/components/ui';
import {datasetTopics,normalize,type Metadata} from '../datasets/dataSource';
import {csaLabels,csaEnglish} from '../datasets/csa';

const compact=(s:string)=>normalize(s).replace(/[^a-z0-9]/g,'');
const PAGE_SIZE=12;
function searchIndex(m:Metadata){
 const topics=datasetTopics(m);
 return {m,topics,code:normalize(m.tableCode??''),compactCode:compact(m.tableCode??''),title:normalize(m.title),
 text:normalize([m.tableCode,m.id,m.title,m.description,...m.topicPath,...topics.flatMap(c=>[c,csaLabels[c],csaEnglish[c]]),...m.indicators,...m.geography,m.source,m.frequency,...m.years].filter(v=>v!=null).join(' '))};
}
export default function DatasetPicker({catalog,value,onChange,disabled=false}:{catalog:Metadata[];value:string;onChange:(id:string)=>void;disabled?:boolean}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[limit,setLimit]=useState(PAGE_SIZE),[cursor,setCursor]=useState(-1);
 const root=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),listId=useId();
 const selected=catalog.find(m=>m.id===value);
 const index=useMemo(()=>catalog.map(searchIndex),[catalog]);
 const results=useMemo(()=>{
  const q=normalize(query),tokens=q.split(/\s+/).filter(Boolean),cq=compact(q);
  return index.filter(x=>!tokens.length||tokens.every(t=>x.text.includes(t))||!!cq&&!!x.compactCode&&x.compactCode.includes(cq))
   .map(x=>({m:x.m,score:!q?0:(x.code===q||!!cq&&x.compactCode===cq?1000:0)+(x.title===q?200:x.title.startsWith(q)?80:x.title.includes(q)?40:0)+(x.code&&x.code.startsWith(q)?100:0)}))
   .sort((a,b)=>b.score-a.score||a.m.title.localeCompare(b.m.title,'vi',{numeric:true})).map(x=>x.m);
 },[index,query]);
 const shown=results.slice(0,limit),expanded=open&&!disabled;
 useEffect(()=>{if(!open)return;const outside=(e:PointerEvent)=>{if(e.target instanceof Node&&!root.current?.contains(e.target)){setOpen(false);setQuery('');setCursor(-1)}};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside)},[open]);
 useEffect(()=>{if(!expanded||cursor<0)return;document.getElementById(listId+'-'+cursor)?.scrollIntoView({block:'nearest'})},[cursor,expanded,listId]);
 function choose(m:Metadata){onChange(m.id);setQuery('');setOpen(false);setCursor(-1);setLimit(PAGE_SIZE)}
 function edit(q:string){setQuery(q);setOpen(true);setCursor(-1);setLimit(PAGE_SIZE)}
 function close(){setOpen(false);setQuery('');setCursor(-1)}
 return <div ref={root} className="m2-picker" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close()}}>
 <label className="m2-label" htmlFor={listId+'-input'}>Bộ dữ liệu</label>
 <div className="m2-inline-search"><Glyph name="search"/><input ref={input} id={listId+'-input'} type="text" role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={expanded} aria-controls={listId} aria-activedescendant={expanded&&cursor>=0&&cursor<shown.length?listId+'-'+cursor:undefined} disabled={disabled} placeholder="Tìm mã bảng, tên, chủ đề..." value={expanded?query:selected?.title??''} title={!expanded?selected?.title:undefined} onFocus={()=>{if(!open)edit('')}} onChange={e=>edit(e.target.value)} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Escape'){e.preventDefault();close()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!expanded){edit('');return}if(shown.length)setCursor(i=>e.key==='ArrowDown'?Math.min(shown.length-1,i+1):Math.max(0,i-1))}else if(e.key==='Enter'&&expanded&&shown.length){e.preventDefault();choose(shown[cursor>=0&&cursor<shown.length?cursor:0])}}}/>{expanded&&query&&<button type="button" className="m2-search-clear" aria-label="Xóa từ khóa" onClick={()=>{edit('');input.current?.focus()}}><Glyph name="close"/></button>}</div>
 {expanded&&<div className="m2-inline-results"><div id={listId} role="listbox" aria-label="Bộ dữ liệu phù hợp">{shown.map((m,i)=><button type="button" role="option" tabIndex={-1} id={listId+'-'+i} aria-selected={m.id===value} className={'m2-inline-result'+(i===cursor?' active':'')} key={m.id} onPointerDown={e=>e.preventDefault()} onClick={()=>choose(m)}><strong>{m.title}</strong><small>{[m.tableCode,m.topicPath.at(-1)].filter(Boolean).join(' · ')}</small></button>)}</div>{!shown.length&&<p className="m2-inline-empty">Không tìm thấy bộ dữ liệu.</p>}{limit<results.length&&<button type="button" className="m2-inline-more" onPointerDown={e=>e.preventDefault()} onClick={()=>setLimit(n=>n+PAGE_SIZE)}>Xem thêm ({results.length-limit})</button>}</div>}
 </div>
}
