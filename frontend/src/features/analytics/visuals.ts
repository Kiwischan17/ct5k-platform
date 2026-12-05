import type {EChartsOption} from 'echarts';
import type {ReportTableSelection,ReportFilter} from './reportTableFilters';
import type {ReportComposition} from './reportComposition';
import type {ReportPosition} from './reportLayout';
import {chartOption,initialChart,palette,type ChartConfig} from './charts';
import {aggregate,groupLabel,fmt,isMeasure,isNumericPredictor,missing,numeric,periodIndex,type Frame,type Field} from './engine';

export const visualGroups=[
 ['So sánh', [['bar','bar_chart','Cột đơn'],['groupbar','bar_chart_4_bars','Cột nhóm'],['stackbar','stacked_bar_chart','Cột chồng'],['percentbar','stacked_bar_chart','Cột 100%'],['horizontal','align_horizontal_left','Thanh ngang'],['grouph','align_horizontal_left','Thanh nhóm'],['stackh','stacked_bar_chart','Thanh chồng'],['percenth','stacked_bar_chart','Thanh 100%']]],
 ['Xu hướng', [['line','show_chart','Đường'],['area','area_chart','Miền'],['stackarea','stacked_line_chart','Miền chồng'],['combo','monitoring','Cột kết hợp đường'],['waterfall','waterfall_chart','Thác nước'],['candle','candlestick_chart','Nến OHLC']]],
 ['Cơ cấu', [['pie','pie_chart','Tròn'],['donut','donut_large','Vành khuyên'],['treemap','view_quilt','Treemap'],['sunburst','donut_small','Sunburst'],['funnel','filter_alt','Phễu']]],
 ['Thống kê', [['scatter','scatter_plot','Phân tán'],['bubble','bubble_chart','Bong bóng'],['histogram','equalizer','Histogram'],['boxplot','candlestick_chart','Boxplot'],['heatmap','grid_on','Heatmap'],['radar','radar','Radar']]],
 ['Báo cáo', [['kpi','pin','Thẻ chỉ tiêu'],['table','table_view','Bảng'],['matrix','table_chart','Ma trận']]]
] as const;
export const visualTypes:ReadonlyArray<readonly [string,string,string]>=visualGroups.flatMap<readonly [string,string,string]>(([,items])=>[...items]);
export type VisualConfig=ChartConfig&{y2:string;size:string;close:string;low:string;high:string;order:string;filterKey:string;filterValue:string;selectedGroups?:string[]};
export type VisualObject={id:string;frame:Frame;config:VisualConfig;width:number;height:number;versionId?:string;versionLabel?:string;origin?:'preview'|'profile'|'clean'|'stats'|'viz';methodNote?:string;reportChart?:EChartsOption;reportSlot?:number;reportKind?:'text'|'divider';reportText?:string;reportTable?:ReportTableSelection;reportComposition?:ReportComposition;reportPosition?:ReportPosition;reportView?:VisualConfig;reportViewFilters?:ReportFilter[];reportStyle?:{decimals?:number;prefix?:string;suffix?:string;align?:'left'|'center'|'right';fontSize?:number;color?:string;background?:string;showTitle?:boolean;showSource?:boolean;striped?:boolean;pageSize?:number}};
export type VisualResult={kind:'error';message:string}|{kind:'chart';option:EChartsOption}|{kind:'table';headers:string[];rows:unknown[][]}|{kind:'metric';value:number|null};
export const visualMethods=[['none','Không tổng hợp'],['sum','Tổng'],['mean','Trung bình'],['median','Trung vị'],['count','Đếm giá trị số'],['min','Nhỏ nhất'],['max','Lớn nhất']] as const;
export const nameOf=(f:Frame,k:string)=>f.fields.find(c=>c.key===k)?.label??k;
const fail=(message:string):VisualResult=>({kind:'error',message});
const chart=(option:unknown):VisualResult=>({kind:'chart',option:option as EChartsOption});
const typeName=(t:string)=>visualTypes.find(v=>v[0]===t)?.[2]??'Biểu đồ';
const inferredPeriod=(c:Field,f:Frame)=>{if(c.analysisRole&&c.analysisRole!=='time')return false;const label=c.label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase().trim();if(!/^(nam|year|thang|month|quy|quarter|ngay|date|ky|period|time|thoi gian)$/.test(label))return false;const values=f.rows.map(r=>r[c.key]).filter(v=>!missing(v));if(!values.length)return false;const periods=values.map(periodIndex);return periods.every(Boolean)&&new Set(periods.map(p=>p?.kind)).size===1};
const ordered=(c:Field|undefined,f:Frame)=>!!c&&(c.role==='time'||c.analysisRole==='time'||['date','period'].includes(c.semanticType??'')||isMeasure(c)||inferredPeriod(c,f));
export function defaultVisual(f:Frame):VisualConfig{
 const t=f.fields.find(c=>ordered(c,f)&&!isMeasure(c)),y=f.fields.find(isMeasure);
 return {...initialChart,type:t?'line':'horizontal',x:t?.key??f.fields.find(c=>c.key!==y?.key)?.key??'',y:y?.key??'',legend:true,y2:'',size:'',close:'',low:'',high:'',order:'data',filterKey:'',filterValue:''};
}
export function newVisual(f:Frame,type?:string):VisualObject{
 let config=defaultVisual(f);if(type)config=changeVisualType(f,config,type);
 return {id:crypto.randomUUID(),frame:f,config,width:6,height:330};
}
export const isParts=(t:string)=>['pie','donut','treemap','sunburst','funnel'].includes(t);
export const needsGroup=(t:string)=>['groupbar','stackbar','percentbar','grouph','stackh','percenth','stackarea','sunburst','heatmap','matrix'].includes(t);
export const usesX=(t:string)=>!['histogram','boxplot','kpi','table'].includes(t);
export const usesY=(t:string)=>t!=='table';
export const usesMethod=(t:string)=>!['table','histogram','boxplot','scatter','bubble','candle'].includes(t);
export const usesGroup=(t:string)=>!['pie','donut','funnel','histogram','kpi','table','candle','waterfall','combo'].includes(t);
export function changeVisualType(f:Frame,c:VisualConfig,type:string):VisualConfig{
 const next={...c,type,selectedGroups:usesGroup(type)?c.selectedGroups:undefined};
 if(!usesGroup(type))next.group='';
 if(['scatter','bubble'].includes(type)&&(!f.fields.some(x=>x.key===next.x&&isNumericPredictor(x,f))||next.x===next.y))next.x=f.fields.find(x=>isNumericPredictor(x,f)&&x.key!==next.y)?.key??'';
 if(!usesX(type))next.x='';
 else if(!next.x)next.x=defaultVisual(f).x;
 if(type==='candle')next.method='none';
 return next;
}
export function filteredFrame(f:Frame,c:VisualConfig):Frame{
 const filter=!!c.filterKey&&c.filterValue!=='',select=usesGroup(c.type)&&!!c.group&&c.selectedGroups!==undefined;if(!filter&&!select)return f;const groups=new Set(c.selectedGroups??[]);return {...f,rows:f.rows.filter(r=>(!filter||String(r[c.filterKey]??'')===c.filterValue)&&(!select||groups.has(groupLabel(r[c.group]))))};
}
export function visualTitle(f:Frame,c:VisualConfig){
 if(c.title.trim())return c.title.trim();
 if(c.type==='table')return f.name;
 const method=usesMethod(c.type)&&c.method!=='none'?visualMethods.find(m=>m[0]===c.method)?.[1]??'':'';
 return [method,nameOf(f,c.y)||typeName(c.type)].filter(Boolean).join(' ')+(usesX(c.type)&&c.x?' theo '+nameOf(f,c.x):'');
}
function sortedCats(a:string[],c:VisualConfig){
 const list=[...new Set(a)];
 if(c.order==='asc'||c.order==='desc'||['line','area','stackarea','combo','candle','waterfall'].includes(c.type)&&c.order==='data'&&c.type!=='waterfall'){
  list.sort((x,y)=>{const nx=Number(x),ny=Number(y);return Number.isFinite(nx)&&Number.isFinite(ny)?nx-ny:x.localeCompare(y,'vi',{numeric:true})});if(c.order==='desc')list.reverse();
 }return list;
}
const compact=(n:number)=>new Intl.NumberFormat('vi-VN',{notation:'compact',maximumFractionDigits:2}).format(n);
const finite=(v:number|null)=>v!==null&&Number.isFinite(v);
export function buildVisual(frame:Frame,c:VisualConfig):VisualResult{
 const f=filteredFrame(frame,c),t=c.type,fields=f.fields,numbers=fields.filter(isMeasure);
 const exists=(key:string)=>fields.some(x=>x.key===key),num=(key:string)=>numbers.some(x=>x.key===key);
 if(!visualTypes.some(v=>v[0]===t))return fail('Loại đối tượng chưa được hỗ trợ.');
 if(!f.rows.length)return fail('Không có dữ liệu phù hợp.');
 if(t==='table')return {kind:'table',headers:fields.map(x=>x.label),rows:f.rows.map(r=>fields.map(x=>r[x.key]!=null&&(x.role==='time'||['time','identifier','base'].includes(x.analysisRole??''))?String(r[x.key]):r[x.key]))};
 if(!num(c.y))return fail('Chọn biến định lượng.');
 if(usesX(t)&&!exists(c.x))return fail('Chọn trường dữ liệu cho danh mục hoặc trục X.');
 if(needsGroup(t)&&(!exists(c.group)||c.group===c.x||c.group===c.y))return fail('Chọn trường phân nhóm hoặc chiều thứ hai khác với các trường đã chọn.');
 if(usesGroup(t)&&c.group&&(!exists(c.group)||c.group===c.x||c.group===c.y))return fail('Chọn trường phân nhóm khác với trường trục và giá trị.');
 if(['line','area','stackarea','combo','candle'].includes(t)&&!ordered(fields.find(x=>x.key===c.x),f))return fail('Chọn biến thời gian hoặc biến số có thứ tự.');
 const values=f.rows.map(r=>numeric(r[c.y])).filter((v):v is number=>v!==null);
 if(!values.length)return fail('Không có giá trị số hợp lệ.');
 const base={animationDuration:200,color:[c.color,...palette.filter(x=>x!==c.color),...['#E07A35','#2D9CDB','#7A5195','#B54764','#397D54','#CC9B23','#5B6F8C','#C46C9A','#2B8F9E','#805B45','#7B9E2C','#C4514A','#5271C4','#3B7C85','#A56B9D','#9A873B'].filter(x=>x!==c.color)],tooltip:{trigger:'axis',confine:true},legend:{show:c.legend&&!!c.group,bottom:0,type:'scroll'},grid:{left:18,right:24,top:35,bottom:45,containLabel:true},textStyle:{fontFamily:'Roboto, sans-serif'}};
 if(t==='kpi'){if(c.method==='none'&&values.length!==1)return fail('Chọn phép tổng hợp cho thẻ chỉ tiêu.');const value=c.method==='none'?values[0]:aggregate(values,c.method);return finite(value)?{kind:'metric',value}:fail('Không tính được chỉ tiêu hữu hạn.')}
 if(['histogram','boxplot'].includes(t)){if(t==='boxplot'&&c.group&&new Set(f.rows.map(r=>r[c.group])).size>60)return fail('Tối đa 60 nhóm cho biểu đồ hộp.');return chart({...chartOption(f,{...c,title:''}),toolbox:{show:false}})}
 if(['scatter','bubble'].includes(t)){
  if(!fields.some(x=>x.key===c.x&&isNumericPredictor(x,f))||c.x===c.y)return fail('Chọn hai biến số khác nhau.');
  if(t==='bubble'&&(!num(c.size)||c.size===c.x||c.size===c.y))return fail('Chọn biến kích thước thứ ba.');
  if(t==='bubble'&&f.rows.some(r=>{const v=numeric(r[c.size]);return v!==null&&v<0}))return fail('Kích thước bong bóng phải không âm.');
  const sets=new Map<string,number[][]>();let max=0;
  for(const r of f.rows){const x=numeric(r[c.x]),y=numeric(r[c.y]),z=t==='bubble'?numeric(r[c.size]):1;if(x===null||y===null||z===null)continue;const g=c.group?groupLabel(r[c.group]):'Toàn bộ';if(!sets.has(g))sets.set(g,[]);sets.get(g)!.push([x,y,z]);max=Math.max(max,z)}
  if(!sets.size||t==='bubble'&&!max)return fail('Không có bộ giá trị hợp lệ để vẽ.');
  if(sets.size>20)return fail('Tối đa 20 nhóm.');
  return chart({...base,tooltip:{trigger:'item',confine:true},xAxis:{type:'value',name:c.xTitle||nameOf(f,c.x)},yAxis:{type:'value',name:c.yTitle||nameOf(f,c.y)},series:[...sets].map(([name,data])=>({name,type:'scatter',data,symbolSize:t==='bubble'?(v:number[])=>40*Math.sqrt(v[2]/max):7,label:{show:c.labels,formatter:(p:{value:number[]})=>fmt(p.value[1])}}))});
 }
 if(t==='candle'){
  const ks=[c.y,c.close,c.low,c.high];if(ks.some(k=>!num(k))||new Set(ks).size!==4)return fail('Chọn bốn biến giá mở cửa, đóng cửa, thấp nhất, cao nhất khác nhau.');
  const map=new Map<string,number[]>();for(const r of f.rows){if(missing(r[c.x]))return fail('Kỳ OHLC không được thiếu.');const k=String(r[c.x]),v=ks.map(k=>numeric(r[k]));if(v.some(x=>x===null))return fail('Có dòng OHLC thiếu hoặc sai kiểu.');const [o,cl,l,h]=v as number[];if(l>Math.min(o,cl)||h<Math.max(o,cl)||l>h)return fail('Vi phạm quan hệ giá thấp nhất, cao nhất, mở và đóng cửa.');if(map.has(k))return fail('Mỗi kỳ OHLC chỉ được có một dòng; hãy lọc theo mã tài sản.');map.set(k,[o,cl,l,h])}
  if(map.size>5000)return fail('Tối đa 5.000 kỳ OHLC; hãy lọc dữ liệu.');
  const cats=sortedCats([...map.keys()],c);return chart({...base,xAxis:{type:'category',data:cats},yAxis:{type:'value',scale:true,name:c.yTitle||'Giá'},dataZoom:[{type:'inside',zoomOnMouseWheel:false,moveOnMouseWheel:false,preventDefaultMouseMove:false},{type:'slider',bottom:2}],series:[{type:'candlestick',data:cats.map(k=>map.get(k)),itemStyle:{color:'#148B86',color0:'#C45858',borderColor:'#148B86',borderColor0:'#C45858'}}]});
 }
 const cats=sortedCats(f.rows.map(r=>groupLabel(r[c.x])),c);
 const gs=usesGroup(t)&&c.group?[...new Set(f.rows.map(r=>groupLabel(r[c.group])))]:['Toàn bộ'];
 if(cats.length> (t==='matrix'||t==='heatmap'?100:250))return fail('Quá nhiều danh mục. Hãy lọc dữ liệu.');
 const groupLimit=['line','area','stackarea'].includes(t)?60:t==='matrix'||t==='heatmap'?50:20;if(gs.length>groupLimit)return fail('Có '+gs.length+' nhóm; tối đa '+groupLimit+'. Chọn nhóm cần hiển thị trong phần Chuỗi / phân nhóm.');
 if(t==='combo'&&(!num(c.y2)||c.y2===c.y))return fail('Chọn biến cho đường khác biến cho cột.');
 const index=new Map<string,number[]>(),second=new Map<string,number[]>();
 for(const r of f.rows){const k=JSON.stringify([groupLabel(r[c.x]),usesGroup(t)&&c.group?groupLabel(r[c.group]):'Toàn bộ']);const n=numeric(r[c.y]);if(!index.has(k))index.set(k,[]);if(n!==null)index.get(k)!.push(n);if(t==='combo'){const n2=numeric(r[c.y2]);if(!second.has(k))second.set(k,[]);if(n2!==null)second.get(k)!.push(n2)}}
 const reduce=(a:number[])=>c.method==='none'?(a.length===1?a[0]:null):a.length?aggregate(a,c.method):null;
 if(c.method==='none'&&[...index.values(),...second.values()].some(a=>a.length>1))return fail(c.group?'Có nhiều giá trị cho cùng một tổ hợp trục X và nhóm. Lọc thêm hoặc chọn phép tổng hợp phù hợp.':'Có nhiều giá trị trên mỗi điểm trục X. Chọn Chuỗi / phân nhóm (ví dụ Ngành kinh tế) hoặc phép tổng hợp phù hợp.');
 let series=gs.map(name=>({name,values:cats.map(x=>reduce(index.get(JSON.stringify([x,name]))??[]))}));
 const all=series.flatMap(s=>s.values).filter((v):v is number=>v!==null);
 if(!all.length||all.some(x=>!Number.isFinite(x)))return fail('Không có kết quả tổng hợp hữu hạn.');
 if(t==='matrix')return {kind:'table',headers:[nameOf(f,c.x),...gs],rows:cats.map((x,i)=>[x,...series.map(s=>s.values[i])])};
 if(t==='heatmap'){
  const data=series.flatMap((s,j)=>s.values.flatMap((v,i)=>v===null?[]:[[i,j,v]]));return chart({...base,legend:{show:false},grid:{left:10,right:20,top:20,bottom:65,containLabel:true},tooltip:{trigger:'item',confine:true},xAxis:{type:'category',data:cats,axisLabel:{hideOverlap:true,width:90,overflow:'truncate'}},yAxis:{type:'category',data:gs,axisLabel:{width:110,overflow:'truncate'}},visualMap:{min:Math.min(...all),max:Math.max(...all),orient:'horizontal',left:'center',bottom:0,inRange:{color:['#E7F0FA',c.color]}},series:[{type:'heatmap',data,label:{show:c.labels,formatter:(p:{value:number[]})=>fmt(p.value[2])}}]});
 }
 if(isParts(t)){
  if(all.some(x=>x<0)||!all.some(x=>x>0))return fail('Biểu đồ cơ cấu cần giá trị không âm và ít nhất một giá trị dương.');
  const data=cats.flatMap((name,i)=>{const value=series[0].values[i];return value!==null&&value>0?[{name,value}]:[]});
  if(['treemap','sunburst'].includes(t)){
   const tree=c.group?series.map(s=>({name:s.name,children:cats.flatMap((name,i)=>{const value=s.values[i];return value!==null&&value>0?[{name,value}]:[]})})).filter(s=>s.children.length):data;
   return chart({...base,legend:{show:false},tooltip:{trigger:'item',confine:true},series:[{type:t,data:tree,...(t==='treemap'?{roam:false,breadcrumb:{show:false},label:{show:true}}:{radius:[0,'90%'],label:{show:c.labels}})}]});
  }
  if(t==='funnel')return chart({...base,legend:{show:false},tooltip:{trigger:'item',confine:true},series:[{type:'funnel',sort:'none',data,label:{show:true,formatter:c.labels?'{b}: {c}':'{b}'}}]});
  return chart({...base,legend:{show:c.legend,bottom:0,type:'scroll'},tooltip:{trigger:'item',confine:true},series:[{type:'pie',radius:t==='donut'?['38%','68%']:'68%',center:['50%','46%'],data,label:{show:c.labels,formatter:'{b}: {d}%'}}]});
 }
 if(t==='radar'){if(cats.length<3||cats.length>16||all.some(v=>v<0)||series.some(s=>s.values.some(v=>v===null)))return fail('Radar cần 3–16 tiêu chí cùng thang đo, giá trị không âm và đầy đủ.');const max=Math.max(1,...all);return chart({...base,tooltip:{trigger:'item'},radar:{indicator:cats.map(name=>({name,max}))},series:[{type:'radar',data:series.map(s=>({name:s.name,value:s.values}))}]});}
 if(t==='waterfall'){
  if(series[0].values.some(v=>v===null))return fail('Thác nước cần giá trị biến động đầy đủ ở mỗi bước.');
  let running=0;const data=series[0].values.map((v,i)=>{const start=running;running+=v!;return [i,start,running,v!]});if(!Number.isFinite(running)||data.some(v=>!Number.isFinite(v[2])))return fail('Tổng lũy kế vượt phạm vi tính toán.');
  return chart({...base,legend:{show:false},tooltip:{trigger:'item',confine:true,renderMode:'richText',formatter:(p:{value:number[]})=>cats[p.value[0]]+': '+fmt(p.value[3])+' | Lũy kế: '+fmt(p.value[2])},xAxis:{type:'category',data:cats,axisLabel:{width:90,overflow:'truncate',hideOverlap:true}},yAxis:{type:'value',name:c.yTitle||nameOf(f,c.y)},series:[{type:'custom',data,encode:{x:0,y:[1,2]},renderItem:(_params:unknown,api:any)=>{const a=api.coord([api.value(0),api.value(1)]),b=api.coord([api.value(0),api.value(2)]),w=api.size([1,0])[0]*.64;return {type:'rect',shape:{x:a[0]-w/2,y:Math.min(a[1],b[1]),width:w,height:Math.abs(a[1]-b[1])},style:{fill:api.value(3)>=0?c.color:'#C45858'}}}}]});
 }
 const horizontal=['horizontal','grouph','stackh','percenth'].includes(t),percent=['percentbar','percenth'].includes(t),stack=['stackbar','stackh','percentbar','percenth','stackarea'].includes(t),line=['line','area','stackarea'].includes(t);
 if(percent){if(all.some(x=>x<0))return fail('Biểu đồ 100% không hỗ trợ giá trị âm.');const totals=cats.map((_,i)=>series.reduce((n,s)=>n+(s.values[i]??0),0));if(totals.some(v=>!Number.isFinite(v)))return fail('Tổng nhóm vượt phạm vi tính toán.');if(!totals.some(v=>v>0))return fail('Không có tổng nhóm dương để tính tỷ trọng.');series=series.map(s=>({...s,values:s.values.map((v,i)=>v===null||!totals[i]?null:100*v/totals[i])}));}
 const category={type:'category',data:cats,inverse:horizontal,axisLabel:{hideOverlap:true,width:horizontal?170:95,overflow:'truncate'},name:horizontal?c.yTitle:c.xTitle};
 const valueAxis={type:'value',name:horizontal?c.xTitle:c.yTitle,max:percent?100:undefined,axisLabel:{formatter:percent?(v:number)=>fmt(v)+'%':compact}};
 const zoom=cats.length>(horizontal?12:20);
 const entries=series.map((s,i)=>({name:s.name,type:line?'line':'bar',connectNulls:false,lineStyle:line?{type:(['solid','dashed','dotted'] as const)[Math.floor(i/23)%3]}:undefined,stack:stack?'total':undefined,areaStyle:['area','stackarea'].includes(t)?{opacity:.45}:undefined,showSymbol:cats.length<40,barMaxWidth:40,data:s.values,label:{show:c.labels,position:horizontal?'right':'top'}}));
 if(t==='combo'){
  const other=cats.map(x=>reduce(second.get(JSON.stringify([x,'Toàn bộ']))??[]));
  if(!other.some(finite)||other.some(v=>v!==null&&!Number.isFinite(v)))return fail('Không có giá trị hợp lệ cho đường.');
  return chart({...base,legend:{show:c.legend,bottom:0},xAxis:category,yAxis:[{...valueAxis,name:c.yTitle||nameOf(f,c.y)},{type:'value',name:nameOf(f,c.y2),axisLabel:{formatter:compact}}],series:[{name:nameOf(f,c.y),type:'bar',data:series[0].values,barMaxWidth:40,label:{show:c.labels}},{name:nameOf(f,c.y2),type:'line',yAxisIndex:1,data:other,label:{show:c.labels}}]});
 }
 return chart({...base,grid:{left:10,right:zoom&&horizontal?45:25,top:30,bottom:c.legend&&c.group?45:24,containLabel:true},xAxis:horizontal?valueAxis:category,yAxis:horizontal?category:valueAxis,tooltip:{trigger:'axis',confine:true,axisPointer:{type:line?'line':'shadow'}},dataZoom:zoom?[{type:'inside',zoomOnMouseWheel:false,moveOnMouseWheel:false,preventDefaultMouseMove:false,...(horizontal?{yAxisIndex:0}:{xAxisIndex:0}),end:100*(horizontal?12:20)/cats.length},{type:'slider',...(horizontal?{yAxisIndex:0,orient:'vertical',right:5}:{xAxisIndex:0,bottom:0}),end:100*(horizontal?12:20)/cats.length}]:undefined,series:entries});
}
