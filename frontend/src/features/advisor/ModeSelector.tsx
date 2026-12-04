import {useEffect,useRef,useState} from 'react';
import {Glyph} from '../../shared/components/ui';
import {modes,type ProcessingMode} from './processingMode';
import type {AIProvider} from './copilot';
type Props={mode:ProcessingMode;onMode:(m:ProcessingMode)=>void;providers:AIProvider[];providerChoice:string;onProvider:(p:string)=>void;aiEnabled:boolean;onAIEnabled:(v:boolean)=>void;usage:number;status:'loading'|'ready'|'unavailable';busy:boolean};
export default function ModeSelector(p:Props){
 const [open,setOpen]=useState(false),[advanced,setAdvanced]=useState(false);
 const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const current=modes.find(m=>m.id===p.mode)??modes[0];
 useEffect(()=>{if(!open)return;const click=(e:PointerEvent)=>{if(e.target instanceof Node&&!root.current?.contains(e.target))setOpen(false)};const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}};document.addEventListener('pointerdown',click);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',click);document.removeEventListener('keydown',key)}},[open]);
 return <div className="m4-mode-selector" ref={root}>
 <button type="button" ref={trigger} className="m4-mode-trigger" aria-expanded={open} aria-label="Chọn chế độ AI" onClick={()=>setOpen(v=>!v)}><Glyph name={current.icon}/><span>{!p.aiEnabled?'Tính toán nội bộ':current.label}</span><Glyph name="expand_more"/></button>
 {open&&<div className="m4-mode-menu" role="group" aria-label="Chế độ xử lý">
 <small className="m4-mode-heading">CT5K INTELLIGENCE</small>
 {modes.map(m=><button type="button" className="m4-mode-option" key={m.id} aria-pressed={p.mode===m.id} disabled={p.busy} onClick={()=>{p.onMode(m.id);p.onAIEnabled(true);setOpen(false);trigger.current?.focus()}}><Glyph name={m.icon}/><span><strong>{m.label}</strong><small>{m.description}</small></span>{p.mode===m.id&&<Glyph name="check"/>}</button>)}
 <div className="m4-mode-divider"/>
 <button type="button" className="m4-mode-advanced" aria-expanded={advanced} onClick={()=>setAdvanced(v=>!v)}><Glyph name="tune"/><span>Cài đặt nâng cao</span><Glyph name={advanced?'expand_less':'expand_more'}/></button>
 {advanced&&<div className="m4-mode-extra"><small className="m4-mode-heading">Nhà cung cấp AI</small>
 {[{id:'auto',name:'Tự động (khuyến nghị)',model:''},...p.providers].map(provider=><button type="button" key={provider.id} className="m4-provider-option" aria-pressed={p.providerChoice===provider.id} disabled={p.busy} onClick={()=>p.onProvider(provider.id)}><span>{provider.name}{provider.model&&<small>{provider.model}</small>}</span>{p.providerChoice===provider.id&&<Glyph name="check"/>}</button>)}
 <small>{p.providerChoice==='auto'?'Tự chuyển sang nhà cung cấp khả dụng khi gặp lỗi hoặc hết hạn mức.':'Chỉ sử dụng nhà cung cấp đã chọn; không chuyển dự phòng.'}</small>
 {p.status!=='ready'&&<small>{p.status==='loading'?'Đang kết nối AI…':'Chưa có dịch vụ AI khả dụng.'}</small>}
 <label className="m4-mode-toggle"><input type="checkbox" checked={p.aiEnabled} disabled={p.busy} onChange={e=>p.onAIEnabled(e.target.checked)}/> Sử dụng AI bên ngoài</label><small>Khi tắt, chỉ tính toán nội bộ trên CT5K.</small><small>{p.usage.toLocaleString('vi-VN')} token đã sử dụng (phản hồi thành công)</small></div>}
 </div>}
 </div>
}
