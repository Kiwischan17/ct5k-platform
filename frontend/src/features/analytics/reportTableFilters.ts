import {missing,numeric,type Frame} from './engine';
type Value=Frame['rows'][number][string];
export type ReportFilter={key:string;mode:'include'|'exclude'|'range';values:string[];min:string;max:string};
export type ReportTableSelection={frame:Frame;columns:string[];filters:ReportFilter[]};
export function filterValue(v:Value|undefined):string{return missing(v)?'missing':JSON.stringify([typeof v,v])}
export function tableFilterOptions(frame:Frame,key:string){const map=new Map<string,string>();for(const row of frame.rows){const v=row[key],id=filterValue(v);if(!map.has(id))map.set(id,missing(v)?'(Thiếu)':String(v))}return [...map].map(([id,label])=>({id,label})).sort((a,b)=>a.label.localeCompare(b.label,'vi',{numeric:true}))}
export function filterReportRows(frame:Frame,filters:ReportFilter[]):Frame{
 const keys=new Set(frame.fields.map(f=>f.key));
 const active=filters.filter(r=>keys.has(r.key)&&(r.mode==='range'?r.min.trim()!==''||r.max.trim()!=='':r.values.length>0)).map(r=>({...r,selected:new Set(r.values),lo:r.min.trim()===''?-Infinity:Number(r.min),hi:r.max.trim()===''?Infinity:Number(r.max)}));
 if(!active.length)return frame;
 return {...frame,rows:frame.rows.filter(row=>active.every(r=>{if(r.mode==='range'){const n=numeric(row[r.key]);return n!==null&&n>=r.lo&&n<=r.hi}const hit=r.selected.has(filterValue(row[r.key]));return r.mode==='include'?hit:!hit}))};
}
export function projectReportTable(selection:ReportTableSelection):Frame{const f=filterReportRows(selection.frame,selection.filters);return {...f,fields:f.fields.filter(c=>selection.columns.includes(c.key))}}
export function validReportFilters(filters:ReportFilter[]):boolean{return filters.every(r=>r.mode!=='range'||((!r.min.trim()||Number.isFinite(Number(r.min)))&&(!r.max.trim()||Number.isFinite(Number(r.max)))&&(!r.min.trim()||!r.max.trim()||Number(r.min)<=Number(r.max))))}

export function checkedReportValues(options:{id:string}[],rule?:ReportFilter):Set<string>{
 if(!rule||rule.mode==='range'||!rule.values.length)return new Set(options.map(o=>o.id));
 const values=new Set(rule.values);return new Set(options.filter(o=>rule.mode==='include'?values.has(o.id):!values.has(o.id)).map(o=>o.id));
}
export function updateReportValueSelection(filters:ReportFilter[],key:string,options:{id:string}[],checked:ReadonlySet<string>):ReportFilter[]{
 const rest=filters.filter(r=>r.key!==key),selected=options.filter(o=>checked.has(o.id)).map(o=>o.id);
 if(selected.length===options.length)return rest;
 // An empty selection must match no rows, rather than the legacy empty inclusion (no restriction).
 return [...rest,{key,mode:selected.length?'include':'exclude',values:selected.length?selected:options.map(o=>o.id),min:'',max:''}];
}
