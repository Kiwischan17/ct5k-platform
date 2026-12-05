import {useEffect,useRef} from 'react';
type Position={x:number;y:number};
type Options={active:()=>boolean;root:()=>HTMLElement|null;onScroll?:(target:Element|null)=>void;nativeDrag?:boolean};
const EDGE=52,MAX_SPEED=780;
function velocity(p:number,lo:number,hi:number){const edge=Math.min(EDGE,(hi-lo)/3);if(edge<=0)return 0;if(p<lo+edge)return -MAX_SPEED*Math.min(1,(lo+edge-p)/edge)**2;if(p>hi-edge)return MAX_SPEED*Math.min(1,(p-hi+edge)/edge)**2;return 0}
function visibleRect(el:HTMLElement){const r=el.getBoundingClientRect();let left=Math.max(0,r.left),right=Math.min(innerWidth,r.right),top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom);for(let p=el.parentElement;p;p=p.parentElement){const s=getComputedStyle(p),b=p.getBoundingClientRect();if(/auto|scroll|hidden|clip/.test(s.overflowX)){left=Math.max(left,b.left);right=Math.min(right,b.right)}if(/auto|scroll|hidden|clip/.test(s.overflowY)){top=Math.max(top,b.top);bottom=Math.min(bottom,b.bottom)}}const stack=el.closest('.m2-shell')?.querySelector('.m2-control-stack');if(stack&&!stack.contains(el)){const b=stack.getBoundingClientRect();if(b.bottom>top&&b.top<top+100)top=Math.min(bottom,b.bottom)}return {left,right,top,bottom}}
function scrollTargets(root:HTMLElement){const list:HTMLElement[]=[];for(let p:HTMLElement|null=root;p;p=p.parentElement){const s=getComputedStyle(p);if(/auto|scroll/.test(s.overflowY)||/auto|scroll/.test(s.overflowX))list.push(p)}const doc=document.scrollingElement;if(doc instanceof HTMLElement&&!list.includes(doc))list.push(doc);return list}
export function useDragAutoScroll(options:Options){
 const latest=useRef(options);latest.current=options;
 const stopRef=useRef<()=>void>(()=>{});
 useEffect(()=>{
  let raf=0,last=0,pos:Position|null=null,fractionX=0,fractionY=0;
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;pos=null;fractionX=0;fractionY=0}
  stopRef.current=stop;
  function tick(time:number){
   raf=0;const o=latest.current,root=o.root();if(!pos||!o.active()||!root||!root.isConnected){stop();return}
   const dt=last?Math.min(.032,(time-last)/1000):1/60;last=time;
   let moved=false;
   for(const el of scrollTargets(root)){
    const r=visibleRect(el);if(r.right<=r.left||r.bottom<=r.top)continue;
    const nearX=pos.x>=r.left-EDGE&&pos.x<=r.right+EDGE,nearY=pos.y>=r.top-EDGE&&pos.y<=r.bottom+EDGE;
    if(!nearX||!nearY)continue;
    const vx=velocity(pos.x,r.left,r.right),vy=velocity(pos.y,r.top,r.bottom);
    const canX=(vx<0&&el.scrollLeft>0)||(vx>0&&el.scrollLeft+el.clientWidth<el.scrollWidth-1);
    const canY=(vy<0&&el.scrollTop>0)||(vy>0&&el.scrollTop+el.clientHeight<el.scrollHeight-1);
    if(!canX&&!canY)continue;
    fractionX=canX?fractionX+vx*dt:0;fractionY=canY?fractionY+vy*dt:0;
    const dx=Math.trunc(fractionX),dy=Math.trunc(fractionY);fractionX-=dx;fractionY-=dy;
    if(dx||dy){const x=el.scrollLeft,y=el.scrollTop;el.scrollBy({left:dx,top:dy,behavior:'instant'});moved=el.scrollLeft!==x||el.scrollTop!==y}
    break;
   }
   if(moved&&o.onScroll){const r=visibleRect(root);if(r.right>r.left&&r.bottom>r.top){const x=Math.max(r.left+1,Math.min(r.right-1,pos.x)),y=Math.max(r.top+1,Math.min(r.bottom-1,pos.y));o.onScroll(document.elementFromPoint(x,y))}}
   raf=requestAnimationFrame(tick);
  }
  function update(x:number,y:number){if(!latest.current.active())return;if(x<0||y<0||x>innerWidth||y>innerHeight){stop();return}pos={x,y};if(!raf)raf=requestAnimationFrame(tick)}
  const pointer=(e:PointerEvent)=>{if(latest.current.nativeDrag)return;if(e.buttons&1)update(e.clientX,e.clientY);else stop()};
  const dragover=(e:DragEvent)=>{if(latest.current.nativeDrag)update(e.clientX,e.clientY)};
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')stop()};
  window.addEventListener('pointermove',pointer,{passive:true});window.addEventListener('dragover',dragover,{passive:true});
  for(const event of ['pointerup','pointercancel','dragend','drop','blur'])window.addEventListener(event,stop);
  window.addEventListener('keydown',escape);
  return()=>{stop();window.removeEventListener('pointermove',pointer);window.removeEventListener('dragover',dragover);for(const event of ['pointerup','pointercancel','dragend','drop','blur'])window.removeEventListener(event,stop);window.removeEventListener('keydown',escape)};
 },[]);
 return stopRef;
}
