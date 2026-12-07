import {useEffect,useRef,useState} from 'react';
import {Glyph} from './ui';
import type {Column,Observation,Metadata} from '../../features/datasets/dataSource';
import './columnPicker.css';
export type ColumnChoice={key:string;label:string;detail?:string};
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().trim();
export function ColumnChecklist({columns,selected,onChange}:{columns:ColumnChoice[];selected:string[];onChange:(keys:string[])=>void}){
 const [query,Q]=useState(''),checked=new Set(selected),shown=columns.filter(c=>normalize(c.label+' '+(c.detail??'')).includes(normalize(query)));
 const update=(key:string,yes:boolean)=>onChange(columns.filter(c=>c.key===key?yes:checked.has(c.key)).map(c=>c.key));
 return <div className="ct-column-checklist"><div className="ct-column-tools">{columns.length>3&&<label className="ct-column-search"><Glyph name="search"/><input aria-label="Tìm cột" placeholder="Tìm cột..." value={query} onChange={e=>Q(e.target.value)}/></label>}<button type="button" onClick={()=>onChange(columns.filter(c=>checked.has(c.key)||shown.some(v=>v.key===c.key)).map(c=>c.key))} disabled={!shown.length}>{query.trim()?'Chọn kết quả':'Chọn tất cả'}</button><button type="button" onClick={()=>onChange(columns.filter(c=>checked.has(c.key)&&!shown.some(v=>v.key===c.key)).map(c=>c.key))} disabled={!shown.length}>{query.trim()?'Bỏ chọn kết quả':'Bỏ chọn'}</button><span>{checked.size}/{columns.length} cột</span></div><div className="ct-column-list">{shown.map(c=><label key={c.key}><input type="checkbox" checked={checked.has(c.key)} onChange={e=>update(c.key,e.target.checked)}/>{c.detail&&<small>{c.detail}</small>}<span title={c.label}>{c.label}</span></label>)}{!shown.length&&<p>Không tìm thấy cột.</p>}</div></div>
}
export function projectColumns<T extends {fields:Column[];rows:Observation[];metadata?:Metadata}>(table:T,keys:string[]):T{
 const keep=new Set(keys),fields=table.fields.filter(c=>keep.has(c.key));
 if(!fields.length)throw Error('Chọn ít nhất một cột.');
 return {...table,fields,rows:table.rows.map(r=>Object.fromEntries(fields.map(c=>[c.key,r[c.key]??null]))),...(table.metadata?{metadata:{...table.metadata,columns:table.metadata.columns.filter(c=>keep.has(c.key)),rowCount:table.rows.length}}:{})};
}
export default function ColumnPicker({title,columns,rows,onCancel,onConfirm,confirmLabel='Nạp dữ liệu'}:{title:string;columns:Column[];rows:Observation[];onCancel:()=>void;onConfirm:(keys:string[])=>void;confirmLabel?:string}){
 const ref=useRef<HTMLDialogElement>(null),[selected,S]=useState(()=>columns.map(c=>c.key));const chosen=columns.filter(c=>selected.includes(c.key));
 useEffect(()=>{const el=ref.current;if(el&&!el.open)el.showModal();return()=>{if(el?.open)el.close()}},[]);
 return <dialog ref={ref} className="ct-column-dialog" aria-label="Chọn cột dữ liệu" onCancel={e=>{e.preventDefault();onCancel()}}><header><div><h2>Chọn cột dữ liệu</h2><p>{title}</p></div><button type="button" className="ct-column-close" aria-label="Đóng" onClick={onCancel}><Glyph name="close"/></button></header><div className="ct-column-body"><ColumnChecklist columns={columns} selected={selected} onChange={S}/><div className="ct-column-preview"><h3>Xem trước bảng</h3>{chosen.length?<div className="ct-column-preview-scroll"><table><thead><tr>{chosen.map(c=><th key={c.key}>{c.label}</th>)}</tr></thead><tbody>{rows.slice(0,8).map((r,i)=><tr key={i}>{chosen.map(c=><td key={c.key}>{r[c.key]==null?'—':String(r[c.key])}</td>)}</tr>)}</tbody></table></div>:<p>Chưa chọn cột.</p>}</div></div><footer><span>{rows.length.toLocaleString('vi-VN')} dòng · {chosen.length} cột</span><div><button type="button" onClick={onCancel}>Hủy</button><button type="button" className="primary" disabled={!chosen.length} onClick={()=>onConfirm(chosen.map(c=>c.key))}>{confirmLabel}</button></div></footer></dialog>
}
