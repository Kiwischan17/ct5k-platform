import type {VisualObject} from './visuals';
export type ReportPosition={x:number;y:number};
export const reportHeight=(v:VisualObject)=>Math.max(100,v.height)+112;
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const intersects=(a:VisualObject,b:VisualObject)=>{const p=a.reportPosition!,q=b.reportPosition!;return p.x<q.x+b.width&&p.x+a.width>q.x&&p.y<q.y+reportHeight(b)+8&&p.y+reportHeight(a)+8>q.y};
export function positionReportItem(v:VisualObject,items:VisualObject[],x:number,y:number):VisualObject{
 const width=clamp(Math.round(v.width),3,12);let item={...v,width,reportSlot:undefined,reportPosition:{x:clamp(Math.round(x),0,12-width),y:Math.max(0,Math.round(y/10)*10)}};
 const others=items.filter(o=>o.id!==v.id&&o.reportPosition);for(let i=0;i<=others.length;i++){const hits=others.filter(o=>intersects(item,o));if(!hits.length)break;item={...item,reportPosition:{...item.reportPosition,y:Math.ceil(Math.max(...hits.map(o=>o.reportPosition!.y+reportHeight(o)+8))/10)*10}}}
 return item;
}
export function freeReportLayout(items:VisualObject[]):VisualObject[]{
 const out:VisualObject[]=[];let x=0,y=0,h=0;
 for(const v of items){const w=clamp(v.width,3,12);if(x+w>12){x=0;y+=h;h=0}const p=positionReportItem({...v,reportPosition:undefined},out,x,y);out.push(p);x+=w;h=Math.max(h,reportHeight(p)+8)}
 return out;
}
export function appendReportItem(items:VisualObject[],v:VisualObject):VisualObject{
 const bottom=Math.max(0,...items.map(o=>(o.reportPosition?.y??0)+reportHeight(o)+8));return positionReportItem(v,items,0,bottom)
}
