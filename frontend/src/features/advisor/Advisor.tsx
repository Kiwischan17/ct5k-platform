import ImportWizard from '../../shared/components/ImportWizard';
import {lazy,memo,Suspense,useEffect,useRef,useState,type ChangeEvent,type FormEvent} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {Glyph} from '../../shared/components/ui';
import {fmt} from '../analytics/engine';
import {provider,period,readSelection,type Metadata} from '../datasets/dataSource';
import {analyze,type Answer} from './analyze';
import {sectorAnalysis} from './sectorAnalysis';
import RichText from './RichText';
import {annualAnswer,alignSPI,evidenceGuard} from './verifiedResponse';
import VerifiedResult from './VerifiedResult';
import {discover,discoveryScore,requestedYears,methodRequest} from './discovery';
import {systemSource,uploadedSource,frameSource,type Source} from './sources';
import {makeContext,requestAI,serialize,type AIProvider,type Artifact,type Context,type ResponseAI} from './copilot';
import spi from '../evaluation/spi-research-2024.json';
import esg from '../evaluation/esg-vnm-2024.json';
import './advisor.css';
const AdvisorChart=lazy(()=>import('./AdvisorChart'));
type Product={id:string;kind:'advisor'|'report';artifact:Artifact;context:Context[];verified?:Answer;provider:string;model:string;question:string};
type Turn={id:string;question:string;artifact?:Artifact;verified?:Answer;context:Context[];provider?:string;model?:string};
const models:Source[]=[{id:'ct5k-spi',kind:'document',title:'Tiềm năng ngành (SPI, 2018-2024)',publisher:'CT5K Research',passages:spi.sectors.map(s=>({location:'Ngành '+s.sector_id+' (2024)',text:JSON.stringify({...s,note:spi.metadata.note,scope:'18 ngành cấp 1, dự báo 2025 hồi cứu'})}))},{id:'ct5k-esg',kind:'document',title:'ESG của Vinamilk (2024)',publisher:'CT5K Research',passages:[{location:'Tổng hợp ESG',text:JSON.stringify({company:esg.company,year:esg.year,score:esg.score,rawScore:esg.rawScore,rawMax:esg.rawMax,pillars:esg.pillars,factors:esg.factors})}]}];
function EvidenceList({answer}: {answer: Answer}) {
  if (!answer.evidence.length) return null;
  const excerpts = answer.evidence.some(item => typeof item.value === 'string');
  if (excerpts) return <div className="m4-quotes">{answer.evidence.map((item, index) =>
    <blockquote key={index}>
      <p>{String(item.value)}</p>
      <cite>{item.citation.title}: {item.citation.reference}</cite>
    </blockquote>)}</div>;

  return <div className="m4-table" tabIndex={0} aria-label="Bảng số liệu và nguồn">
    <table>
      <thead><tr><th scope="col">Kỳ / chỉ tiêu</th><th scope="col">Giá trị</th><th scope="col">Đối chiếu</th></tr></thead>
      <tbody>{answer.evidence.map((item, index) =>
        <tr key={index}>
          <th scope="row">{item.label}</th>
          <td>{fmt(item.value)}</td>
          <td>{item.citation.href
            ? <Link to={item.citation.href} aria-label={`Mở ${item.citation.title}, ${item.citation.reference}`}>{item.citation.reference}</Link>
            : item.citation.reference}</td>
        </tr>)}</tbody>
    </table>
  </div>;
}

function SourcePreview({source}: {source: Source}) {
  return <details className="m4-preview">
    <summary>Xem trước nguồn</summary>
    {source.kind === 'table' ? <>
      <div className="m4-table" tabIndex={0} aria-label="Bảng xem trước"><table>
        <thead><tr>{source.fields.slice(0, 4).map(field => <th key={field.key} scope="col">{field.label}</th>)}</tr></thead>
        <tbody>{source.rows.slice(0, 5).map((row, index) => <tr key={index}>{source.fields.slice(0, 4).map(field =>
          <td key={field.key}>{fmt(row[field.key])}</td>)}</tr>)}</tbody>
      </table></div>
      {source.metadata?.sourceUrl &&
        <a className="m4-link" href={source.metadata.sourceUrl} target="_blank" rel="noreferrer">Nguồn công bố PX-Web</a>}
    </> : <blockquote><p>{source.passages[0]?.text}</p><cite>{source.passages[0]?.location}</cite></blockquote>}
  </details>;
}



