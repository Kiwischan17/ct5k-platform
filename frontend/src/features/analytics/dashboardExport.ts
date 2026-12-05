import * as echarts from 'echarts';
import {fmt} from './engine';
import {visualTitle,type VisualObject,type VisualResult} from './visuals';
export type DashboardExportFormat='png'|'pdf'|'html';
type Rect={x:number;y:number;w:number;h:number};
type Card={box:Rect;body:Rect;title:string;source:string;kind:string;text:string;metricLabel:string;headers:string[];rows:string[][];visibleRows:string[][];option?:unknown;image?:string;bg:string;color:string;border:string;align:'left'|'center'|'right';fontSize:number;striped:boolean;pageSize:number;titleHeight:number;sourceHeight:number;metricSize:number;metricFont:string;};
type Snapshot={title:string;note:string;width:number;height:number;noteTop:number;bg:string;color:string;muted:string;accent:string;font:string;cards:Card[]};
type Args={sheet:HTMLElement;items:VisualObject[];title:string;note:string;result:(v:VisualObject)=>VisualResult;format:DashboardExportFormat};
const elRect=(el:Element,base:DOMRect,dx=0,dy=0):Rect=>{const r=el.getBoundingClientRect();return {x:r.left-base.left+dx,y:r.top-base.top+dy,w:r.width,h:r.height}};
const plain=(v:unknown,style?:VisualObject['reportStyle'])=>typeof v==='number'&&Number.isFinite(v)?(style?.prefix??'')+(style?.decimals===undefined?fmt(v):v.toLocaleString('vi-VN',{minimumFractionDigits:style.decimals,maximumFractionDigits:style.decimals}))+(style?.suffix??''):String(v??'—');
const safeName=(s:string)=>(s.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').slice(0,100)||'CT5K-Dashboard');
function download(blob:Blob,name:string){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)}
function snapshot({sheet,items,title,note,result}:Args):Snapshot{
 const grid=sheet.querySelector<HTMLElement>('.m2-dashboard-grid');if(!grid)throw Error('Dashboard chưa có nội dung để xuất.');
 const r=grid.getBoundingClientRect(),style=getComputedStyle(sheet),root=getComputedStyle(document.documentElement);
 const width=Math.max(320,Math.ceil(r.width+24)),cards:Card[]=[];const y0=66;
 for(const node of grid.querySelectorAll<HTMLElement>('[data-dashboard-id]')){
  const v=items.find(i=>i.id===node.dataset.dashboardId);if(!v)continue;
  const b=elRect(node,r,12,y0),st=getComputedStyle(node),rs=result(v),vs=v.reportStyle;
  const titleText=vs?.showTitle===false?'':visualTitle(v.frame,v.config);
  const source=vs?.showSource===false?'':(v.reportKind?'':v.frame.source+(v.versionLabel?' ('+v.versionLabel+')':''))+(v.methodNote?' (Phương pháp)':'');
  const bodyEl=node.querySelector<HTMLElement>('.m2-chart,.m2-visual-table,.m2-metric,.m2-report-text,.m2-report-divider,.m2-visual-empty');
  const br=bodyEl?elRect(bodyEl,r,12,y0):{x:b.x+8,y:b.y+36,w:b.w-16,h:Math.max(20,b.h-64)};
  const body={x:br.x,y:br.y,w:Math.max(1,br.w),h:Math.max(1,Math.min(br.h,b.y+b.h-br.y-5))};
  const titleEl=node.querySelector<HTMLElement>('.m2-dashboard-card-head'),foot=node.querySelector<HTMLElement>('.m2-dashboard-card-foot');
  const metric=node.querySelector<HTMLElement>('.m2-metric strong');
  const card:Card={box:b,body,title:titleText,source,kind:v.reportKind??rs.kind,text:v.reportKind==='text'?v.reportText??'':rs.kind==='metric'?plain(rs.value,vs):rs.kind==='error'?rs.message:'',metricLabel:node.querySelector('.m2-metric span')?.textContent??'',headers:rs.kind==='table'?rs.headers:[],rows:rs.kind==='table'?rs.rows.map(row=>row.map(x=>plain(x,vs))):[],visibleRows:Array.from(node.querySelectorAll('.m2-visual-table tbody tr'),row=>Array.from(row.querySelectorAll('td'),td=>td.textContent??'')),bg:st.backgroundColor,color:vs?.color??st.color,border:st.borderColor,align:vs?.align??'left',fontSize:vs?.fontSize??12,striped:vs?.striped!==false,pageSize:vs?.pageSize??15,titleHeight:titleEl?.getBoundingClientRect().height??28,sourceHeight:foot?.getBoundingClientRect().height??22,metricSize:metric?parseFloat(getComputedStyle(metric).fontSize):32,metricFont:metric?getComputedStyle(metric).fontFamily:'Arial,sans-serif'};
  if(rs.kind==='chart'){
   const chartEl=node.querySelector<HTMLElement>('.m2-chart'),instance=chartEl&&echarts.getInstanceByDom(chartEl);
   card.option=instance?.getOption()??rs.option;
   if(instance)try{card.image=instance.getDataURL({type:'png',pixelRatio:2,backgroundColor:'transparent',excludeComponents:['toolbox']})}catch{/* use offscreen rendering below */}
   if(!card.image){const off=document.createElement('div');off.style.cssText='position:fixed;left:-100000px;top:0;width:'+Math.max(1,body.w)+'px;height:'+Math.max(1,body.h)+'px';document.body.append(off);let chart:echarts.ECharts|undefined;try{chart=echarts.init(off);chart.setOption({...rs.option,animation:false,toolbox:{show:false}});card.image=chart.getDataURL({type:'png',pixelRatio:2,backgroundColor:'transparent'})}finally{chart?.dispose();off.remove()}}
  }
  cards.push(card);
 }
 if(!cards.length)throw Error('Dashboard chưa có đối tượng để xuất.');
 const noteTop=Math.ceil(Math.max(y0+r.height,...cards.map(c=>c.box.y+c.box.h))+18);
 return {title:title.trim()||'Dashboard',note,width,height:noteTop+(note.trim()?Math.max(74,Math.ceil(note.length/Math.max(20,(width-48)/7))*20+54):16),noteTop,bg:style.backgroundColor,color:root.getPropertyValue('--ct-text').trim()||'#1b365d',muted:root.getPropertyValue('--ct-muted').trim()||'#546b80',accent:root.getPropertyValue('--ct-accent-solid').trim()||'#005a9c',font:style.fontFamily||'Arial,sans-serif',cards};
}
function wrap(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,width:number,line:number,maxLines:number,align:CanvasTextAlign='left'){
 if(width<=0||maxLines<1)return;ctx.textAlign=align;const lines:string[]=[];for(const paragraph of text.split('\n')){let current='';for(const word of paragraph.split(/\s+/)){const next=current?current+' '+word:word;if(current&&ctx.measureText(next).width>width){lines.push(current);current=word}else current=next}lines.push(current)}
 for(let i=0;i<Math.min(lines.length,maxLines);i++){let value=lines[i];if(i===maxLines-1&&lines.length>maxLines)value+='…';while(ctx.measureText(value).width>width&&value.length>1)value=value.slice(0,-2)+'…';ctx.fillText(value,x,y+i*line,width)}
 ctx.textAlign='left';
}
function loadImage(src:string){return new Promise<HTMLImageElement>((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Không đọc được hình biểu đồ.'));im.src=src})}
async function raster(s:Snapshot):Promise<Blob>{
 const scale=Math.min(3,16384/s.width,16384/s.height,Math.sqrt(60000000/(s.width*s.height)));if(scale<.5)throw Error('Dashboard quá lớn để xuất hình ảnh. Hãy chia thành các báo cáo nhỏ hoặc xuất HTML.');
 const canvas=document.createElement('canvas');canvas.width=Math.ceil(s.width*scale);canvas.height=Math.ceil(s.height*scale);const ctx=canvas.getContext('2d');if(!ctx)throw Error('Trình duyệt không hỗ trợ xuất hình ảnh.');
 ctx.scale(scale,scale);ctx.textBaseline='top';ctx.fillStyle=s.bg;ctx.fillRect(0,0,s.width,s.height);ctx.fillStyle=s.color;ctx.font='bold 23px '+s.font;wrap(ctx,s.title,16,15,s.width-32,26,2);
 for(const card of s.cards){const b=card.box,d=card.body;ctx.save();ctx.beginPath();ctx.rect(b.x,b.y,b.w,b.h);ctx.clip();ctx.fillStyle=card.bg;ctx.fillRect(b.x,b.y,b.w,b.h);ctx.strokeStyle=card.border;ctx.strokeRect(b.x+.5,b.y+.5,b.w-1,b.h-1);ctx.fillStyle=s.color;ctx.font='600 13px '+s.font;wrap(ctx,card.title,b.x+9,b.y+8,b.w-18,16,Math.max(1,Math.floor(card.titleHeight/16)));
  ctx.save();ctx.beginPath();ctx.rect(d.x,d.y,d.w,d.h);ctx.clip();
  if(card.kind==='chart'&&card.image){const im=await loadImage(card.image);ctx.drawImage(im,d.x,d.y,d.w,d.h)}
  else if(card.kind==='metric'){ctx.fillStyle=card.color;ctx.font='bold '+card.metricSize+'px '+card.metricFont;wrap(ctx,card.text,d.x+d.w/2,d.y+d.h/2-card.metricSize,d.w-12,card.metricSize+3,2,'center');ctx.font='12px '+s.font;ctx.fillStyle=s.muted;wrap(ctx,card.metricLabel,d.x+d.w/2,d.y+d.h/2+10,d.w-12,15,2,'center')}
  else if(card.kind==='table'){const n=Math.max(1,card.headers.length),cw=d.w/n,rh=Math.max(24,card.fontSize+12);ctx.font='600 '+card.fontSize+'px '+s.font;ctx.fillStyle='#e7f0fa';ctx.fillRect(d.x,d.y,d.w,rh);ctx.fillStyle='#1b365d';card.headers.forEach((h,j)=>wrap(ctx,h,d.x+j*cw+5,d.y+6,cw-10,rh,1));ctx.font=card.fontSize+'px '+s.font;const rows=card.visibleRows.length?card.visibleRows:card.rows.slice(0,card.pageSize);rows.forEach((row,i)=>{const y=d.y+(i+1)*rh;if(y>=d.y+d.h)return;if(card.striped&&i%2===0){ctx.fillStyle='rgba(128,160,190,.09)';ctx.fillRect(d.x,y,d.w,rh)}ctx.fillStyle=card.color;row.forEach((value,j)=>{const x=d.x+j*cw;wrap(ctx,value,card.align==='right'?x+cw-5:card.align==='center'?x+cw/2:x+5,y+6,cw-10,rh,1,card.align)})})}
  else if(card.kind==='divider'){ctx.strokeStyle=card.border;ctx.beginPath();ctx.moveTo(d.x,d.y+d.h/2);ctx.lineTo(d.x+d.w,d.y+d.h/2);ctx.stroke()}
  else{ctx.fillStyle=card.color;ctx.font=card.fontSize+'px '+s.font;wrap(ctx,card.text,card.align==='center'?d.x+d.w/2:card.align==='right'?d.x+d.w-8:d.x+8,d.y+8,d.w-16,card.fontSize+7,Math.floor(d.h/(card.fontSize+7)),card.align)}
  ctx.restore();ctx.fillStyle=s.muted;ctx.font='11px '+s.font;wrap(ctx,card.source,b.x+9,b.y+b.h-Math.max(18,card.sourceHeight),b.w-18,13,Math.max(1,Math.floor(card.sourceHeight/13)));ctx.restore();
 }
 if(s.note.trim()){ctx.fillStyle=s.color;ctx.font='600 14px '+s.font;ctx.fillText('Nhận xét và kết luận',16,s.noteTop);ctx.font='13px '+s.font;wrap(ctx,s.note,16,s.noteTop+24,s.width-32,20,Math.floor((s.height-s.noteTop-24)/20))}
 return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Không tạo được ảnh PNG.')),'image/png'));
}
const escapeHtml=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const json=(v:unknown)=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const runtime=String.raw`
const s=JSON.parse(document.getElementById('dashboard-data').textContent),root=document.getElementById('report');root.style.width=s.width+'px';root.style.minHeight=s.height+'px';root.style.background=s.bg;root.style.color=s.color;root.style.fontFamily=s.font;
function elem(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function place(el,r){Object.assign(el.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'})}
root.append(elem('h1',s.title));
for(const c of s.cards){const card=elem('section',undefined,'card');place(card,c.box);card.style.background=c.bg;card.style.borderColor=c.border;root.append(card);if(c.title)card.append(elem('h2',c.title));
 const body=elem('div',undefined,'body');place(body,{x:c.body.x-c.box.x,y:c.body.y-c.box.y,w:c.body.w,h:c.body.h});body.style.color=c.color;body.style.fontSize=c.fontSize+'px';body.style.textAlign=c.align;card.append(body);
 if(c.kind==='chart'){try{const option=c.option;option.animation=false;option.toolbox={show:false};option.tooltip=(Array.isArray(option.tooltip)?option.tooltip:[option.tooltip||{}]).map(t=>Object.assign({},t,{renderMode:'richText',confine:true}));if(option.dataZoom)for(const z of (Array.isArray(option.dataZoom)?option.dataZoom:[option.dataZoom]))if(z.type==='inside'){z.zoomOnMouseWheel='ctrl';z.moveOnMouseWheel=false;z.preventDefaultMouseMove=false}echarts.init(body).setOption(option)}catch(e){body.textContent='Không hiển thị được biểu đồ.'}}
 else if(c.kind==='metric'){body.classList.add('metric');const value=elem('strong',c.text);value.style.fontSize=c.metricSize+'px';value.style.fontFamily=c.metricFont;value.style.fontVariantNumeric='lining-nums tabular-nums';body.append(value,elem('span',c.metricLabel))}
 else if(c.kind==='divider'){body.classList.add('divider');body.append(elem('hr'))}
 else if(c.kind==='table'){body.classList.add('tablebody');const filter=elem('input');filter.type='search';filter.placeholder='Tìm trong bảng';filter.setAttribute('aria-label','Tìm trong bảng');const table=elem('table'),head=elem('thead'),tr=elem('tr'),tbody=elem('tbody'),nav=elem('div',undefined,'nav'),prev=elem('button','‹'),next=elem('button','›'),status=elem('span');prev.setAttribute('aria-label','Trang trước');next.setAttribute('aria-label','Trang sau');let page=0,sort=-1,dir=1;
 for(let i=0;i<c.headers.length;i++){const th=elem('th'),btn=elem('button',c.headers[i]);btn.onclick=()=>{dir=sort===i?-dir:1;sort=i;page=0;render()};th.append(btn);tr.append(th)}head.append(tr);table.append(head,tbody);const scroll=elem('div',undefined,'tablescroll');scroll.append(table);nav.append(prev,status,next);body.append(filter,scroll,nav);
 function render(){const q=filter.value.toLocaleLowerCase('vi');let rows=c.rows.filter(row=>!q||row.some(v=>v.toLocaleLowerCase('vi').includes(q)));if(sort>=0)rows=rows.slice().sort((a,b)=>dir*String(a[sort]??'').localeCompare(String(b[sort]??''),'vi',{numeric:true}));const pages=Math.max(1,Math.ceil(rows.length/c.pageSize));page=Math.max(0,Math.min(page,pages-1));tbody.replaceChildren();for(const row of rows.slice(page*c.pageSize,(page+1)*c.pageSize)){const r=elem('tr');for(const v of row)r.append(elem('td',v));tbody.append(r)}status.textContent=(page+1)+' / '+pages+' · '+rows.length+' dòng';prev.disabled=page===0;next.disabled=page>=pages-1;scroll.scrollTop=0}
 filter.oninput=()=>{page=0;render()};prev.onclick=()=>{page--;render()};next.onclick=()=>{page++;render()};if(!c.striped)table.classList.add('plain');render()}
 else {body.classList.add('textbody');body.textContent=c.text}
 if(c.source){const foot=elem('footer',c.source);foot.style.color=s.muted;card.append(foot)}
}
if(s.note.trim()){const note=elem('section',undefined,'note');note.style.top=s.noteTop+'px';note.append(elem('h2','Nhận xét và kết luận'),elem('p',s.note));root.append(note)}
`;
async function html(s:Snapshot):Promise<Blob>{
 const lib=(await import('echarts/dist/echarts.min.js?raw')).default;
 const data={...s,cards:s.cards.map(({image,visibleRows,...c})=>c)};
 const markup='<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHtml(s.title)+'</title><style>*{box-sizing:border-box}body{margin:0;background:#e8edf2;font:13px Arial,sans-serif;overflow:auto}#report{position:relative;margin:16px auto;border-radius:8px;overflow:hidden}h1{position:absolute;left:16px;right:16px;top:12px;margin:0;font-size:23px;line-height:1.2}h2{margin:0;font-size:13px;font-weight:600;overflow-wrap:anywhere}.card{position:absolute;border:1px solid;border-radius:5px;overflow:hidden;padding:8px}.body{position:absolute;overflow:hidden}.metric{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}.metric span{font-size:12px}.textbody{white-space:pre-wrap;overflow:auto;padding:8px}.divider{display:grid;align-items:center}.divider hr{width:100%;border:0;border-top:1px solid #b7c9d9}.card footer{position:absolute;bottom:5px;left:8px;right:8px;font-size:10px;max-height:30px;overflow:hidden}.tablebody{display:flex;flex-direction:column;gap:4px}.tablebody input{width:100%;padding:4px 6px;border:1px solid #bdcbd9;border-radius:4px;font:inherit}.tablescroll{flex:1;min-height:0;overflow:auto}table{border-collapse:collapse;width:100%;font:inherit}th,td{padding:6px;border-bottom:1px solid #ccd7e2;text-align:inherit;white-space:nowrap}th{background:#e7f0fa;color:#1b365d;position:sticky;top:0}button{font:inherit;cursor:pointer}th button{background:none;border:0;color:inherit;font-weight:600;text-align:left}tbody tr:nth-child(odd){background:rgba(128,160,190,.09)}table.plain tbody tr{background:none}.nav{display:flex;align-items:center;justify-content:center;gap:8px;font-size:11px}.nav button{border:1px solid #ccd7e2;border-radius:4px;background:white;padding:3px 8px}.note{position:absolute;left:16px;right:16px;white-space:pre-wrap;overflow-wrap:anywhere}.note p{line-height:1.5;margin:8px 0} @media print{body{background:white}#report{margin:0}*{print-color-adjust:exact}}</style></head><body><main id="report"></main><script type="application/json" id="dashboard-data">'+json(data)+'</script><script>'+lib.replace(/<\/script/gi,'<\\/script')+'</script><script>'+runtime+'</script></body></html>';
 return new Blob([markup],{type:'text/html;charset=utf-8'});
}
export async function exportDashboard(args:Args){
 // Open the print window synchronously, before async work, to avoid popup blocking.
 const print=args.format==='pdf'?window.open('','_blank'):null;if(args.format==='pdf'&&!print)throw Error('Hãy cho phép mở cửa sổ mới để lưu PDF.');
 try{await document.fonts.ready;const s=snapshot(args),name=safeName(s.title);if(args.format==='html'){download(await html(s),name+'.html');return}
 const blob=await raster(s);if(args.format==='png'){download(blob,name+'.png');return}
 if(!print)return;const url=URL.createObjectURL(blob);const doc=print.document;doc.title=name;doc.body.style.cssText='margin:0;background:#fff;display:flex;justify-content:center';const style=doc.createElement('style');style.textContent='@page{size:A4 '+(s.width>=s.height?'landscape':'portrait')+';margin:7mm}body{margin:0}img{display:block;max-width:100%;height:auto;object-fit:contain}@media print{img{max-height:'+(s.width>=s.height?'195mm':'282mm')+';width:auto;max-width:100%;margin:auto}body{display:block!important}}';doc.head.append(style);const im=doc.createElement('img');im.alt=s.title;im.src=url;doc.body.append(im);await im.decode();print.addEventListener('afterprint',()=>{URL.revokeObjectURL(url);print.close()},{once:true});print.focus();print.print();
 }catch(e){print?.close();throw e}
}
