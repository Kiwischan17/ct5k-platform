import {Glyph} from '../../shared/components/ui';
import {fmt} from './engine';
import {ChartView} from './charts';
import type {outlierRows} from './profiling';
export type OutlierResult=ReturnType<typeof outlierRows>;
export function OutlierControls({method,threshold,onMethod,onThreshold}:{method:string;threshold:number;onMethod:(v:string)=>void;onThreshold:(v:number)=>void}){
 return <div className="m2-form-row m2-outlier-controls"><label className="m2-label">Phương pháp<select value={method} onChange={e=>onMethod(e.target.value)}><option value="iqr">Khoảng tứ phân vị (IQR)</option><option value="z">Z-score</option></select></label><label className="m2-label">{method==='z'?'Ngưỡng |Z|':'Hệ số IQR'}<input type="number" min=".1" step=".1" value={Number.isFinite(threshold)?threshold:''} onChange={e=>onThreshold(e.target.valueAsNumber)}/></label></div>;
}
export function outlierSummary(a:OutlierResult,method:string,threshold:number):[string,number|string|null][]{
 return [['Phương pháp',method==='z'?'Z-score':'IQR'],['Ngưỡng hệ số',threshold],['Quan sát hợp lệ',a.n],['Ngoại lai',a.lower===null?null:a.rows.length],['Tỷ lệ ngoại lai (%)',a.rate],...(method==='iqr'?[['Q1',a.q1],['Q2 (trung vị)',a.median],['Q3',a.q3],['IQR',a.iqr]] as [string,number|null][]:[['Trung bình',a.mean],['Độ lệch chuẩn mẫu',a.sd]] as [string,number|null][]),['Ngưỡng dưới',a.lower],['Ngưỡng trên',a.upper]];
}
export function outlierChart(a:OutlierResult,label:string,method:string):Parameters<typeof ChartView>[0]['option']|undefined{
 if(a.lower===null||a.upper===null)return;
 if(method==='iqr'&&a.whiskers)return {tooltip:{trigger:'item'},grid:{left:60,right:30,top:20,bottom:40,containLabel:true},xAxis:{type:'category',data:[label]},yAxis:{type:'value',scale:true},series:[{name:'Biểu đồ hộp',type:'boxplot',data:[a.whiskers],itemStyle:{color:'#e7f0fa',borderColor:'#005a9c'}},{name:'Ngoại lai',type:'scatter',data:a.rows.map(x=>[0,x.value]),symbolSize:8,itemStyle:{color:'#b86a32'}}]};
 return {tooltip:{trigger:'item'},grid:{containLabel:true},xAxis:{type:'value',name:'Dòng'},yAxis:{type:'value',name:'Giá trị',scale:true},series:[{name:'Ngoại lai',type:'scatter',data:a.rows.map(x=>[x.row,x.value]),itemStyle:{color:'#b86a32'},markLine:{silent:true,symbol:'none',data:[{name:'Ngưỡng dưới',yAxis:a.lower},{name:'Ngưỡng trên',yAxis:a.upper}]}}]};
}
export function OutlierSummary({result,method,threshold}:{result:OutlierResult;method:string;threshold:number}){
 return <div className="m2-outlier-summary">{result.reason?<p className="m2-muted">{result.reason}</p>:<><div className="m2-prof-mini">{outlierSummary(result,method,threshold).slice(2).map(([label,v])=><div key={label}><small>{label}</small><strong>{v===null?'—':typeof v==='number'?fmt(v):v}</strong></div>)}</div><p className="m2-muted"><Glyph name="info"/> Ngoại lai là dấu hiệu cần xem xét, không mặc nhiên là lỗi dữ liệu.</p></>}</div>;
}
