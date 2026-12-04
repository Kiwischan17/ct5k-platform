import {useMemo,useState} from 'react';
import type {EChartsOption} from 'echarts';
import {ChartView,palette} from '../analytics/charts';
import {Glyph} from '../../shared/components/ui';
import {options,text} from './dataSource';
import type {Metadata,Observation} from './dataSource';

type Mode='line'|'column'|'bar'|'area'|'pie';
const kinds:{id:Mode;label:string;icon:string}[]=[
 {id:'line',label:'Đường',icon:'show_chart'},
 {id:'column',label:'Cột',icon:'bar_chart'},
 {id:'bar',label:'Thanh ngang',icon:'stacked_bar_chart'},
 {id:'area',label:'Miền',icon:'area_chart'},
 {id:'pie',label:'Tròn',icon:'pie_chart'}
];
const compare=(a:string,b:string)=>a.localeCompare(b,'vi',{numeric:true});
const groupId=(r:Observation,keys:string[])=>JSON.stringify(keys.map(k=>r[k]??null));
const number=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);

export default function DatasetChart({m,rows}:{m:Metadata;rows:Observation[]}){
 const axes=m.columns.filter(c=>c.role==='dimension'||c.role==='time');
 const measures=m.columns.filter(c=>c.role==='value');
 const unitColumns=m.columns.filter(c=>c.role==='unit');
 const [axis,setAxis]=useState(axes.find(c=>c.role==='time')?.key??axes[0]?.key??'');
 const [measure,setMeasure]=useState(measures[0]?.key??'');
 const [mode,setMode]=useState<Mode>(axes.some(c=>c.role==='time')?'line':'column');
 const [group,setGroup]=useState('');
 const [labels,setLabels]=useState(false);
 const axisCol=axes.find(c=>c.key===axis)??axes[0];
 const valueCol=measures.find(c=>c.key===measure)??measures[0];
 const other=axes.filter(c=>c.key!==axisCol?.key);
 const keys=[...other,...unitColumns].map(c=>c.key);
 const groups=useMemo(()=>{
  const map=new Map<string,{id:string;name:string;unit:string;rows:Observation[]}>();
  for(const r of rows){
   const id=groupId(r,keys);
   const name=keys.length?keys.map(k=>text(r[k])).join(' · '):m.indicators[0]??m.title;
   if(!map.has(id))map.set(id,{id,name,unit:unitColumns.length?unitColumns.map(c=>text(r[c.key])).join(' · '):m.unit??'',rows:[]});
   map.get(id)!.rows.push(r);
  }
  return [...map.values()].sort((a,b)=>compare(a.name,b.name));
 },[rows,m.id,axisCol?.key]);
 const canCompare=groups.length>1&&groups.length<=10&&new Set(groups.map(g=>g.unit)).size===1;
 const defaultGroup=groups.find(g=>/^tổng số(?: ·|$)/i.test(g.name))??groups[groups.length-1];
 const activeGroup=group==='*'&&canCompare?'*':groups.some(g=>g.id===group)?group:defaultGroup?.id??'';
 const active=activeGroup==='*'?groups:groups.filter(g=>g.id===activeGroup);
 // Categories are limited to the selected groups, never implicitly aggregated.
 const cats=axisCol?[...new Set(active.flatMap(g=>options(g.rows,axisCol.key)))].sort(compare):[];
 const series=active.map(g=>{
  const map=new Map<string,(number|null)[]>();
  for(const r of g.rows){const k=r[axisCol?.key??''];if(k==null||k==='')continue;const key=String(k),v=r[valueCol?.key??''];if(!map.has(key))map.set(key,[]);map.get(key)!.push(number(v)?v:null)}
  return {name:g.name,duplicate:[...map.values()].some(v=>v.length>1),data:cats.map(k=>map.get(k)?.[0]??null)};
 });
 const values=series.flatMap(s=>s.data).filter(number);
 const duplicate=series.some(s=>s.duplicate);
 const time=axisCol?.role==='time';
 const composition=!!axisCol&&!!m.compositionDimensions?.includes(axisCol.key)&&active.length===1&&cats.length>=2&&cats.length<=12&&values.length===cats.length&&values.every(v=>v>=0)&&values.some(v=>v>0);
 const available=kinds.filter(k=>k.id==='pie'?composition:k.id==='line'||k.id==='area'?time:true);
 const kind=available.some(k=>k.id===mode)?mode:time?'line':'column';
 const option=useMemo<EChartsOption>(()=>{
  const horizontal=kind==='bar';
  const base:EChartsOption={
   animation:false,color:palette,
   textStyle:{fontFamily:'Roboto, sans-serif',color:'#1B365D'},
   legend:{show:series.length>1||kind==='pie',type:'scroll',bottom:4},
   tooltip:{trigger:kind==='pie'?'item':'axis',confine:true,valueFormatter:v=>typeof v==='number'?v.toLocaleString('vi-VN',{maximumFractionDigits:6}):'—'},
   toolbox:{right:8,top:2,feature:{saveAsImage:{name:'CT5K-'+m.id}}},
   grid:{left:16,right:30,top:42,bottom:series.length>1?65:32,containLabel:true}
  };
  if(kind==='pie')return {...base,series:[{type:'pie',radius:['0%','66%'],center:['50%','45%'],data:cats.map((name,i)=>({name,value:series[0]?.data[i]??0})),label:{show:labels,formatter:'{b}: {d}%'}}]};
  const categoryAxis={type:'category' as const,data:cats,axisLabel:{interval:'auto' as const,width:horizontal?190:110,overflow:'truncate' as const,rotate:horizontal?0:cats.length>12||cats.some(x=>x.length>12)?30:0},axisTick:{alignWithLabel:true}};
  const valueAxis={type:'value' as const,scale:kind==='line',axisLabel:{formatter:(v:number)=>v.toLocaleString('vi-VN',{maximumFractionDigits:3})},splitLine:{lineStyle:{color:'#E1EAF2'}}};
  const zoom=cats.length>18?[{type:'inside' as const,...(horizontal?{yAxisIndex:0}:{xAxisIndex:0})}]:[];
  return {...base,xAxis:horizontal?valueAxis:categoryAxis,yAxis:horizontal?{...categoryAxis,inverse:true}:valueAxis,dataZoom:zoom,series:series.map(s=>kind==='line'||kind==='area'?{name:s.name,type:'line' as const,data:s.data,connectNulls:false,showSymbol:cats.length<35,symbolSize:6,areaStyle:kind==='area'?{opacity:.19}:undefined,label:{show:labels}}:{name:s.name,type:'bar' as const,data:s.data,barMaxWidth:48,label:{show:labels,position:horizontal?'right' as const:'top' as const}})};
 },[kind,axisCol?.key,valueCol?.key,activeGroup,rows,labels,m.id]);
 if(!axisCol||!valueCol)return <p className="ds-empty">Không có dữ liệu phù hợp để vẽ biểu đồ.</p>;
 const unit=active[0]?.unit??m.unit??'';
 return <div className="m1-chart-workspace">
  <div className="m1-chart-controls">
   <div className="m1-chart-types" role="group" aria-label="Loại biểu đồ">{available.map(k=><button key={k.id} type="button" className={kind===k.id?'active':''} aria-pressed={kind===k.id} onClick={()=>setMode(k.id)} title={k.label}><Glyph name={k.icon}/><span>{k.label}</span></button>)}</div>
   <label className="m1-chart-toggle"><input type="checkbox" checked={labels} onChange={e=>setLabels(e.target.checked)}/>Nhãn số liệu</label>
  </div>
  <div className="m1-chart-fields">
   {axes.length>1&&<label>Trục danh mục<select value={axisCol.key} onChange={e=>{setAxis(e.target.value);setGroup('')}}>{axes.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}</select></label>}
   {measures.length>1&&<label>Chỉ tiêu<select value={valueCol.key} onChange={e=>setMeasure(e.target.value)}>{measures.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}</select></label>}
   {groups.length>1&&<label>{other.map(c=>c.label).concat(unitColumns.map(c=>c.label)).join(' · ')||'Nhóm dữ liệu'}<select value={activeGroup} onChange={e=>setGroup(e.target.value)}>{canCompare&&<option value="*">So sánh các nhóm</option>}{groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>}
  </div>
  <div className="m1-chart-title"><h3>{m.indicators.join(' · ')||m.title}</h3><p>{[active.length===1&&keys.length?active[0].name:'',unit].filter(Boolean).join(' · ')}</p></div>
  {!values.length?<p className="ds-empty">Không có giá trị số để hiển thị.</p>:duplicate?<p className="ds-empty">Nhiều quan sát trùng danh mục. Thu hẹp bộ lọc để vẽ biểu đồ.</p>:<ChartView option={option} height={kind==='bar'?Math.min(740,Math.max(360,cats.length*32+110)):430}/>}
  <div className="m1-chart-source"><span>{m.source}</span><span>{cats.length} {time?'kỳ':'nhóm'}</span></div>
 </div>
}
