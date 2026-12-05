import {aggregate,isMeasure,missing,numeric,type Frame,type Field} from './engine';
import {filterReportRows,validReportFilters,type ReportFilter} from './reportTableFilters';
export type ReportMeasure={id:string;name:string;sourceId:string;sourceName:string;frame:Frame;keys:string[];field:string;method:string;filters:ReportFilter[]};
export type ReportFormula={id:string;name:string;left:string;right:string;method:'difference'|'ratio'|'growth'};
export type ReportComposition={base:Frame;keys:string[];filters:ReportFilter[];measures:ReportMeasure[];formulas:ReportFormula[]};
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase().trim();
const year=(c:Field)=>/^(nam|year)$/.test(norm(c.label));
function token(row:Frame['rows'][number],fields:Field[]):string|null{
 const parts=fields.map(c=>{const v=row[c.key];if(missing(v))return null;if(year(c)&&/^\d{4}$/.test(String(v)))return ['year',String(v)];return [typeof v,v]});
 return parts.some(v=>v===null)?null:JSON.stringify(parts)
}
export function composeReport(r:ReportComposition):{frame:Frame;unmatched:number;missingKeys:number}{
 const keys=r.keys.map(k=>r.base.fields.find(c=>c.key===k));if(!keys.length||keys.some(k=>!k)||new Set(r.keys).size!==r.keys.length)throw Error('Chọn khóa phân nhóm khác nhau.');
 if(!r.measures.length)throw Error('Thêm ít nhất một chỉ tiêu.');if(r.measures.length+r.formulas.length>30)throw Error('Tối đa 30 cột chỉ tiêu.');
 if(!validReportFilters(r.filters))throw Error('Khoảng lọc không hợp lệ.');
 const fields=keys as Field[],base=filterReportRows(r.base,r.filters),rows=new Map<string,Frame['rows'][number]>();let missingKeys=0,unmatched=0;
 for(const row of base.rows){const k=token(row,fields);if(k===null){missingKeys++;continue}if(!rows.has(k))rows.set(k,Object.fromEntries(fields.map(c=>[c.key,row[c.key]])))}
 if(!rows.size)throw Error('Không có nhóm phù hợp.');if(rows.size>50000)throw Error('Quá 50.000 nhóm.');
 const outputFields:Field[]=[...fields];const notes=[...base.notes,'Khóa nhóm: '+fields.map(c=>c.label).join(', ')];
 for(const m of r.measures){
  const label=m.name.trim()||m.frame.fields.find(c=>c.key===m.field)?.label||'Chỉ tiêu';
  const mk=m.keys.map(k=>m.frame.fields.find(c=>c.key===k)),measure=m.frame.fields.find(c=>c.key===m.field);
  if(mk.length!==fields.length||mk.some(k=>!k)||new Set(m.keys).size!==m.keys.length)throw Error(label+': chọn đủ khóa tương ứng.');
  if(!measure||!isMeasure(measure)||m.keys.includes(m.field))throw Error(label+': chọn biến định lượng khác khóa.');
  if(!['none','sum','mean','median','count','min','max'].includes(m.method)||!validReportFilters(m.filters))throw Error(label+': phép tính hoặc bộ lọc không hợp lệ.');
  const groups=new Map<string,{n:number;values:number[]}>();
  for(const row of filterReportRows(m.frame,m.filters).rows){const k=token(row,mk as Field[]);if(k===null||!rows.has(k))continue;let g=groups.get(k);if(!g){g={n:0,values:[]};groups.set(k,g)}g.n++;const v=numeric(row[m.field]);if(v!==null)g.values.push(v)}
  for(const [k,row] of rows){const g=groups.get(k);if(!g){row[m.id]=null;unmatched++;continue}if(m.method==='none'&&g.n!==1)throw Error(label+': nhiều dòng cùng khóa. Lọc thêm hoặc chọn phép tổng hợp phù hợp.');const value=m.method==='none'?g.values[0]??null:aggregate(g.values,m.method);row[m.id]=value!==null&&Number.isFinite(value)?value:null}
  outputFields.push({key:m.id,label,role:'dimension',kind:'number',analysisRole:'measure'});
  notes.push(label+': '+m.sourceName+'; '+m.method+'; khóa '+(mk as Field[]).map(c=>c.label).join(', ')+'; lọc '+JSON.stringify(m.filters));
 }
 for(const m of r.formulas){if(!outputFields.some(c=>c.key===m.left&&isMeasure(c))||!outputFields.some(c=>c.key===m.right&&isMeasure(c))||m.left===m.right)throw Error('Chọn hai chỉ tiêu khác nhau cho '+(m.name||'cột tính')+'.');
  for(const row of rows.values()){const a=numeric(row[m.left]),b=numeric(row[m.right]);const value=a===null||b===null?null:m.method==='difference'?a-b:m.method==='ratio'?b!==0?100*a/b:null:b>0?100*(a-b)/b:null;row[m.id]=value!==null&&Number.isFinite(value)?value:null}
  const label=m.name.trim()||(m.method==='difference'?'Chênh lệch':m.method==='ratio'?'Tỷ lệ (%)':'Tăng trưởng (%)');outputFields.push({key:m.id,label,role:'dimension',kind:'number',analysisRole:'measure'});notes.push(label+': '+m.method+' ('+m.left+', '+m.right+')');
 }
 if(unmatched)notes.push(unmatched+' ô không có khóa tương ứng, giữ trống.');if(missingKeys)notes.push(missingKeys+' dòng nguồn thiếu khóa, không đưa vào nhóm.');
 return {frame:{name:'Bảng tổng hợp',source:[...new Set([base.source,...r.measures.map(m=>m.frame.source)])].join('; '),fields:outputFields,rows:[...rows.values()],notes},unmatched,missingKeys};
}
