import {normalize,type Metadata} from '../datasets/dataSource';
import {tableFields,type Source,type TableSource} from './sources';
import {type Answer} from './analyze';
import type {ProcessingMode} from './processingMode';
import {requestedYears,factualRequest,methodRequest} from './discovery';
export type AIProvider={id:string;name:string;model:string};
export type Artifact={title:string;sections:{title:string;body:string}[];sources:string[];gaps:string[];next:string[]};
export type Context={id:string;label:string;text:string;href?:string};
export type ResponseAI={artifact:Artifact;provider:string;model:string;usage:{input:number;output:number}};
export type Intent='chat'|'advisor'|'report'|'refine';
const rank=(q:string,s:string)=>normalize(q).split(/[^a-z0-9]+/).filter(w=>w.length>=3&&normalize(s).includes(w)).length;
export const serialize=(a:Artifact)=>[a.title,...a.sections.map(s=>s.title+'\n'+s.body),'Dữ liệu cần bổ sung:\n'+a.gaps.join('\n'),'Hành động tiếp theo:\n'+a.next.join('\n')].join('\n\n');
// Keep complete small tables; prioritize explicitly requested periods and their baselines.
export function tableContext(q:string,s:TableSource){
 const {time}=tableFields(s),years=requestedYears(q),range=years.length===2&&/(giai doan|tu .* den|xu huong|dien bien|bieu do|cagr)/.test(normalize(q));
 const year=(r:Record<string,unknown>)=>time?Number(r[time.key]):NaN;
 const relevant=(y:number)=>years.includes(y)||years.includes(y+1)||range&&y>=years[0]&&y<=years[1];
 const ranked=s.rows.map((r,i)=>({r,i,priority:relevant(year(r))?1:0,score:rank(q,Object.values(r).join(' '))})).sort((a,b)=>b.priority-a.priority||b.score-a.score||a.i-b.i);
 const base={kind:'table',title:s.title,publisher:s.publisher,unit:s.metadata?.unit,columns:s.fields.map(f=>({key:f.key,label:f.label,role:f.role})),rowCount:s.rows.length,availableYears:time?[...new Set(s.rows.map(year).filter(Number.isInteger))].sort((a,b)=>a-b):[],requestedYears:years};
 const picked:typeof s.rows=[];let length=JSON.stringify(base).length;
 for(const {r} of ranked){const n=JSON.stringify(r).length+1;if(length+n>5400)continue;if(picked.length>=60)break;picked.push(r);length+=n}
 if(time)picked.sort((a,b)=>year(a)-year(b));
 return {...base,rows:picked,includedYears:time?[...new Set(picked.map(year).filter(Number.isInteger))]:[],coverage:picked.length===s.rows.length?'Toàn bộ bảng trong phạm vi đã chọn':'Trích dòng ưu tiên theo câu hỏi; năm không có trong trích đoạn không đồng nghĩa thiếu dữ liệu gốc'};
}
export function makeContext(q:string,sources:Source[],catalog:Metadata[],scope:string,verified?:Answer):Context[]{
 const out:Context[]=[];
 const years=requestedYears(q),covered=[...new Set(sources.flatMap(s=>s.kind==='table'?tableContext(q,s).availableYears:[]))];
 if(factualRequest(q)&&!methodRequest(q)&&!verified)out.push({id:'coverage-warning',label:'Kiểm tra phạm vi dữ liệu',text:JSON.stringify({kind:'coverage-warning',requestedYears:years,tableYears:covered,missingYears:years.filter(y=>!covered.includes(y)),verifiedCalculation:false,note:'Chưa có phép tính xác nhận đúng chỉ tiêu/phạm vi. Không suy ra giá trị thực từ danh mục hoặc câu trả lời cũ. Năm ngoài phạm vi bảng không có nghĩa là toàn bộ kho dữ liệu không có năm đó.'})});
 if(verified?.researchProfile){const p=verified.researchProfile;out.push({id:'verified-research-profile',label:'CT5K: đối chiếu chỉ tiêu và phép tính theo năm',text:JSON.stringify({columns:p.columns,rows:p.rows,sources:p.sources.map(s=>({id:s.id,title:s.title,publisher:s.publisher})),missing:p.missing,limits:verified.limits})})}
 if(verified?.evidence.length&&!verified.researchProfile)out.push({id:'verified-calculation',label:'Phép tính CT5K: '+verified.title,href:verified.source.href,text:JSON.stringify({text:verified.text,evidence:verified.evidence.slice(0,30).map(e=>({label:e.label,value:e.value,reference:e.citation.reference})),unit:(sources.find(s=>s.id===verified.datasetId&&s.kind==='table') as TableSource|undefined)?.metadata?.unit,limits:verified.limits})});
 if(verified?.seriesProfile)out.push({id:'verified-annual-profile',label:'CT5K: chuỗi năm, YoY, CAGR và biến động',href:verified.source.href,text:JSON.stringify(verified.seriesProfile)});
 if(verified?.alignment)out.push({id:'verified-m1-spi-alignment',label:'CT5K: đối chiếu M1–SPI cùng kỳ',text:JSON.stringify(verified.alignment)});
 if(verified?.sectorProfile)out.push({id:'verified-sector-profile',label:'CT5K: chuỗi ngành, CAGR, YoY, độ lệch chuẩn mẫu',href:verified.source.href,text:JSON.stringify(verified.sectorProfile)});
 for(const s of sources.slice(0,12)){
 const href=s.kind==='document'&&s.href?s.href:s.id==='ct5k-spi'?'/evaluation/spi':s.id==='ct5k-esg'?'/evaluation/esg':s.kind==='table'&&s.metadata?'/datasets/'+encodeURIComponent(s.metadata.id):undefined;
 const data=s.kind==='document'?{kind:'document',title:s.title,publisher:s.publisher,coverage:'trích đoạn giới hạn',passages:[...s.passages].sort((a,b)=>rank(q,b.text)-rank(q,a.text)).slice(0,s.id==='ct5k-spi'?8:5)}:tableContext(q,s);
 out.push({id:s.id,label:s.title,href,text:JSON.stringify(data).length<=15000?JSON.stringify(data):JSON.stringify({kind:data.kind,title:s.title,publisher:s.publisher,coverage:'Nguồn dài vượt giới hạn gửi; cần thu hẹp câu hỏi.'})});
 }
 if(scope!=='selected'){for(const m of [...catalog].sort((a,b)=>rank(q,b.title+' '+b.description)-rank(q,a.title+' '+a.description)).slice(0,25))if(!out.some(c=>c.id===m.id))out.push({id:m.id,label:m.title,href:'/datasets/'+encodeURIComponent(m.id),text:JSON.stringify({kind:'catalog-metadata-only',title:m.title,description:m.description,years:m.years,indicators:m.indicators,source:m.source}).slice(0,800)});out.push({id:'m3-catalog',label:'Danh mục mô hình M3',href:'/evaluation',text:'SPI là mô hình tiềm năng ngành của CT5K, không phải chỉ số sản xuất công nghiệp. 18 ngành cấp 1, 2018–2024; ESG Vinamilk 2024. Đây chỉ là danh mục, chọn nguồn M3 để đọc điểm.'})}
 if(scope==='both')out.push({id:'outside-suggestions',label:'Nguồn ngoài đề xuất, chưa truy xuất',text:'Có thể đề xuất Cơ quan Thống kê quốc gia, Bộ Công Thương, World Bank và nguồn phù hợp. Không có tra cứu web trực tiếp.'});
 let bytes=0;return out.filter(x=>{const n=new TextEncoder().encode(JSON.stringify(x)).length;if(bytes+n>30000)return false;bytes+=n;return true});
}
export async function requestAI(intent:Intent,question:string,context:Context[],allowed:string[],history='',draft='',mode:ProcessingMode='auto'):Promise<ResponseAI>{
 const res=await fetch('/api/m4',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(47000),body:JSON.stringify({intent,mode,question,context:context.map(({id,text})=>({id,text})),allowed,consent:true,history:history.slice(-4500),draft:draft.slice(0,8000)})});
 const data=await res.json();if(!res.ok||!data.artifact)throw Error(data.error||'Dịch vụ AI chưa phản hồi.');return data as ResponseAI;
}
