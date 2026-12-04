import {missing,suspiciousMissing,spreadsheetError,stats,type Field,type Frame} from './engine';
import {periodKind} from './recognition';
import type {Cell} from '../datasets/dataSource';

export type Status='pass'|'missing'|'invalid'|'review';
export type Rule={type:string;min?:number;max?:number};
export const statusNames:Record<Status,string>={pass:'Đạt kiểm tra',missing:'Thiếu',invalid:'Vi phạm',review:'Cần xác minh'};
export const statuses:Status[]=['pass','missing','invalid','review'];
export function expected(c:Field,r?:Rule){return r?.type&&r.type!=='auto'?r.type:c.semanticType??c.kind}
export function decimal(v:Cell|undefined):number|null{
 if(typeof v==='number')return Number.isFinite(v)?v:null;
 if(typeof v!=='string'||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v.trim()))return null;
 const n=Number(v);return Number.isFinite(n)?n:null;
}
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
export function outlierRows(a:{row:number;value:number}[],method:string,threshold:number){
 if(a.length<4)return {rows:[],lower:null,upper:null};
 const s=stats(a.map(x=>x.value));
 let lower:number,upper:number;
 if(method==='z'){if(!s.sd||!s.mean&&s.mean!==0)return {rows:[],lower:null,upper:null};lower=s.mean!-threshold*s.sd;upper=s.mean!+threshold*s.sd;}
 else{const iqr=s.q3!-s.q1!;lower=s.q1!-threshold*iqr;upper=s.q3!+threshold*iqr;}
 if(!Number.isFinite(lower)||!Number.isFinite(upper))return {rows:[],lower:null,upper:null};
 return {rows:a.filter(x=>x.value<lower||x.value>upper),lower,upper};
}
export function pearson(f:Frame,a:Field,b:Field,rules:Record<string,Rule>){
 let n=0,mx=0,my=0,sx=0,sy=0,c=0;
 for(const row of f.rows){if(classify(row[a.key],a,rules[a.key]).status!=='pass'||classify(row[b.key],b,rules[b.key]).status!=='pass')continue;const x=decimal(row[a.key]),y=decimal(row[b.key]);if(x===null||y===null)continue;n++;const dx=x-mx,dy=y-my;mx+=dx/n;my+=dy/n;sx+=dx*(x-mx);sy+=dy*(y-my);c+=dx*(y-my)}
 const r=n>=3&&sx>0&&sy>0?c/Math.sqrt(sx)/Math.sqrt(sy):NaN;
 return {n,r:Number.isFinite(r)?Math.min(1,Math.max(-1,r)):null};
}
