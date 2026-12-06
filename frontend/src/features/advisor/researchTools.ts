import {normalize,type Metadata} from '../datasets/dataSource';
import {numeric} from '../analytics/engine';
import {requestedYears,methodRequest,discoveryScore} from './discovery';
import {tableFields,type Source,type TableSource} from './sources';
import type {Answer,Citation} from './analyze';
export type ResearchColumn={label:string;unit:string;sourceIds:string[];formula?:string};
export type ResearchProfile={columns:ResearchColumn[];rows:{year:number;values:(number|null)[]}[];sources:Citation[];missing:string[]};
const GDP='wdi-ny-gdp-mktp-cd',IMP='wdi-ne-imp-gnfs-cd',EXP='wdi-ne-exp-gnfs-cd';
const qkey=(s:string)=>normalize(s).replace(/[^a-z0-9]+/g,' ').trim();
export function tradeRequest(q:string){const x=qkey(q);return !methodRequest(q)&&/(phu thuoc.*nhap khau|nhap khau.*phu thuoc|do mo thuong mai|can can (thuong mai|xuat nhap khau)|nhap khau.*(?:tren|so voi|ty le).*gdp|ty (le|trong).*nhap khau.*gdp|nhap khau gdp|xuat khau gdp)/.test(x)&&!/(la gi|khai niem|dinh nghia|cong thuc tinh|du bao|hoi quy)/.test(x)}
export function researchIds(q:string,catalog:Metadata[]){
 if(tradeRequest(q))return [GDP,IMP,EXP].filter(id=>catalog.some(m=>m.id===id));
 if(methodRequest(q))return [];
 const key=qkey(q);
 return catalog.filter(m=>m.frequency==='Hàng năm'&&m.id.startsWith('wdi-')&&(key.includes(qkey(m.title))||key.includes(qkey(m.id))||(m.tableCode&&key.includes(qkey(m.tableCode))))).sort((a,b)=>discoveryScore(q,b)-discoveryScore(q,a)).slice(0,4).map(m=>m.id)
}
export function needsPlanner(q:string,ids:string[]){return !ids.length&&!methodRequest(q)&&/(phan tich|danh gia|nghien cuu|bao cao|so sanh|tac dong|phu thuoc|tiem nang|trien vong)/.test(qkey(q))&&!/(hoi quy|du bao|kiem dinh)/.test(qkey(q))}
export function plannerCatalog(catalog:Metadata[],q:string){return [...catalog].sort((a,b)=>discoveryScore(q,b)-discoveryScore(q,a)).slice(0,55).map(m=>({id:m.id,label:m.title,text:JSON.stringify({title:m.title,unit:m.unit,years:m.years.length?[m.years[0],m.years.at(-1)]:[],source:m.source,indicator:m.indicators.slice(0,3)})}))}
const citation=(s:TableSource):Citation=>({id:s.id,title:s.title,publisher:s.publisher,href:'/datasets/'+encodeURIComponent(s.id)});
function annualMap(s:TableSource){const {time,measures,dimensions}=tableFields(s);if(!time||measures.length!==1||dimensions.some(d=>new Set(s.rows.map(r=>String(r[d.key]))).size!==1))return null;
 const map=new Map<number,number>();for(const r of s.rows){const y=Number(r[time.key]),v=numeric(r[measures[0].key]);if(!Number.isInteger(y)||y<1900||y>2100)continue;if(map.has(y))return null;if(v!==null&&Number.isFinite(v))map.set(y,v)}return map;
}
export function runResearch(q:string,inputs:Source[],plannedIds:string[]=[]):Answer|undefined{
 const trade=tradeRequest(q),ids=trade?[GDP,IMP,EXP]:plannedIds;
 if(ids.length<2)return;
 const tables=ids.map(id=>inputs.find((s):s is TableSource=>s.id===id&&s.kind==='table')).filter((s):s is TableSource=>!!s);
 if(tables.length!==ids.length||tables.some(s=>!s.metadata||s.metadata.frequency!=='Hàng năm'||!s.id.startsWith('wdi-')||s.metadata.geography.join('|')!==tables[0].metadata?.geography.join('|')))return;
 if(trade&&tables.some(s=>s.metadata?.unit!=='USD'||s.metadata.source!=='World Bank – World Development Indicators'))return;
 const maps=tables.map(annualMap);if(maps.some(m=>!m))return;
 const observed=[...new Set(maps.flatMap(m=>[...m!.keys()]))].sort((a,b)=>a-b),ys=requestedYears(q),range=ys.length===2&&/(giai doan|tu .* den|xu huong|dien bien|201[0-9] *[-–] *20)/.test(normalize(q));
 const years=ys.length?(range?Array.from({length:ys[1]-ys[0]+1},(_,i)=>ys[0]+i):ys):observed.slice(-30);
 if(!years.length||years.length>60)return;
 const columns:ResearchColumn[]=tables.map(s=>({label:s.title,unit:s.metadata!.unit??'',sourceIds:[s.id]}));
 if(trade)columns.push({label:'Nhập khẩu/GDP',unit:'%',sourceIds:[IMP,GDP],formula:'M/GDP × 100'},{label:'Độ mở thương mại',unit:'%',sourceIds:[EXP,IMP,GDP],formula:'(X + M)/GDP × 100'},{label:'Cán cân hàng hóa và dịch vụ',unit:'USD',sourceIds:[EXP,IMP],formula:'X − M'});
 const missing:string[]=[];
 const rows=years.map(year=>{const values:(number|null)[]=maps.map((m,i)=>{const v=m!.get(year);if(v===undefined)missing.push(tables[i].title+' '+year);return v??null});
 if(trade){const [g,m,x]=values;values.push(g!==null&&g>0&&m!==null?100*m/g:null,g!==null&&g>0&&m!==null&&x!==null?100*(x+m)/g:null,x!==null&&m!==null?x-m:null)}return {year,values}});
 if(!rows.some(r=>r.values.some(v=>v!==null)))return;
 const sources=tables.map(citation),profile:ResearchProfile={columns,rows,sources,missing};
 const fmt=(v:number|null)=>v===null?'thiếu dữ liệu':new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(v);
 const last=rows.at(-1)!,first=rows[0];
 const evidence=rows.flatMap(r=>r.values.flatMap((v,i)=>v===null?[]:[{label:columns[i].label+' ('+r.year+', '+columns[i].unit+')',value:v,citation:{...(sources.find(s=>s.id===columns[i].sourceIds[0])??sources[0]),reference:columns[i].formula?columns[i].formula+'; '+columns[i].sourceIds.join(' + ')+' / '+r.year:tables[i].rows.find(x=>Number(x.year)===r.year)?.sourceCell?.toString()??String(r.year)}}]));
 const limits=['Các chuỗi được ghép theo năm, cùng phạm vi địa lý. Không nội suy hoặc thay ô thiếu bằng 0.',...(trade?['GDP, xuất khẩu và nhập khẩu đều theo giá hiện hành, USD. Tỷ lệ nhập khẩu/GDP và độ mở thương mại phản ánh quy mô giao thương, không tự chứng minh phụ thuộc hay quan hệ nhân quả. Cán cân tính từ hàng hóa và dịch vụ, không đồng nhất với cán cân thanh toán.']:['Không cộng các chỉ tiêu khác đơn vị hoặc suy diễn quan hệ nhân quả.']),...(missing.length?['Thiếu quan sát: '+missing.slice(0,15).join('; ')+(missing.length>15?'…':'')]:[])];
 return {datasetId:tables[0].id,source:sources[0],title:trade?'Phân tích thương mại và quy mô kinh tế':'Đối chiếu nhiều chỉ tiêu',text:trade?'CT5K đã đối chiếu GDP, xuất khẩu và nhập khẩu cùng kỳ '+first.year+'–'+last.year+'. Năm '+last.year+': nhập khẩu/GDP '+fmt(last.values[3])+'%; độ mở '+fmt(last.values[4])+'%; cán cân '+fmt(last.values[5])+' USD.':'CT5K đối chiếu '+columns.length+' chỉ tiêu trong kỳ '+first.year+'–'+last.year+'.',evidence,limits,next:[],chart:rows.length>1?'line':undefined,researchProfile:profile};
}