function Body({a,context}:{a:Artifact;context:Context[]}){return <><div className="m4-sections">{a.sections.map((s,i)=><section key={i}><h3>{s.title}</h3><RichText text={s.body}/></section>)}</div>{a.gaps.length>0&&<div className="m4-block"><h3>Dữ liệu cần bổ sung</h3><ul>{a.gaps.map((x,i)=><li key={i}>{x}</li>)}</ul></div>}{a.next.length>0&&<div className="m4-block"><h3>Hành động tiếp theo</h3><ul>{a.next.map((x,i)=><li key={i}>{x}</li>)}</ul></div>}<div className="m4-block m4-refs"><h3>Nguồn AI viện dẫn</h3>{context.filter(c=>a.sources.includes(c.id)).map(c=><div key={c.id}>{c.href?<Link to={c.href}>{c.label}</Link>:c.label}</div>)}{!a.sources.length&&<p className="m4-muted">Không có nguồn được trích dẫn.</p>}</div></>}
function Verified({a,chart=true}:{a:Answer;chart?:boolean}){if(a.seriesProfile||a.sectorProfile||a.alignment)return <VerifiedResult answer={a} chart={chart}/>;return <div className="m4-block"><h3>Số liệu đối chiếu</h3><p>{a.text}</p><EvidenceList answer={a}/>{chart&&a.chart&&<Suspense fallback={<p>Đang tải biểu đồ…</p>}><AdvisorChart answer={a}/></Suspense>}{a.limits.map(x=><p key={x} className="m4-muted">{x}</p>)}</div>}
const MemoBody=memo(Body),MemoVerified=memo(Verified),MemoSourcePreview=memo(SourcePreview);
async function exportDoc(p:Product){const {Document,Packer,Paragraph,HeadingLevel,Table,TableRow,TableCell,WidthType}=await import('docx');const para=(s:string)=>new Paragraph(s);const row=(x:string[])=>new TableRow({children:x.map(v=>new TableCell({children:[para(v)]}))});const ev=p.verified?.evidence??[];const doc=new Document({styles:{default:{document:{run:{font:'Times New Roman',size:26}}}},sections:[{children:[new Paragraph({text:p.artifact.title,heading:HeadingLevel.TITLE}),para('Bản thảo AI của CT5K cần kiểm chứng'),...p.artifact.sections.flatMap(s=>[new Paragraph({text:s.title,heading:HeadingLevel.HEADING_1}),...s.body.split('\n').map(para)]),new Paragraph({text:'Dữ liệu cần bổ sung',heading:HeadingLevel.HEADING_1}),...p.artifact.gaps.map(para),new Paragraph({text:'Hành động tiếp theo',heading:HeadingLevel.HEADING_1}),...p.artifact.next.map(para),...(ev.length?[para(p.verified!.text),new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[row(['Chỉ tiêu','Giá trị','Nguồn']),...ev.map(e=>row([e.label,fmt(e.value),e.citation.title+': '+(e.citation.reference??'')]))]})]:[]),new Paragraph({text:'Nguồn được viện dẫn',heading:HeadingLevel.HEADING_1}),...p.context.filter(c=>p.artifact.sources.includes(c.id)).map(c=>para(c.label)),para('Mô hình: '+p.model)]}]});const url=URL.createObjectURL(await Packer.toBlob(doc));const a=document.createElement('a');a.href=url;a.download='CT5K-'+p.kind+'.docx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export default function Advisor(){
 const [params]=useSearchParams(),route=params.toString(),dataset=params.get('dataset');
 const [catalog,setCatalog]=useState<Metadata[]>([]),[sources,setSources]=useState<Source[]>([]),[selected,setSelected]=useState<string[]>([]),[choice,setChoice]=useState(''),[loading,setLoading]=useState(false),[sourceError,setSourceError]=useState('');
 const [providers,setProviders]=useState<AIProvider[]>([]),[allowed,setAllowed]=useState<string[]>([]),[aiEnabled,setAIEnabled]=useState(true),[providerStatus,setProviderStatus]=useState<'loading'|'ready'|'unavailable'>('loading'),[usage,setUsage]=useState(0);
 const [panel,setPanel]=useState<'sources'|'chat'|'studio'>('chat'),[question,setQuestion]=useState(''),[turns,setTurns]=useState<Turn[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [dialog,setDialog]=useState<'advisor'|'report'|null>(null),[goal,setGoal]=useState(''),[scope,setScope]=useState('both'),[audience,setAudience]=useState(''),[years,setYears]=useState(''),[requirements,setRequirements]=useState('');
 const [products,setProducts]=useState<Product[]>([]),[opened,setOpened]=useState(''),[editing,setEditing]=useState(false),[refine,setRefine]=useState('');
 const [importFile,setImportFile]=useState<File|null>(null);
 const thread=useRef<HTMLDivElement>(null),composerInput=useRef<HTMLTextAreaElement>(null),followLatest=useRef(true);const active=sources.filter(s=>selected.includes(s.id)),product=products.find(p=>p.id===opened),ready=aiEnabled&&allowed.length>0&&providers.length>0;
 useEffect(()=>{let alive=true;provider.list().then(async list=>{if(!alive)return;setCatalog(list);setChoice(list[0]?.id??'');const m=list.find(x=>x.id===dataset);if(m){const keys=m.columns.filter(c=>c.filter??['dimension','time'].includes(c.role)).map(c=>c.key);const s=await systemSource(m,readSelection(new URLSearchParams(route),'d.',keys));if(alive){setSources(old=>[...old.filter(x=>x.id!==s.id),s]);setSelected(old=>[...new Set([...old,s.id])])}}}).catch(()=>setSourceError('Không đọc được danh mục.'));return()=>{alive=false}},[dataset,route]);
 useEffect(()=>{let alive=true;fetch('/api/m4').then(r=>{if(!r.ok)throw Error('AI unavailable');return r.json()}).then(r=>{if(!alive)return;const list:AIProvider[]=Array.isArray(r.providers)?r.providers:[];setProviders(list);setAllowed(list.map(p=>p.id));setProviderStatus(list.length?'ready':'unavailable')}).catch(()=>{if(alive)setProviderStatus('unavailable')});return()=>{alive=false}},[]);
 useEffect(()=>{const el=composerInput.current;if(el){el.style.height='auto';el.style.height=Math.min(el.scrollHeight,160)+'px'}},[question,panel]);
 useEffect(()=>{const el=thread.current;if(!el||!followLatest.current)return;const frame=requestAnimationFrame(()=>{if(followLatest.current&&el.isConnected)el.scrollTop=el.scrollHeight});return()=>cancelAnimationFrame(frame)},[turns.length,busy,panel]);
 function focusComposer(){composerInput.current?.focus({preventScroll:true})}
 function add(s:Source){setSources(old=>[...old.filter(x=>x.id!==s.id),s]);setSelected(old=>[...new Set([...old,s.id])])}
 async function addSystem(){const m=catalog.find(x=>x.id===choice);if(!m||loading)return;setLoading(true);setSourceError('');try{add(await systemSource(m))}catch(e){setSourceError(e instanceof Error?e.message:'Không đọc được nguồn.')}finally{setLoading(false)}}
 async function addFile(e:ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];e.target.value='';if(!file||loading)return;setSourceError('');if(/\.(csv|xlsx)$/i.test(file.name)){setImportFile(file);return}setLoading(true);try{add(await uploadedSource(file))}catch(e){setSourceError(e instanceof Error?e.message:'Không đọc được tệp.')}finally{setLoading(false)}}
 async function resolveSources(q:string,allowCatalog:boolean){
  const query=q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
  if(!allowCatalog)return active;
  const inputs=[...active];
  if(!methodRequest(q)){
   for(const m of discover(q,catalog))if(!inputs.some(s=>s.id===m.id)){const s=await systemSource(m);inputs.push(s);add(s)}
  }
  for(const model of models)if((model.id==='ct5k-spi'?/\bspi\b|chi so tiem nang nganh/:/\besg\b/).test(query)&&!inputs.some(s=>s.id===model.id)){inputs.push(model);add(model)}
  return inputs;
 }
 function calc(q:string,inputs:Source[]){
  if(methodRequest(q))return undefined;
  const tables=inputs.filter(s=>s.kind==='table');
  const query=q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
  const candidates=tables.map(s=>({s,score:s.metadata?discoveryScore(q,s.metadata):query.includes(s.title.toLowerCase())?90:0})).sort((a,b)=>b.score-a.score);
  const chosen=candidates[0];
  if(!chosen||candidates.length>1&&(chosen.score===0||chosen.score===candidates[1].score))return undefined;
  const s=chosen.s;
  if(s.metadata?.id==='nso-v05-01'&&/(doanh thu|loi nhuan|rut lui|giai the)/.test(query))return undefined;
  const ys=requestedYears(q);
  if(s.metadata&&ys.some(y=>!s.metadata!.years.includes(y)))return undefined;
  try{
   const aligned=alignSPI(s,inputs.find(x=>x.id==='ct5k-spi'),q);
   if(aligned){const source={id:s.id,title:s.title,publisher:s.publisher,href:'/datasets/'+s.id};return {datasetId:s.id,source,title:'Đối chiếu M1 và SPI',text:aligned.note,evidence:[{label:'Doanh nghiệp mới 2024',value:aligned.registrations,citation:{...source,reference:aligned.ref}}],limits:[aligned.note],next:[],alignment:aligned}}
   const profile=sectorAnalysis(s,q);if(profile)return profile;
   const annual=annualAnswer(s,q);if(annual)return annual;
   const operation=/(bieu do|truc quan|xu huong|dien bien)/.test(query)&&ys.length>=2?'trend':undefined;
   const a=analyze(inputs,s.id,q,{operation});return a.evidence.length?a:undefined;
  }catch{return undefined}
 }
 const hist=()=>{const recent=turns.slice(-4);return recent.map(t=>{const q=t.question.slice(0,400),answer=t.artifact?serialize(t.artifact):t.verified?.text??'';return 'Câu hỏi: '+q+'\nTrả lời: '+answer.slice(0,650)}).join('\n\n')};
 const count=(r:ResponseAI)=>setUsage(v=>v+r.usage.input+r.usage.output);
 async function ask(e:FormEvent){e.preventDefault();const q=question.trim();if(!q||busy)return;followLatest.current=true;setBusy(true);setError('');setQuestion('');try{const inputs=await resolveSources(q,true),verified=calc(q,inputs),context=makeContext(q,inputs,catalog,'selected',verified);const guard=evidenceGuard(q,inputs,verified);if(guard){setTurns(old=>[...old,{id:crypto.randomUUID(),question:q,artifact:guard,context}]);return}if(ready){const id=crypto.randomUUID();if(verified)setTurns(old=>[...old,{id,question:q,verified,context}]);try{const r=await requestAI('chat',q,context,allowed,hist());count(r);setTurns(old=>verified?old.map(t=>t.id===id?{...t,artifact:r.artifact,provider:r.provider,model:r.model}:t):[...old,{id,question:q,artifact:r.artifact,verified,context,provider:r.provider,model:r.model}])}catch(e){if(!verified)throw e;setError('AI chưa phản hồi; kết quả tính toán vẫn có sẵn.')}}else if(verified)setTurns(old=>[...old,{id:crypto.randomUUID(),question:q,verified,context}]);else{setError(providerStatus==='loading'?'Đang kết nối dịch vụ AI. Vui lòng thử lại.':!aiEnabled||!allowed.length&&providers.length?'AI đang tạm dừng. Chọn chế độ AI tự động hoặc nguồn dữ liệu để tính toán.':'AI chưa khả dụng. Kiểm tra cấu hình dịch vụ AI hoặc chọn bảng dữ liệu để tính toán.');setQuestion(q)}}catch(e){setError(e instanceof Error?e.message:'Không xử lý được.');setQuestion(q)}finally{setBusy(false)}}
 function launch(kind:'advisor'|'report',seed=''){setGoal(seed);setAudience('');setYears('');setRequirements('');setDialog(kind);setError('')}
 async function generate(e:FormEvent){e.preventDefault();if(!dialog||!goal.trim()||busy||!ready)return;const kind=dialog,q=[goal,years&&'Thời kỳ: '+years,audience&&'Đối tượng đọc: '+audience,requirements&&'Yêu cầu: '+requirements].filter(Boolean).join('\n');setBusy(true);setError('');try{const inputs=await resolveSources(q,scope!=='selected'),verified=calc(q,inputs),context=makeContext(q,inputs,catalog,scope,verified);const guard=evidenceGuard(q,inputs,verified);const r=guard?{artifact:guard,provider:'CT5K',model:'evidence-guard',usage:{input:0,output:0}}:await requestAI(kind,q,context,allowed,hist(),kind==='report'&&product?.kind==='advisor'?serialize(product.artifact):'');count(r);const p:Product={id:crypto.randomUUID(),kind,artifact:r.artifact,context,verified,provider:r.provider,model:r.model,question:q};setProducts(old=>[...old,p]);setOpened(p.id);setDialog(null);setEditing(false);setPanel('studio')}catch(e){setError(e instanceof Error?e.message:'Không tạo được sản phẩm.')}finally{setBusy(false)}}
 function edit(a:Artifact){setProducts(old=>old.map(p=>p.id===opened?{...p,artifact:a}:p))}
 async function revise(){if(!product||!refine.trim()||busy||!ready)return;setBusy(true);setError('');try{const r=await requestAI('refine',refine,product.context,allowed,hist(),serialize(product.artifact));count(r);setProducts(old=>old.map(p=>p.id===opened?{...p,artifact:r.artifact,provider:r.provider,model:r.model}:p));setRefine('')}catch(e){setError(e instanceof Error?e.message:'Không chỉnh được.')}finally{setBusy(false)}}
 return <div className="m4-page m4-final"><header className="m4-heading"><div><h1>Trợ lý dữ liệu AI</h1><p>Khám phá nguồn, tư vấn phân tích và viết báo cáo.</p></div></header>
 <nav className="m4-mobile-nav">{(['sources','chat','studio'] as const).map((id,i)=><button key={id} aria-pressed={panel===id} onClick={()=>setPanel(id)}>{['Nguồn','Hội thoại','Studio'][i]}</button>)}</nav>
 <div className="m4-layout" data-panel={panel}><section className="m4-pane m4-sources"><div className="m4-pane-title"><Glyph name="folder_open"/><h2>Nguồn</h2><span>{active.length}</span></div><div className="m4-pane-body"><label className="m4-field">Kho dữ liệu CT5K<select value={choice} onChange={e=>setChoice(e.target.value)}>{catalog.map(m=><option key={m.id} value={m.id}>{m.title}</option>)}</select></label><button className="m4-button" onClick={()=>void addSystem()} disabled={!choice||loading}><Glyph name="add"/> Thêm từ M1</button><label className="m4-button m4-upload"><Glyph name="upload_file"/> Thêm tệp<input type="file" accept=".csv,.xlsx,.pdf,.docx,.txt,.md" onChange={addFile} disabled={loading}/></label><small className="m4-muted">CSV, XLSX, PDF, DOCX, TXT, MD</small><details className="m4-preview"><summary>Kết quả nghiên cứu M3</summary>{models.map(s=><button className="m4-button m4-wide" key={s.id} onClick={()=>add(s)}>{s.title}</button>)}</details>{loading&&<p>Đang đọc nguồn…</p>}{sourceError&&<p className="m4-error">{sourceError}</p>}{sources.map(s=><article className="m4-source" key={s.id}><label className="m4-source-check"><input type="checkbox" checked={selected.includes(s.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,s.id]:old.filter(id=>id!==s.id))}/><strong>{s.title}</strong></label><MemoSourcePreview source={s}/><button className="m4-inline" onClick={()=>{setSources(old=>old.filter(x=>x.id!==s.id));setSelected(old=>old.filter(x=>x!==s.id))}}>Bỏ nguồn</button></article>)}</div></section>
 <section className="m4-pane m4-chat"><div className="m4-pane-title"><Glyph name="chat_bubble_outline"/><h2>Hội thoại</h2></div><div className="m4-conversation" ref={thread} tabIndex={0} aria-label="Nội dung hội thoại" onScroll={e=>{const el=e.currentTarget;followLatest.current=el.scrollHeight-el.clientHeight-el.scrollTop<80}} aria-live="polite">{!turns.length&&<div className="m4-welcome"><span className="m4-welcome-icon"><Glyph name="auto_awesome"/></span><h3>Bạn đang nghiên cứu vấn đề gì?</h3><p>Khám phá dữ liệu cùng CT5K AI.</p><div className="m4-prompts">{['Nên dùng dữ liệu gì để đánh giá tiềm năng ngành bán lẻ?','Tóm tắt các nguồn đang chọn.','Số doanh nghiệp thành lập mới năm 2025 tăng bao nhiêu so với 2024?'].map(q=><button key={q} onClick={()=>{setQuestion(q);focusComposer()}}>{q}</button>)}</div></div>}{turns.map(t=><article key={t.id} className="m4-exchange"><p className="m4-question">{t.question}</p><div className="m4-answer">{t.artifact?<><h3>{t.artifact.title}</h3><MemoBody a={t.artifact} context={t.context}/><p className="m4-muted">Nội dung AI cần kiểm chứng</p></>:<p className="m4-muted">Kết quả tính toán CT5K.</p>}{t.verified&&<MemoVerified a={t.verified}/>}<div className="m4-reply-actions"><button className="m4-inline" onClick={()=>launch('advisor',t.question)}>Tư vấn phân tích</button><button className="m4-inline" onClick={()=>launch('report',t.question)}>Tạo báo cáo</button></div></div></article>)}{busy&&<p role="status">Đang xử lý…</p>}{error&&!dialog&&!product&&<p className="m4-error">{error}</p>}</div><form className="m4-composer m4-chat-composer" onSubmit={ask}>
 <div className="m4-composer-box">
 <textarea ref={composerInput} rows={1} aria-label="Hỏi CT5K AI" value={question} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.nativeEvent.keyCode!==229){e.preventDefault();if(!busy&&question.trim()&&providerStatus!=='loading')e.currentTarget.form?.requestSubmit()}}} maxLength={1500} placeholder="Hỏi CT5K AI bất cứ điều gì…"/>
 <div className="m4-composer-toolbar">
 <div className="m4-composer-tools">
 <button className="m4-composer-icon" type="button" title="Thêm nguồn dữ liệu" aria-label="Thêm nguồn dữ liệu" onClick={()=>{setPanel('sources');document.querySelector<HTMLElement>('.m4-sources')?.scrollIntoView({block:'nearest',behavior:'auto'});document.querySelector<HTMLElement>('.m4-sources select')?.focus({preventScroll:true})}}><Glyph name="add"/></button>
 <details className="m4-composer-settings"><summary title="Cài đặt AI" aria-label="Cài đặt AI"><Glyph name="auto_awesome"/><span>{ready?'AI tự động':providerStatus==='loading'?'Đang kết nối':!aiEnabled?'AI tạm dừng':'AI chưa sẵn sàng'}</span><Glyph name="expand_more"/></summary>
 <div className="m4-composer-menu"><strong>Chế độ trợ lý</strong><button type="button" aria-pressed={aiEnabled} onClick={()=>{setAIEnabled(true);if(!allowed.length)setAllowed(providers.map(p=>p.id))}}>AI tự động {aiEnabled?'✓':''}</button><button type="button" aria-pressed={!aiEnabled} onClick={()=>setAIEnabled(false)}>Chỉ tính toán trên CT5K {!aiEnabled?'✓':''}</button><small>{providers.length?'Dịch vụ AI khả dụng':'Chưa cấu hình dịch vụ AI.'}</small>{providers.map(p=><label key={p.id}><input type="checkbox" checked={allowed.includes(p.id)} onChange={e=>setAllowed(old=>e.target.checked?[...new Set([...old,p.id])]:old.filter(x=>x!==p.id))}/>{p.name}</label>)}<small>{usage.toLocaleString('vi-VN')} token đã sử dụng</small></div></details>
 </div>
 <button type="submit" className="m4-composer-send" aria-label="Gửi câu hỏi" title="Gửi câu hỏi (Enter)" disabled={busy||!question.trim()||providerStatus==='loading'}><Glyph name={busy?'hourglass_top':'arrow_upward'}/></button>
 </div></div>
 <p className="m4-composer-meta"><span>{active.length?'Đang dùng '+active.length+' nguồn dữ liệu':'Chưa chọn nguồn dữ liệu'}</span><span>{ready?'AI có thể mắc sai sót.':'Chế độ tính toán nội bộ khi có dữ liệu.'}</span></p>
 {ready&&<p className="m4-composer-privacy">Khi gửi, câu hỏi, lịch sử gần đây và trích đoạn nguồn đã chọn được gửi tới dịch vụ AI khả dụng. Không gửi dữ liệu nhạy cảm.</p>}
 </form></section>
 <section className="m4-pane m4-studio"><div className="m4-pane-title"><Glyph name="auto_awesome_motion"/><h2>Studio</h2></div><div className="m4-pane-body"><button className="m4-studio-card" onClick={()=>launch('advisor')}><Glyph name="lightbulb"/><strong>Data Advisor</strong><span>Từ vấn đề đến kế hoạch khai thác dữ liệu</span><Glyph name="arrow_forward"/></button><button className="m4-studio-card report" onClick={()=>launch('report')}><Glyph name="description"/><strong>AI Report</strong><span>Tạo báo cáo theo mục tiêu và nguồn</span><Glyph name="arrow_forward"/></button><h3 className="m4-product-heading">Sản phẩm đã tạo</h3>{products.length?products.map(p=><button className="m4-product" key={p.id} onClick={()=>{setOpened(p.id);setEditing(false);setError('')}}><Glyph name={p.kind==='advisor'?'lightbulb':'description'}/><span>{p.artifact.title}<small>{p.kind==='advisor'?'Data Advisor':'AI Report'}</small></span><Glyph name="chevron_right"/></button>):<p className="m4-muted">Chưa có sản phẩm.</p>}</div></section></div>
 {importFile&&<ImportWizard file={importFile} onCancel={()=>setImportFile(null)} onImport={f=>{add(frameSource(f));setImportFile(null)}}/>}
 {dialog&&<div className="m4-overlay"><section role="dialog" aria-modal="true" className="m4-modal"><header><div><h2>{dialog==='advisor'?'Data Advisor':'AI Report'}</h2><p>{dialog==='advisor'?'Biến vấn đề thành hướng phân tích.':'Tạo bản thảo báo cáo theo yêu cầu.'}</p></div><button className="m4-button" disabled={busy} onClick={()=>{setDialog(null);setError('')}}>Đóng</button></header><form onSubmit={generate}><label className="m4-field">Mục tiêu hoặc vấn đề<textarea required rows={4} maxLength={2000} value={goal} onChange={e=>setGoal(e.target.value)} placeholder="Đánh giá tiềm năng ngành bán lẻ Việt Nam"/></label><label className="m4-field">Phạm vi khai thác<select value={scope} onChange={e=>setScope(e.target.value)}><option value="selected">Nguồn đang chọn</option><option value="catalog">Nguồn đang chọn và danh mục CT5K</option><option value="both">CT5K và đề xuất nguồn bổ sung</option></select></label><label className="m4-field">Thời kỳ (tùy chọn)<input value={years} onChange={e=>setYears(e.target.value)} placeholder="2018-2024"/></label>{dialog==='report'&&<label className="m4-field">Đối tượng đọc<input value={audience} onChange={e=>setAudience(e.target.value)} placeholder="Nhà quản trị, nhóm nghiên cứu"/></label>}<label className="m4-field">Yêu cầu bổ sung<textarea rows={2} value={requirements} onChange={e=>setRequirements(e.target.value)}/></label><p className="m4-muted">{active.length} nguồn đã chọn. Nguồn ngoài chỉ là đề xuất. Khi tạo, câu hỏi, ngữ cảnh và lịch sử gần đây sẽ được gửi tới dịch vụ AI đã chọn. Không gửi dữ liệu nhạy cảm.</p>{!ready&&<p className="m4-error">AI chưa sẵn sàng. Kiểm tra cài đặt ở thanh hội thoại.</p>}{error&&<p className="m4-error">{error}</p>}<button className="m4-button m4-primary m4-wide" disabled={busy||!ready||!goal.trim()}><Glyph name="auto_awesome"/> {busy?'Đang tạo…':dialog==='advisor'?'Tạo đề xuất phân tích':'Tạo báo cáo'}</button></form></section></div>}
 {product&&!dialog&&<div className="m4-overlay"><article className="m4-artifact" role="dialog" aria-modal="true" aria-label="Sản phẩm Studio"><header className="m4-artifact-header"><div><p className="m4-muted">{product.kind==='advisor'?'Tư vấn phân tích':'Báo cáo AI'}</p><p className="m4-muted">{product.provider}</p></div><div className="m4-reply-actions"><button className="m4-button" onClick={()=>setEditing(!editing)}>{editing?'Hoàn tất':'Chỉnh sửa'}</button><button className="m4-button" onClick={()=>void exportDoc(product).catch(()=>setError('Không xuất được Word.'))}>Word</button><button className="m4-button" onClick={()=>window.print()}>PDF</button><button className="m4-button" onClick={()=>{setOpened('');setEditing(false);setError('')}}>Đóng</button></div></header><div className="m4-document">{editing?<input className="m4-title-input" value={product.artifact.title} onChange={e=>edit({...product.artifact,title:e.target.value})}/>:<h1>{product.artifact.title}</h1>}<p className="m4-muted">Bản thảo nghiên cứu cần kiểm chứng trước khi công bố</p>{editing?<div className="m4-edit-sections">{product.artifact.sections.map((s,i)=><section key={i}><label className="m4-field">Tiêu đề mục<input value={s.title} onChange={e=>edit({...product.artifact,sections:product.artifact.sections.map((x,j)=>i===j?{...x,title:e.target.value}:x)})}/></label><label className="m4-field">Nội dung<textarea rows={6} value={s.body} onChange={e=>edit({...product.artifact,sections:product.artifact.sections.map((x,j)=>i===j?{...x,body:e.target.value}:x)})}/></label></section>)}</div>:<MemoBody a={product.artifact} context={product.context}/>}
 {product.verified&&<MemoVerified a={product.verified}/>}<div className="m4-artifact-actions"><Link className="m4-button" to="/datasets">Khám phá M1</Link><Link className="m4-button" to="/analytics/workspace">Mở M2</Link><Link className="m4-button" to="/evaluation">Khai thác M3</Link>{product.kind==='advisor'&&<button className="m4-button m4-primary" onClick={()=>launch('report',product.question)}>Tạo AI Report từ kế hoạch</button>}</div><label className="m4-field">Yêu cầu AI chỉnh sửa<textarea rows={2} value={refine} onChange={e=>setRefine(e.target.value)} placeholder="Làm rõ giới hạn dữ liệu…"/></label><p className="m4-muted">Khi cập nhật bằng AI, bản thảo, yêu cầu và ngữ cảnh liên quan được gửi tới dịch vụ AI đã chọn.</p><button className="m4-button m4-wide" onClick={()=>void revise()} disabled={!ready||busy||!refine.trim()}>{busy?'Đang chỉnh…':'Cập nhật nội dung bằng AI'}</button>{error&&<p className="m4-error">{error}</p>}</div></article></div>}
 {product&&!dialog&&<article className="m4-print"><h1>{product.artifact.title}</h1><MemoBody a={product.artifact} context={product.context}/>{product.verified&&<MemoVerified a={product.verified} chart={false}/>}<p>Bản thảo AI của CT5K cần kiểm chứng</p></article>}</div>
}
