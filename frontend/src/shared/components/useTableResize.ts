import {useEffect,useRef,type RefObject} from 'react';
type Snapshot={table:HTMLTableElement;headers:HTMLTableCellElement[];signature:string;widths:number[];tableStyle:{width:string;minWidth:string;maxWidth:string;tableLayout:string};headerStyle:{width:string;minWidth:string;maxWidth:string}[]};
const readHeader=(root:HTMLElement|null)=>{
 const table=root?.querySelector<HTMLTableElement>('table'),head=table?.tHead;
 if(!table||!head||head.rows.length!==1)return null;
 const headers=Array.from(head.rows[0].cells);
 if(!headers.length||headers.some(c=>c.colSpan!==1||c.rowSpan!==1))return null;
 return {table,headers,signature:headers.map(h=>h.textContent?.trim()).join('\u001f')};
};
export function useTableResize(root:RefObject<HTMLDivElement|null>){
 const snapshot=useRef<Snapshot|null>(null);
 function reset(){const s=snapshot.current;if(!s)return;s.table.classList.remove('ct-table-resized');Object.assign(s.table.style,s.tableStyle);s.headers.forEach((h,i)=>Object.assign(h.style,s.headerStyle[i]));snapshot.current=null}
 function current(){const h=readHeader(root.current),s=snapshot.current;if(s&&(!h||h.table!==s.table||h.signature!==s.signature||h.headers.some((v,i)=>v!==s.headers[i])||h.headers.length!==s.headers.length))reset();return h}
 function ensure(){const h=current();if(!h)return null;if(snapshot.current)return snapshot.current;const {table,headers,signature}=h;
 const widths=headers.map(h=>Math.max(1,h.getBoundingClientRect().width));
 if(widths.some(w=>w<=1))return null;
 snapshot.current={table,headers,signature,widths,tableStyle:{width:table.style.width,minWidth:table.style.minWidth,maxWidth:table.style.maxWidth,tableLayout:table.style.tableLayout},headerStyle:headers.map(h=>({width:h.style.width,minWidth:h.style.minWidth,maxWidth:h.style.maxWidth}))};
 return snapshot.current;
 }
 function apply(index:number,width:number){const s=ensure();if(!s||!s.headers[index])return;s.widths[index]=Math.max(56,Math.min(1200,width));s.table.classList.add('ct-table-resized');s.table.style.tableLayout='fixed';s.table.style.minWidth='0';s.table.style.maxWidth='none';s.table.style.width=s.widths.reduce((a,b)=>a+b,0)+'px';s.headers.forEach((h,i)=>{h.style.width=s.widths[i]+'px';h.style.minWidth='0';h.style.maxWidth='none'})}
 function fit(index:number){const h=current();if(!h||!h.headers[index])return;const cells=[h.headers[index],...Array.from(h.table.tBodies).flatMap(b=>Array.from(b.rows,r=>r.cells[index]).filter(Boolean))];
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)return;let width=56;for(const cell of cells){const cs=getComputedStyle(cell);ctx.font=cs.font||[cs.fontWeight,cs.fontSize,cs.fontFamily].join(' ');const text=cell.textContent??'';width=Math.max(width,ctx.measureText(text.trim()).width+parseFloat(cs.paddingLeft||'0')+parseFloat(cs.paddingRight||'0')+22)}apply(index,Math.ceil(Math.min(700,width)))}
 useEffect(()=>{
  const element=root.current;if(!element)return;const el:HTMLDivElement=element;let drag:{index:number;x:number;width:number;pointer:number}|null=null,suppressUntil=0,hover:HTMLTableCellElement|null=null;
  function edge(e:MouseEvent){const h=current();if(!h||!(e.target instanceof Element))return null;const cell=e.target.closest<HTMLTableCellElement>('thead th');const index=h.headers.indexOf(cell!);if(index<0||!cell)return null;const rect=cell.getBoundingClientRect();return rect.right-e.clientX>=-1&&rect.right-e.clientX<=9?{cell,index}:null}
  function hoverMove(e:PointerEvent){if(drag)return;const hit=edge(e);if(hover!==hit?.cell){hover?.classList.remove('ct-column-edge');hover=hit?.cell??null;hover?.classList.add('ct-column-edge')}}
  function leave(){hover?.classList.remove('ct-column-edge');hover=null}
  function down(e:PointerEvent){if(e.button!==0||e.pointerType==='touch')return;const hit=edge(e);if(!hit)return;const s=ensure();if(!s)return;e.preventDefault();e.stopPropagation();drag={index:hit.index,x:e.clientX,width:s.widths[hit.index],pointer:e.pointerId};el.classList.add('ct-column-resizing');document.documentElement.classList.add('ct-column-resize-active')}
  function move(e:PointerEvent){if(!drag||e.pointerId!==drag.pointer)return;e.preventDefault();apply(drag.index,drag.width+e.clientX-drag.x)}
  function stop(){if(!drag)return;drag=null;suppressUntil=performance.now()+250;el.classList.remove('ct-column-resizing');document.documentElement.classList.remove('ct-column-resize-active');leave()}
  function click(e:MouseEvent){if(performance.now()<suppressUntil&&e.target instanceof Element&&e.target.closest('thead')){e.preventDefault();e.stopPropagation()}}
  function dbl(e:MouseEvent){const hit=edge(e);if(!hit)return;e.preventDefault();e.stopPropagation();fit(hit.index)}
  const obs=new MutationObserver(()=>current());obs.observe(el,{childList:true,subtree:true,characterData:true});
  el.addEventListener('pointerdown',down,true);el.addEventListener('pointermove',hoverMove);el.addEventListener('pointerleave',leave);el.addEventListener('click',click,true);el.addEventListener('dblclick',dbl,true);
  window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',stop);window.addEventListener('pointercancel',stop);window.addEventListener('blur',stop);
  return()=>{stop();leave();obs.disconnect();reset();el.removeEventListener('pointerdown',down,true);el.removeEventListener('pointermove',hoverMove);el.removeEventListener('pointerleave',leave);el.removeEventListener('click',click,true);el.removeEventListener('dblclick',dbl,true);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',stop);window.removeEventListener('pointercancel',stop);window.removeEventListener('blur',stop)}
 },[root]);
 return {reset,fit,apply,headerIndex:(cell:HTMLTableCellElement)=>current()?.headers.indexOf(cell)??-1,canResize:()=>!!current(),hasResize:()=>!!snapshot.current};
}
