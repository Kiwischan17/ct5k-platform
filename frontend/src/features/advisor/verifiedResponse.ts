import {normalize} from '../datasets/dataSource';
import {numeric} from '../analytics/engine';
import {tableFields,type Source,type TableSource} from './sources';
import {requestedYears,factualRequest,methodRequest} from './discovery';
import {annualMetrics,type AnnualMetrics} from './responseMetrics.mjs';
import type {Answer,Citation} from './analyze';
import type {Artifact} from './copilot';
export type SeriesProfile=AnnualMetrics&{unit:string;metric:string;group:string};
export type Alignment={name:string;code:string;year:number;registrations:number;previous:number|null;yoy:number|null;spi:number;rank:number;classification:string;ref:string;note:string};
const fmt=(n:number)=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(n);
const citation=(s:TableSource):Citation=>({id:s.id,title:s.title,publisher:s.publisher,href:s.metadata?'/datasets/'+encodeURIComponent(s.id):undefined});
const key=(s:unknown)=>normalize(s).replace(/[^a-z0-9]+/g,' ').trim();
export function annualAnswer(s:TableSource,q:string):Answer|undefined{
 const query=key(q);
 if(methodRequest(q)||!/(bieu do|truc quan|xu huong|dien bien|giai doan|qua cac nam|cagr|so voi|tang bao nhieu|giam bao nhieu|phan tich)/.test(query))return;
 if(/(theo nganh|cac nganh|tung nganh|xep hang|nganh nao|hoi quy|tuong quan|du bao|du doan|doanh thu|loi nhuan)/.test(query)&&s.id==='nso-v05-01')return;
 if(/(hoi quy|tuong quan|du bao|du doan|xep hang)/.test(query))return;
 const {time,measures,dimensions}=tableFields(s);if(!time||!measures.length)return;
 const metric=measures.find(m=>query.includes(key(m.label)))??(measures.length===1?measures[0]:undefined);if(!metric)return;
 let rows=s.rows;const groups:string[]=[];
 for(const d of dimensions){
  const names=[...new Set(rows.map(r=>String(r[d.key]??'')))];
  const matches=names.filter(n=>key(n).length>2&&query.includes(key(n))).sort((a,b)=>b.length-a.length);
  const group=matches[0]??(s.id==='nso-v05-01'&&/ban le/.test(query)?names.find(n=>key(n).includes('ban buon va ban le')):undefined)??names.find(n=>key(n)==='tong so')??(names.length===1?names[0]:undefined);
  if(group===undefined||matches.some(n=>n!==group&&!key(group).includes(key(n))))return;
  if(s.id==='nso-v05-01'&&key(group)==='tong so'&&/\bnganh\b/.test(query)&&!/(ca nuoc|toan quoc|tong so|viet nam)/.test(query))return;
  rows=rows.filter(r=>String(r[d.key]??'')===group);if(group)groups.push(group);
 }
 const points=rows.flatMap(r=>{const year=Number(r[time.key]),value=numeric(r[metric.key]);return Number.isInteger(year)&&year>=1900&&year<=2100&&value!==null&&Number.isFinite(value)?[{year,value,ref:String(r.sourceCell??year)}]:[]}).sort((a,b)=>a.year-b.year);
 if(!points.length||new Set(points.map(p=>p.year)).size!==points.length)return;
 const ys=requestedYears(q),available=points.map(p=>p.year);
 if(ys.some(y=>!available.includes(y)))return;
 const range=ys.length===2&&/(giai doan|tu .* den|bieu do|xu huong|cagr|dien bien|phan tich)/.test(query);
 const selected=ys.length?points.filter(p=>range?p.year>=ys[0]&&p.year<=ys[1]:ys.includes(p.year)):points.slice(-30);
 if(selected.length===1&&/(so voi|tang bao nhieu|giam bao nhieu)/.test(query)){const prev=points.find(p=>p.year===selected[0].year-1);if(prev)selected.unshift(prev)}
 if(!selected.length)return;
 const stats=annualMetrics(selected,points.find(p=>p.year===selected[0].year-1));if(!stats)return;
 const first=stats.series[0],last=stats.series.at(-1)!,unit=s.metadata?.unit??'',group=groups.join(' / ');
 const seriesProfile:SeriesProfile={...stats,unit,metric:metric.label,group};
 const source=citation(s);
 const pct=(v:number|null)=>v===null?'không tính được':fmt(v)+'%';
 const text=selected.length===1?`${group?group+', ':''}${last.year}: ${fmt(last.value)} ${unit}. YoY: ${pct(last.yoy)}.`:`${group?group+'. ':''}${first.year}–${last.year}: từ ${fmt(first.value)} đến ${fmt(last.value)} ${unit}; chênh lệch ${fmt(stats.delta)}; CAGR ${pct(stats.cagr)}. Năm cao nhất trong phạm vi: ${stats.peak.year} (${fmt(stats.peak.value)}); thấp nhất: ${stats.trough.year} (${fmt(stats.trough.value)}). YoY năm cuối: ${pct(last.yoy)}.`;
 return {datasetId:s.id,source,title:metric.label+(group?' — '+group:''),text,evidence:stats.series.map(p=>({label:String(p.year),value:p.value,citation:{...source,reference:p.ref}})),chart:stats.series.length>1?'line':undefined,seriesProfile,limits:[...(s.metadata?.publicNotes??[]),'YoY chỉ tính khi có năm liền trước và mẫu số dương. CAGR tính từ hai đầu kỳ, không phải dự báo.'],next:[]};
}
export function alignSPI(s:TableSource,model:Source|undefined,q:string):Alignment|undefined{
 if(s.id!=='nso-v05-01'||model?.kind!=='document'||!/(\bspi\b|tiem nang nganh)/.test(key(q)))return;
 const years=requestedYears(q);if(years.length&&(!years.includes(2024)||years.some(y=>y>2024)))return;
 const mapping:Record<string,string>={'1':'A','4':'B','5':'C','7':'F','9':'G','10':'H','11':'I','12':'J','13':'K','14':'L','15':'M','16':'N','17':'P','18':'Q','19':'R','20':'S'};
 const names=s.rows.filter(r=>Number(r.year)===2024&&mapping[String(r.industryCode)]).map(r=>({row:r,name:key(r.industry)}));
 const query=key(q),hit=names.filter(x=>query.includes(x.name)||(String(x.row.industryCode)==='9'&&/ban le/.test(query))).sort((a,b)=>b.name.length-a.name.length);
 if(hit.length!==1)return;
 const row=hit[0].row,code=mapping[String(row.industryCode)],value=numeric(row.value);
 if(value===null)return;
 const prev=s.rows.find(r=>r.industryCode===row.industryCode&&Number(r.year)===2023),previous=prev?numeric(prev.value):null;
 for(const passage of model.passages){
  try{const x=JSON.parse(passage.text);if(x.sector_id!==code||x.year!==2024||key(x.sector_name)!==key(row.industry)||!Number.isFinite(x.spi)||!Number.isFinite(x.rank))continue;
   return {name:String(row.industry),code,year:2024,registrations:value,previous,yoy:previous!==null&&previous>0?100*(value/previous-1):null,spi:x.spi,rank:x.rank,classification:String(x.classification),ref:String(row.sourceCell??'2024'),note:'Đối chiếu tên ngành và cùng năm 2024; chưa xác minh hoàn toàn đồng nhất phạm vi thống kê. SPI là điểm tương đối, không phải xác suất thành công.'};
  }catch{/* skip invalid passage */}
 }
}
export function evidenceGuard(q:string,sources:Source[],verified?:Answer):Artifact|undefined{
 if(methodRequest(q)||!factualRequest(q))return;
 const ys=requestedYears(q),query=key(q);
 const tables=sources.filter(s=>s.kind==='table');
 const tableYears=[...new Set(tables.flatMap(s=>s.metadata?.years??s.rows.map(r=>Number(r.year)).filter(Number.isInteger)))];
 const future=ys.filter(y=>y>new Date().getFullYear());
 const mismatch=/(doanh thu|loi nhuan)/.test(query)&&/doanh nghiep.*(thanh lap|dang ky)/.test(query);
 if(future.length&&future.some(y=>!tableYears.includes(y))||mismatch&&!verified){
  return {title:'Chưa đủ dữ liệu để xác nhận',sections:[{title:'Phạm vi bằng chứng',body:future.length?`Chưa có quan sát được xác nhận cho năm ${future.join(', ')} trong các nguồn hiện tại. Không thể trình bày giá trị tương lai như số liệu thực tế.`:'Chưa xác nhận được dữ liệu doanh thu hoặc lợi nhuận riêng của nhóm doanh nghiệp mới thành lập. Số doanh nghiệp đăng ký mới không đo lường doanh thu hay lợi nhuận.'}],sources:[],gaps:['Cần nguồn đúng chỉ tiêu, nhóm doanh nghiệp và thời kỳ yêu cầu.'],next:[]};
 }
}
