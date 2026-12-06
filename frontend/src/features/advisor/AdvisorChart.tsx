import {useEffect,useRef,useState} from 'react';
import * as echarts from 'echarts';
import type {Answer} from './analyze';
type Props={title:string;labels:string[];series:{name:string;type:'line'|'bar';data:(number|null)[]}[];percent?:boolean;horizontal?:boolean};
function Plot({title,labels,series,percent=false,horizontal=false}:Props){
 const ref=useRef<HTMLDivElement>(null),[failed,setFailed]=useState(false);
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  let chart:echarts.ECharts|undefined,frame=0,w=0,h=0;
  function draw(){
   frame=0;if(!el||!el.clientWidth||!el.clientHeight)return;
   const nw=el.clientWidth,nh=el.clientHeight;
   try{
    if(!chart){
     chart=echarts.init(el,undefined,{renderer:'canvas',width:nw,height:nh});
     const category={type:'category' as const,data:labels,axisLabel:{interval:0,overflow:'truncate' as const,width:horizontal?135:75,rotate:horizontal?0:labels.length>8?35:0}};
     const value={type:'value' as const,axisLabel:{formatter:percent?'{value}%':'{value}'}};
     chart.setOption({animation:false,color:['#005a9c','#148b86','#a16c34','#617b9a','#9b6f93'],tooltip:{trigger:'axis',axisPointer:{type:'shadow'}},legend:series.length>1?{type:'scroll',bottom:0}:undefined,grid:{left:horizontal?12:15,right:18,top:15,bottom:series.length>1?65:30,containLabel:true},xAxis:horizontal?value:category,yAxis:horizontal?{...category,inverse:true}:value,series:series.map(s=>({...s,barMaxWidth:35,connectNulls:false,showSymbol:s.type==='line'}))});
    }else if(w!==nw||h!==nh)chart.resize({width:nw,height:nh});
    w=nw;h=nh;
   }catch{chart?.dispose();chart=undefined;setFailed(true)}
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw)};
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(schedule):null;
  observer?.observe(el);window.addEventListener('resize',schedule);schedule();
  return()=>{observer?.disconnect();window.removeEventListener('resize',schedule);if(frame)cancelAnimationFrame(frame);chart?.dispose()};
 },[labels,series,percent,horizontal]);
 return <figure className="m4-plot"><figcaption>{title}</figcaption>{failed&&<p className="m4-muted">Không hiển thị được ECharts; xem bảng số liệu bên trên.</p>}<div ref={ref} className="m4-chart" style={{height:horizontal?Math.max(260,labels.length*29+55):280,width:'100%',minWidth:0}} role="img" aria-label={title}/></figure>;
}
export function chartSpecs(a:Answer):Props[]{
 const p=a.seriesProfile,s=a.sectorProfile,r=a.researchProfile;
 if(r){const labels=r.rows.map(x=>String(x.year));const groups=new Map<string,number[]>();r.columns.forEach((c,i)=>groups.set(c.unit,[...(groups.get(c.unit)??[]),i]));return [...groups].map(([unit,indices])=>({title:'Đối chiếu chỉ tiêu ('+(unit||'không ghi đơn vị')+')',labels,percent:unit==='%',series:indices.map(i=>({name:r.columns[i].label,type:'line' as const,data:r.rows.map(row=>row.values[i])}))}))}
 if(p){const labels=p.series.map(r=>String(r.year));const charts:Props[]=[{title:'Xu hướng '+p.metric,labels,series:[{name:p.unit||p.metric,type:'line',data:p.series.map(r=>r.value)}]}];if(p.series.some(r=>r.yoy!==null))charts.push({title:'Tăng trưởng so với năm liền trước (YoY)',labels,percent:true,series:[{name:'YoY',type:'bar',data:p.series.map(r=>r.yoy)}]});return charts}
 if(!a.chart)return [];
 const items=a.evidence.filter(e=>typeof e.value==='number'&&Number.isFinite(e.value));if(!items.length)return [];
 const charts:Props[]=[{title:a.title,labels:items.map(e=>e.label),series:[{name:s?.unit||a.title,type:a.chart,data:items.map(e=>Number(e.value))}],horizontal:!!s,percent:s?.unit==='%'}];
 if(s&&s.years.length>1){const top=[...s.records].sort((a,b)=>b.values.at(-1)!-a.values.at(-1)!).slice(0,5);charts.push({title:'Xu hướng 5 mục ngành có quy mô lớn nhất năm cuối',labels:s.years.map(String),series:top.map(r=>({name:r.name,type:'line',data:r.values}))})}
 return charts;
}
export type ReportChart={title:string;url:string;width:number;height:number};
export function reportChartImages(answer:Answer,font='Times New Roman'):ReportChart[]{
 return chartSpecs(answer).map(({title,labels,series,percent,horizontal})=>{
 const width=720,height=horizontal?Math.max(300,labels.length*29+75):350;
 const el=document.createElement('div');el.style.cssText='position:fixed;left:-10000px;top:0;width:'+width+'px;height:'+height+'px;pointer-events:none';document.body.append(el);
 let chart:echarts.ECharts|undefined;try{chart=echarts.init(el,undefined,{renderer:'canvas',width,height,devicePixelRatio:2});
 const category={type:'category' as const,data:labels,axisLabel:{interval:0,overflow:'truncate' as const,width:horizontal?220:85,rotate:horizontal?0:labels.length>8?35:0}};
 const value={type:'value' as const,axisLabel:{formatter:percent?'{value}%':'{value}'}};
 chart.setOption({animation:false,textStyle:{fontFamily:font,fontSize:12},color:['#005a9c','#148b86','#a16c34','#617b9a','#9b6f93'],legend:series.length>1?{type:'scroll',bottom:4}:undefined,grid:{left:15,right:30,top:24,bottom:series.length>1?70:40,containLabel:true},xAxis:horizontal?value:category,yAxis:horizontal?{...category,inverse:true}:value,series:series.map(s=>({...s,barMaxWidth:42,connectNulls:false,showSymbol:s.type==='line'}))});
 return {title,url:chart.getDataURL({type:'png',pixelRatio:2,backgroundColor:'#ffffff'}),width,height};
 }finally{chart?.dispose();el.remove()}
 })
}
export default function AdvisorChart({answer}:{answer:Answer}){return <>{chartSpecs(answer).map((p,i)=><Plot key={i} {...p}/>)}</>}
