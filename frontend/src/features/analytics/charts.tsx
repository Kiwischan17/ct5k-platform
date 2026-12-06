import {useEffect,useRef} from 'react';
import * as echarts from 'echarts';
import type {EChartsOption} from 'echarts';
import type {Frame} from './engine';
import {outlierRows} from './profiling';
import {aggregate,groupLabel,groups,histogram,numeric,stats,vals} from './engine';
export type ChartConfig={type:string;x:string;y:string;group:string;method:string;title:string;color:string;legend:boolean;labels:boolean;xTitle:string;yTitle:string};
export const initialChart:ChartConfig={type:'line',x:'',y:'',group:'',method:'none',title:'',color:'#005A9C',legend:true,labels:false,xTitle:'',yTitle:''};
export const palette=['#005A9C','#60C1E5','#148B86','#8DB8D6','#8366B5','#D3A34C','#A0E0EF'];
type BoxResult=ReturnType<typeof outlierRows>;
type BoxGroup={name:string;result:BoxResult;box:number[]};
const chartNumber=(v:number|null|undefined)=>v==null||!Number.isFinite(v)?'—':new Intl.NumberFormat('vi-VN',{maximumSignificantDigits:7}).format(v);
const escapeEntities:Record<string,string>={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const safeText=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>escapeEntities[c]??c);
const tooltipBase={trigger:'item' as const,confine:true,backgroundColor:'#fff',borderColor:'#dce7ef',borderWidth:1,padding:12,textStyle:{color:'#1b365d',fontSize:12,fontFamily:'Be Vietnam Pro, Roboto, sans-serif'},extraCssText:'border-radius:8px;box-shadow:0 5px 18px rgba(27,54,93,.12);'};
function tooltipRows(title:string,rows:[string,string][],foot?:string){
 return '<div style="min-width:190px;font-size:12px;line-height:1.55"><div style="font-weight:650;margin-bottom:7px;padding-bottom:6px;border-bottom:1px solid #e3edf4">'+safeText(title)+'</div>'+rows.map(([label,value])=>'<div style="display:flex;justify-content:space-between;gap:20px;margin:3px 0"><span style="color:#546b80">'+safeText(label)+'</span><strong style="font-weight:600;font-variant-numeric:tabular-nums">'+safeText(value)+'</strong></div>').join('')+(foot?'<div style="border-top:1px solid #e3edf4;margin-top:7px;padding-top:6px;color:#546b80">'+safeText(foot)+'</div>':'')+'</div>';
}
type TooltipPoint={seriesIndex?:number;dataIndex?:number;value?:unknown;data?:unknown};
export function outlierPointTooltip(p:unknown){
 const x=p as TooltipPoint,v=Array.isArray(x.value)?x.value:[];
 return tooltipRows('Giá trị ngoại lai',[['Dòng',String(v[2]??v[0]??'—')],['Giá trị',chartNumber(Number(v[1]))],...(v[3]!=null?[['Z-score',chartNumber(Number(v[3]))] as [string,string]]:[]),...(v[4]?[['Vị trí',String(v[4])] as [string,string]]:[])]);
}
export function boxGroup(name:string,points:{row:number;value:number}[]):BoxGroup|null{
 if(!points.length)return null;
 const result=outlierRows(points,'iqr',1.5);
 if(result.whiskers)return {name,result,box:result.whiskers};
 const a=stats(points.map(p=>p.value));
 if(a.min===null||a.max===null||a.q1===null||a.median===null||a.q3===null)return null;
 return {name,result,box:[a.min,a.q1,a.median,a.q3,a.max]};
}
export function boxplotOption(data:BoxGroup[],base:EChartsOption={},color='#005A9C',axisName=''):EChartsOption{
 const count=data.reduce((n,g)=>n+g.result.rows.length,0),valid=data.reduce((n,g)=>n+g.result.n,0),unassessed=data.filter(g=>!!g.result.reason).length;
 const summary=(data.length&&unassessed!==data.length?'Ngoại lai (IQR): '+chartNumber(count)+' / '+chartNumber(valid-data.filter(g=>!!g.result.reason).reduce((n,g)=>n+g.result.n,0)):'Chưa đủ dữ liệu để nhận diện ngoại lai')+(unassessed&&unassessed<data.length?' · '+unassessed+' nhóm chưa đủ dữ liệu':'');
 const baseTitle=base.title&&!Array.isArray(base.title)?base.title:{};
 const title={...baseTitle,left:'center',subtext:summary,subtextStyle:{fontSize:12,color:'#546b80'},itemGap:5};
 const points=data.flatMap((g,i)=>g.result.rows.map(r=>[i,r.value,r.row,r.z,r.side]));
 return {...base,title,legend:{show:false},grid:{left:54,right:24,top:baseTitle.text?65:38,bottom:42,containLabel:true},tooltip:{...tooltipBase,formatter:(p:unknown)=>{const x=p as TooltipPoint;if(x.seriesIndex===1)return outlierPointTooltip(p);const g=data[x.dataIndex??-1];if(!g)return '';const a=g.result,b=g.box;return tooltipRows(g.name,[['Quan sát hợp lệ',chartNumber(a.n)],['Râu dưới',chartNumber(b[0])],['Q1',chartNumber(b[1])],['Trung vị (Q2)',chartNumber(b[2])],['Q3',chartNumber(b[3])],['Râu trên',chartNumber(b[4])],['IQR',chartNumber(a.iqr)],['Ngưỡng dưới',chartNumber(a.lower)],['Ngưỡng trên',chartNumber(a.upper)],['Ngoại lai',a.reason?'—':chartNumber(a.rows.length)]],a.reason||'Quy ước Tukey · 1,5 × IQR')}},
 xAxis:{type:'category',data:data.map(g=>g.name),axisLabel:{hideOverlap:true,overflow:'truncate',width:120}},yAxis:{type:'value',scale:true,name:axisName||undefined,axisLabel:{formatter:chartNumber}},series:[{name:'Biểu đồ hộp',type:'boxplot',boxWidth:[4,110],data:data.map(g=>g.box),itemStyle:{color:'#e7f0fa',borderColor:color,borderWidth:1.8}},{name:'Ngoại lai',type:'scatter',data:points,encode:{x:0,y:1},symbolSize:8,itemStyle:{color:'#b86a32',borderColor:'#fff',borderWidth:1},z:5}]};
}
export function chartOption(f:Frame,c:ChartConfig):EChartsOption{const base:EChartsOption={animationDuration:250,color:[c.color,...palette.filter(v=>v!==c.color)],title:{text:c.title||undefined,left:'center',textStyle:{fontSize:15,color:'#1B365D'}},tooltip:{trigger:'axis',confine:true},legend:{show:c.legend,bottom:0,type:'scroll'},grid:{left:65,right:24,top:60,bottom:75,containLabel:true},textStyle:{fontFamily:'Roboto, sans-serif'},toolbox:{right:15,feature:{saveAsImage:{name:'CT5K-chart'}}}};if(!c.y)return base;if(c.type==='histogram'){const h=histogram(vals(f,c.y));const name=c.xTitle||f.fields.find(x=>x.key===c.y)?.label||'Giá trị';return {...base,grid:{left:62,right:24,top:44,bottom:72,containLabel:true},legend:{show:false},tooltip:{trigger:'axis',confine:true,axisPointer:{type:'shadow'}},xAxis:{type:'category',data:h.labels,name,nameLocation:'middle',nameGap:48,axisLabel:{rotate:0,hideOverlap:true,formatter:(v:string)=>v.replace(' – ','\n– ')}},yAxis:{type:'value',name:c.yTitle||'Số quan sát',minInterval:1},series:[{name:'Số quan sát',type:'bar',data:h.counts,barCategoryGap:'0%',itemStyle:{borderColor:'#fff',borderWidth:.5},label:{show:c.labels,position:'top',formatter:(p:{value:unknown})=>Number(p.value)>0?String(p.value):''}}]}}if(c.type==='boxplot'){const indices=new Map(f.rows.map((r,i)=>[r,i+1]));const data=[...groups(f,c.group)].slice(0,60).map(([name,rs])=>boxGroup(name,rs.flatMap(r=>{const value=numeric(r[c.y]);return value===null?[]:[{row:indices.get(r)??0,value}]}))).filter((g):g is BoxGroup=>g!==null);return boxplotOption(data,base,c.color,c.yTitle)}if(c.type==='scatter'){return {...base,xAxis:{type:'value',name:c.xTitle},yAxis:{type:'value',name:c.yTitle},series:[...groups(f,c.group)].slice(0,20).map(([name,rs])=>({name,type:'scatter' as const,data:rs.map(r=>[numeric(r[c.x]),numeric(r[c.y])]).filter(v=>v[0]!==null&&v[1]!==null),symbolSize:7}))}}const cats=[...new Set(f.rows.map(r=>groupLabel(r[c.x])))].sort((a,b)=>a.localeCompare(b,'vi',{numeric:true}));const sets=[...groups(f,c.group)].slice(0,20);const series=sets.map(([name,rs])=>{const by=new Map<string,number[]>();for(const r of rs){const x=groupLabel(r[c.x]),v=numeric(r[c.y]);if(v===null)continue;if(!by.has(x))by.set(x,[]);by.get(x)!.push(v)}return {name,values:cats.map(k=>{const a=by.get(k)??[];return c.method==='none'?a.length===1?a[0]:null:aggregate(a,c.method)})}});if(c.type==='pie'){return {...base,tooltip:{trigger:'item',confine:true},series:[{type:'pie',radius:['38%','68%'],center:['50%','46%'],label:{show:c.labels,formatter:'{b}: {d}%'},data:cats.map((name,i)=>({name,value:series[0]?.values[i]??0})).filter(x=>x.value>0)}]}}const horizontal=c.type==='horizontal',bar=c.type==='bar'||horizontal,zoom=cats.length>(horizontal?12:20),showLegend=c.legend&&!!c.group;
 const category={type:'category' as const,data:cats,axisLabel:{hideOverlap:true,overflow:'truncate' as const,width:horizontal?165:95,rotate:0},inverse:horizontal,name:horizontal?c.yTitle:c.xTitle,nameLocation:'middle' as const,nameGap:horizontal?175:32};
 const valueAxis={type:'value' as const,name:horizontal?c.xTitle:c.yTitle,axisLabel:{hideOverlap:true,formatter:(v:number)=>new Intl.NumberFormat('vi-VN',{notation:'compact',maximumFractionDigits:2}).format(v)}};
 return {...base,legend:{show:showLegend,bottom:0,type:'scroll'},grid:{left:horizontal?10:55,right:zoom&&horizontal?45:28,top:c.title?60:30,bottom:(showLegend?35:10)+(zoom&&!horizontal?32:0)+(!horizontal&&c.xTitle?32:15),containLabel:true},tooltip:{trigger:'axis',confine:true,axisPointer:{type:bar?'shadow':'line'}},xAxis:horizontal?valueAxis:category,yAxis:horizontal?category:valueAxis,dataZoom:zoom?[{type:'inside',zoomOnMouseWheel:false,moveOnMouseWheel:false,preventDefaultMouseMove:false,...(horizontal?{yAxisIndex:0}:{xAxisIndex:0}),start:0,end:Math.min(100,100*(horizontal?12:20)/cats.length)},{type:'slider',...(horizontal?{yAxisIndex:0,orient:'vertical' as const,right:5}:{xAxisIndex:0,bottom:showLegend?30:2}),start:0,end:Math.min(100,100*(horizontal?12:20)/cats.length)}]:undefined,series:series.map(s=>({name:s.name,type:bar?'bar' as const:'line' as const,data:s.values,showSymbol:cats.length<40,barMaxWidth:36,label:{show:c.labels,position:horizontal?'right' as const:'top' as const}}))}}

export function ChartView({option,height=370,downloadRef}:{option:EChartsOption;height?:number;downloadRef?:{current:(()=>void)|null}}){
 const ref=useRef<HTMLDivElement>(null),chart=useRef<echarts.ECharts|null>(null);
 useEffect(()=>{const el=ref.current;if(!el)return;const instance=echarts.init(el);chart.current=instance;let raf=0;const ro=new ResizeObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(!instance.isDisposed())instance.resize()})});ro.observe(el);
 if(downloadRef)downloadRef.current=()=>{if(instance.isDisposed())return;const a=document.createElement('a');a.href=instance.getDataURL({type:'png',pixelRatio:2,backgroundColor:'#fff',excludeComponents:['toolbox']});a.download='CT5K-chart.png';a.click()};
 return()=>{cancelAnimationFrame(raf);ro.disconnect();if(downloadRef)downloadRef.current=null;chart.current=null;instance.dispose()}},[downloadRef]);
 useEffect(()=>{chart.current?.setOption(option,{notMerge:true})},[option]);
 return <div ref={ref} className="m2-chart" style={{height}} role="img" aria-label="Biểu đồ dữ liệu"/>
}
