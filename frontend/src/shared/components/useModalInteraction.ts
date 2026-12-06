import {useEffect,useRef,type RefObject} from 'react';
const focusable='button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';
export function useModalInteraction(ref:RefObject<HTMLElement|null>,active:boolean,onClose:()=>void,canClose=true){
 const close=useRef(onClose),allowed=useRef(canClose);close.current=onClose;allowed.current=canClose;
 useEffect(()=>{
  if(!active||!ref.current)return;const el=ref.current,previous=document.activeElement;
  const candidates=()=>Array.from(el.querySelectorAll<HTMLElement>(focusable)).filter(n=>n.tabIndex>=0&&!n.closest('[inert],[hidden]')&&n.getClientRects().length>0);
  const initial=()=>{if(!el.contains(document.activeElement))(candidates()[0]??el).focus({preventScroll:true})};
  const raf=requestAnimationFrame(initial);
  function keys(e:KeyboardEvent){
   if(e.defaultPrevented)return;
   if(e.key==='Escape'){if(!allowed.current)return;if(e.target instanceof HTMLElement&&(e.target.isContentEditable||e.target.closest('[role="menu"],[role="listbox"]')))return;e.preventDefault();e.stopPropagation();close.current();return}
   if(e.key!=='Tab')return;
   const nodes=candidates(),first=nodes[0],last=nodes.at(-1);if(!first||!last){e.preventDefault();el.focus();return}
   if(e.shiftKey&&(document.activeElement===first||document.activeElement===el)){e.preventDefault();last.focus()}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===el)){e.preventDefault();first.focus()}
  }
  el.addEventListener('keydown',keys);
  return()=>{cancelAnimationFrame(raf);el.removeEventListener('keydown',keys);if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true})}
 },[ref,active]);
}
