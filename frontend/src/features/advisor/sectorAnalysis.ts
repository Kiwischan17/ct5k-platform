import {numeric} from '../analytics/engine';
import {normalize} from '../datasets/dataSource';
import {tableFields,type TableSource} from './sources';
import type {Answer,Evidence} from './analyze';

const fmt=(v:number)=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(v);
export function sectorAnalysis(s:TableSource,question:string):Answer|undefined {
 const q=normalize(question);
 if(s.metadata?.id!=='nso-v05-01'||!(/(theo nganh|cac nganh|tung nganh|xep hang|nganh nao|tat ca nganh)/.test(q)))return;
 const {time,measures,dimensions}=tableFields(s);
 if(!time||!measures.length||!dimensions.length)return;
 const metric=measures[0].key,dim=dimensions[0].key;
 const available=[...new Set(s.rows.map(r=>Number(r[time.key])).filter(y=>Number.isInteger(y)&&y>=1900&&y<=2100))].sort((a,b)=>a-b);
 const asked=[...new Set((q.match(/\b(?:19|20)\d{2}\b/g)??[]).map(Number))].sort((a,b)=>a-b);
 if(asked.some(y=>!available.includes(y)))return;
 const years=asked.length===2?available.filter(y=>y>=asked[0]&&y<=asked[1]):asked.length?asked:available.slice(-5);
 if(!years.length)return;
 const first=years[0],last=years.at(-1)!;
 const groups=new Map<string,Map<number,{value:number;ref:string}>>();
 const invalid=new Set<string>();
 for(const row of s.rows){
  // V05.01 source groups overlap; use only leaf codes, never sum them.
  if(['0','2','3','8'].includes(String(row.industryCode)))continue;
  const label=String(row[dim]??''),year=Number(row[time.key]),value=numeric(row[metric]);
  if(!label||!years.includes(year)||value===null)continue;
  const g=groups.get(label)??new Map();
  if(g.has(year))invalid.add(label);
  g.set(year,{value,ref:String(row.sourceCell??year)});groups.set(label,g);
 }
 const records=[...groups].filter(([name,g])=>!invalid.has(name)&&years.every(y=>g.has(y))).map(([name,g])=>{
  const values=years.map(y=>g.get(y)!.value),rates=values.slice(1).flatMap((v,i)=>years[i+1]-years[i]===1&&values[i]>0?[100*(v/values[i]-1)]:[]);
  const mean=rates.length?rates.reduce((a,b)=>a+b,0)/rates.length:null;
  const sd=mean!==null&&rates.length>=2?Math.sqrt(rates.reduce((a,b)=>a+(b-mean)**2,0)/(rates.length-1)):null;
  const cagr=last>first&&values[0]>0&&values.at(-1)!>=0?100*((values.at(-1)!/values[0])**(1/(last-first))-1):null;
  return {name,values,cagr,mean,sd,rates,refs:years.map(y=>g.get(y)!.ref)};
 });
 if(!records.length)return;
 const growth=years.length>1&&/(tang truong|cagr|tiem nang|toc do|bien dong|on dinh)/.test(q);
 records.sort((a,b)=>growth?(b.cagr??-Infinity)-(a.cagr??-Infinity):b.values.at(-1)!-a.values.at(-1)!);
 const citation={id:s.id,title:s.title,publisher:s.publisher,href:'/datasets/'+s.id};
 const evidence:Evidence[]=records.filter(r=>!growth||r.cagr!==null).map(r=>({label:r.name,value:growth?r.cagr!:r.values.at(-1)!,citation:{...citation,reference:r.refs.join(', ')}}));
 if(!evidence.length)return;
 const top=evidence[0],unit=growth?'%':' doanh nghiệp';
 return {datasetId:s.id,source:citation,title:growth?'Tăng trưởng bình quân năm theo ngành (CAGR)':'Số doanh nghiệp mới theo ngành năm '+last,text:`Phạm vi ${first}–${last}; ${records.length} mục ngành chi tiết có đủ dữ liệu. Dẫn đầu theo ${growth?'CAGR':'số doanh nghiệp năm cuối'}: ${top.label} (${fmt(Number(top.value))}${unit}). Không đồng nhất mức gia nhập thị trường với tiềm năng đầu tư.`,evidence,chart:'bar',limits:['Loại tổng số và các nhóm tổng hợp mã 0, 2, 3, 8 của V05.01 để tránh chồng lặp. Không cộng các mục ngành.','CAGR dùng hai đầu kỳ; YoY chỉ tính giữa hai năm liên tiếp có mẫu số dương; độ lệch chuẩn mẫu tính trên tối thiểu hai YoY.','Dữ liệu bản sao PX-Web, chưa xác minh trạng thái sơ bộ/chính thức.'],next:['Đối chiếu thêm doanh nghiệp rút lui, doanh thu và SPI CT5K trước khi đánh giá tiềm năng.'],sectorProfile:{years,records,unit:growth?'%':'Doanh nghiệp'}};
}
