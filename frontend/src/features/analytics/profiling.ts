import {missing,suspiciousMissing,spreadsheetError,stats,numeric,type Field,type Frame} from './engine';
import {periodKind} from './recognition';
import type {Cell} from '../datasets/dataSource';

export type Status='pass'|'missing'|'invalid'|'review';
export type Rule={type:string;min?:number;max?:number};
export const statusNames:Record<Status,string>={pass:'Đạt kiểm tra',missing:'Thiếu',invalid:'Vi phạm',review:'Cần xác minh'};
export const statuses:Status[]=['pass','missing','invalid','review'];
export function expected(c:Field,r?:Rule){return r?.type&&r.type!=='auto'?r.type:c.semanticType??c.kind}
export const decimal=numeric;
export function classify(v:Cell|undefined,c:Field,r?:Rule):{status:Status;reason:string}{
 if(missing(v))return {status:'missing',reason:'Ô trống hoặc ký hiệu thiếu đã quy ước'};
 if(spreadsheetError(v))return {status:'invalid',reason:'Lỗi bảng tính'};
 if(suspiciousMissing(v))return {status:'review',reason:'Ký hiệu có thể biểu thị dữ liệu thiếu'};
 const t=expected(c,r),n=decimal(v);
 if(t==='mixed')return {status:'review',reason:'Kiểu hỗn hợp; cần xác định kiểu mong đợi'};
 if((t==='number'||t==='integer')&&(n===null||t==='integer'&&!Number.isInteger(n)))return {status:'invalid',reason:t==='integer'?'Không phải số nguyên':'Không đọc được số hữu hạn theo định dạng thập phân'};
 if(t==='boolean'&&typeof v!=='boolean')return {status:'invalid',reason:'Không phải giá trị logic true/false'};
 if(t==='date'&&periodKind(String(v))!=='day')return {status:'invalid',reason:'Ngày ISO YYYY-MM-DD không hợp lệ'};
 if(t==='period'&&!periodKind(String(v)))return {status:'invalid',reason:'Không khớp định dạng kỳ được hỗ trợ'};
 if(t==='text'&&r?.type==='text'&&typeof v!=='string')return {status:'invalid',reason:'Không phải văn bản'};
 if(r?.min!==undefined&&(n===null||n<r.min))return {status:'invalid',reason:'Nhỏ hơn giới hạn dưới '+r.min};
 if(r?.max!==undefined&&(n===null||n>r.max))return {status:'invalid',reason:'Lớn hơn giới hạn trên '+r.max};
 return {status:'pass',reason:'Không vi phạm quy tắc đang áp dụng'};
}
export function quality(f:Frame,rules:Record<string,Rule>){
 return f.fields.map(field=>{
  const counts:Record<Status,number>={pass:0,missing:0,invalid:0,review:0};
  const distinct=new Set<string>(),validDistinct=new Set<string>();
  for(const r of f.rows){const v=r[field.key],s=classify(v,field,rules[field.key]).status;counts[s]++;if(s!=='missing')distinct.add(JSON.stringify(v));if(s==='pass')validDistinct.add(JSON.stringify(v));}
  return {field,counts,distinct:distinct.size,validDistinct:validDistinct.size};
 });
}
export function duplicateRows(f:Frame,keys:string[],skipMissing:boolean){
 if(!keys.length)return [];
 const seen=new Map<string,number>(),out:{row:number;first:number}[]=[];
 f.rows.forEach((r,i)=>{const values=keys.map(k=>r[k]);if(skipMissing&&values.some(missing))return;const k=JSON.stringify(values.map(v=>missing(v)?null:v));const first=seen.get(k);if(first!==undefined)out.push({row:i+1,first});else seen.set(k,i+1)});
 return out;
}
// Keep each reference record once and place its duplicate records immediately after it.
export function duplicateDetailRows(f:Frame,pairs:{row:number;first:number}[]){
 const groups=new Map<number,number[]>();
 for(const {row,first} of pairs){const group=groups.get(first);if(group)group.push(row);else groups.set(first,[row])}
 return [...groups].sort((a,b)=>a[0]-b[0]).flatMap(([first,rows])=>[first,...rows].map(row=>({row,reference:row===first?null:first,values:f.fields.map(c=>f.rows[row-1][c.key]??null)})));
}
export function outlierRows(a:{row:number;value:number}[],method:string,threshold:number){
 const valid=a.filter(x=>Number.isFinite(x.value)),n=valid.length,s=stats(valid.map(x=>x.value)),iqr=s.q1===null||s.q3===null?null:s.q3-s.q1;
 const base={n,q1:s.q1,median:s.median,q3:s.q3,iqr,mean:s.mean,sd:s.sd};
 const empty=(reason:string)=>({...base,rows:[] as (typeof a[number]&{z:number|null;side:string})[],lower:null,upper:null,rate:null,whiskers:null as number[]|null,reason});
 if(!Number.isFinite(threshold)||threshold<=0)return empty('Ngưỡng phải là số dương.');
 if(n<4)return empty('Cần ít nhất 4 quan sát hợp lệ.');
 if(method==='z'&&(!s.sd||s.mean===null))return empty('Z-score cần độ lệch chuẩn mẫu dương.');
 const lower=method==='z'?s.mean!-threshold*s.sd!:s.q1!-threshold*iqr!,upper=method==='z'?s.mean!+threshold*s.sd!:s.q3!+threshold*iqr!;
 if(!Number.isFinite(lower)||!Number.isFinite(upper))return empty('Không tính được ngưỡng hữu hạn.');
 const rows=valid.filter(x=>x.value<lower||x.value>upper).map(x=>({...x,z:s.sd&&s.mean!==null?(x.value-s.mean)/s.sd:null,side:x.value<lower?'Dưới ngưỡng':'Trên ngưỡng'}));
 const inner=valid.filter(x=>x.value>=lower&&x.value<=upper).map(x=>x.value);
 // Conventional Tukey whiskers use the most extreme observed non-outlier, not the fence itself.
 const whiskers=method==='iqr'&&inner.length?[inner.reduce((a,b)=>Math.min(a,b)),s.q1!,s.median!,s.q3!,inner.reduce((a,b)=>Math.max(a,b))]:null;
 return {...base,rows,lower,upper,rate:100*rows.length/n,whiskers,reason:''};
}
export function pearson(f:Frame,a:Field,b:Field,rules:Record<string,Rule>){
 let n=0,mx=0,my=0,sx=0,sy=0,c=0;
 for(const row of f.rows){if(classify(row[a.key],a,rules[a.key]).status!=='pass'||classify(row[b.key],b,rules[b.key]).status!=='pass')continue;const x=decimal(row[a.key]),y=decimal(row[b.key]);if(x===null||y===null)continue;n++;const dx=x-mx,dy=y-my;mx+=dx/n;my+=dy/n;sx+=dx*(x-mx);sy+=dy*(y-my);c+=dx*(y-my)}
 const r=n>=3&&sx>0&&sy>0?c/Math.sqrt(sx)/Math.sqrt(sy):NaN;
 return {n,r:Number.isFinite(r)?Math.min(1,Math.max(-1,r)):null};
}
