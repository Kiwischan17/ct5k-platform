import {normalize,type Metadata} from '../datasets/dataSource';
import {type Source} from './sources';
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
export function makeContext(q:string,sources:Source[],catalog:Metadata[],scope:string,verified?:Answer):Context[]{
 const out:Context[]=[];
 const years=requestedYears(q),covered=[...new Set(sources.flatMap(s=>s.kind==='table'?(s.metadata?.years??[]):[]))];
 if(factualRequest(q)&&!methodRequest(q)&&!verified)out.push({id:'coverage-warning',label:'Kiểm tra phạm vi dữ liệu',text:JSON.stringify({kind:'coverage-warning',requestedYears:years,tableYears:covered,missingYears:years.filter(y=>!covered.includes(y)),verifiedCalculation:false,note:'Chưa có phép tính xác nhận đúng chỉ tiêu/phạm vi. Không suy ra giá trị thực từ danh mục hoặc câu trả lời cũ. Năm ngoài phạm vi bảng không có nghĩa là toàn bộ kho dữ liệu không có năm đó.'})});
 if(verified?.evidence.length)out.push({id:'verified-calculation',label:'Phép tính CT5K: '+verified.title,href:verified.source.href,text:JSON.stringify({text:verified.text,evidence:verified.evidence.slice(0,30),limits:verified.limits}).slice(0,8000)});
 if(verified?.seriesProfile)out.push({id:'verified-annual-profile',label:'CT5K: chuỗi năm, YoY, CAGR và biến động',href:verified.source.href,text:JSON.stringify(verified.seriesProfile)});
 if(verified?.alignment)out.push({id:'verified-m1-spi-alignment',label:'CT5K: đối chiếu M1–SPI cùng kỳ',text:JSON.stringify(verified.alignment)});
 if(verified?.sectorProfile)out.push({id:'verified-sector-profile',label:'CT5K: chuỗi ngành, CAGR, YoY, độ lệch chuẩn mẫu',href:verified.source.href,text:JSON.stringify(verified.sectorProfile)});
 for(const s of sources.slice(0,12)){
 const href=s.kind==='document'&&s.href?s.href:s.id==='ct5k-spi'?'/evaluation/spi':s.id==='ct5k-esg'?'/evaluation/esg':s.kind==='table'&&s.metadata?'/datasets/'+encodeURIComponent(s.metadata.id):undefined;
 const data=s.kind==='document'?{kind:'document',title:s.title,publisher:s.publisher,coverage:'trích đoạn giới hạn',passages:[...s.passages].sort((a,b)=>rank(q,b.text)-rank(q,a.text)).slice(0,s.id==='ct5k-spi'?8:5)}:{kind:'table',title:s.title,publisher:s.publisher,metadata:s.metadata,columns:s.fields.map(f=>({key:f.key,label:f.label,kind:f.kind})),rowCount:s.rows.length,sampleRows:s.rows.map((r,i)=>({r,i,score:rank(q,Object.values(r).join(' '))})).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,12).map(x=>x.r),coverage:'Mẫu dòng không đại diện toàn bảng'};
 out.push({id:s.id,label:s.title,href,text:JSON.stringify(data).slice(0,s.id==='ct5k-spi'?12000:6500)});
 }
 if(scope!=='selected'){for(const m of [...catalog].sort((a,b)=>rank(q,b.title+' '+b.description)-rank(q,a.title+' '+a.description)).slice(0,25))if(!out.some(c=>c.id===m.id))out.push({id:m.id,label:m.title,href:'/datasets/'+encodeURIComponent(m.id),text:JSON.stringify({kind:'catalog-metadata-only',title:m.title,description:m.description,years:m.years,indicators:m.indicators,source:m.source}).slice(0,800)});out.push({id:'m3-catalog',label:'Danh mục mô hình M3',href:'/evaluation',text:'SPI là mô hình tiềm năng ngành của CT5K, không phải chỉ số sản xuất công nghiệp. 18 ngành cấp 1, 2018–2024; ESG Vinamilk 2024. Đây chỉ là danh mục, chọn nguồn M3 để đọc điểm.'})}
 if(scope==='both')out.push({id:'outside-suggestions',label:'Nguồn ngoài đề xuất, chưa truy xuất',text:'Có thể đề xuất Cơ quan Thống kê quốc gia, Bộ Công Thương, World Bank và nguồn phù hợp. Không có tra cứu web trực tiếp.'});
 let bytes=0;return out.filter(x=>{const n=new TextEncoder().encode(JSON.stringify(x)).length;if(bytes+n>30000)return false;bytes+=n;return true});
}
export async function requestAI(intent:Intent,question:string,context:Context[],allowed:string[],history='',draft='',mode:ProcessingMode='auto'):Promise<ResponseAI>{
 const res=await fetch('/api/m4',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(47000),body:JSON.stringify({intent,mode,question,context:context.map(({id,text})=>({id,text})),allowed,consent:true,history:history.slice(-4500),draft:draft.slice(0,8000)})});
 const data=await res.json();if(!res.ok||!data.artifact)throw Error(data.error||'Dịch vụ AI chưa phản hồi.');return data as ResponseAI;
}
