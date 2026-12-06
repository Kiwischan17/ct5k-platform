import {useState} from 'react';
import SelectableTable from '../../shared/components/SelectableTable';
import {Glyph,PageNav} from '../../shared/components/ui';
import {fmt,exportCSV} from './engine';
import {ChartView} from './charts';
import type {outlierRows} from './profiling';
export type OutlierResult=ReturnType<typeof outlierRows>;
export const outlierThresholdFor=(method:string)=>method==='z'?3:1.5;
export function OutlierControls({method,onMethod}:{method:string;onMethod:(v:string)=>void}){
 return <div className="m2-form-row m2-outlier-controls"><label className="m2-label">Phương pháp<select value={method} onChange={e=>onMethod(e.target.value)}><option value="iqr">IQR (1,5 × IQR)</option><option value="z">Z-score (|z| &gt; 3)</option></select></label></div>;
}
export function outlierSummary(a:OutlierResult,method:string,threshold:number):[string,number|string|null][]{
 return [['Phương pháp',method==='z'?'Z-score':'IQR'],['Ngưỡng hệ số',threshold],['Quan sát hợp lệ',a.n],['Ngoại lai',a.lower===null?null:a.rows.length],['Tỷ lệ ngoại lai (%)',a.rate],...(method==='iqr'?[['Q1',a.q1],['Q2 (trung vị)',a.median],['Q3',a.q3],['IQR',a.iqr]] as [string,number|null][]:[['Trung bình',a.mean],['Độ lệch chuẩn mẫu',a.sd]] as [string,number|null][]),['Ngưỡng dưới',a.lower],['Ngưỡng trên',a.upper]];
}
export function outlierChart(a:OutlierResult,label:string,method:string):Parameters<typeof ChartView>[0]['option']|undefined{
 if(a.lower===null||a.upper===null)return;
 if(method==='iqr'&&a.whiskers)return {tooltip:{trigger:'item'},grid:{left:60,right:30,top:20,bottom:40,containLabel:true},xAxis:{type:'category',data:[label]},yAxis:{type:'value',scale:true},series:[{name:'Biểu đồ hộp',type:'boxplot',boxWidth:['20%','65%'],data:[a.whiskers],itemStyle:{color:'#e7f0fa',borderColor:'#005a9c',borderWidth:2}},{name:'Ngoại lai',type:'scatter',data:a.rows.map(x=>[0,x.value]),symbolSize:8,itemStyle:{color:'#b86a32'}}]};
 return {tooltip:{trigger:'item'},grid:{containLabel:true},xAxis:{type:'value',name:'Dòng'},yAxis:{type:'value',name:'Giá trị',scale:true},series:[{name:'Ngoại lai',type:'scatter',data:a.rows.map(x=>[x.row,x.value]),itemStyle:{color:'#b86a32'},markLine:{silent:true,symbol:'none',data:[{name:'Ngưỡng dưới',yAxis:a.lower},{name:'Ngưỡng trên',yAxis:a.upper}]}}]};
}
export function OutlierSummary({result,method,threshold}:{result:OutlierResult;method:string;threshold:number}){
 return <div className="m2-outlier-summary">{result.reason?<p className="m2-muted">{result.reason}</p>:<><div className="m2-prof-mini">{outlierSummary(result,method,threshold).slice(2).map(([label,v])=><div key={label}><small>{label}</small><strong>{v===null?'—':typeof v==='number'?fmt(v):v}</strong></div>)}</div><p className="m2-muted"><Glyph name="info"/> Ngoại lai là dấu hiệu cần xem xét, không mặc nhiên là lỗi dữ liệu.</p></>}</div>;
}

export function OutlierTable({result,showExport=true}:{result:OutlierResult;showExport?:boolean}){
 const [page,P]=useState(1),[size,S]=useState(20);
 const pages=Math.max(1,Math.ceil(result.rows.length/size)),current=Math.min(page,pages),offset=(current-1)*size;
 return <section className="m2-outlier-table" aria-label="Danh sách giá trị ngoại lai">
 <div className="m2-outlier-table-head"><h3>Danh sách giá trị ngoại lai</h3><span className="m2-muted">{fmt(result.rows.length)} quan sát</span>{showExport&&<button type="button" className="m2-outlier-export" aria-label="Xuất danh sách ngoại lai CSV" onClick={()=>exportCSV('ct5k-ngoai-lai',['Dòng','Giá trị','Z-score','Vị trí'],result.rows.map(r=>[r.row,r.value,r.z,r.side]))}><Glyph name="download"/> CSV</button>}</div>
 <SelectableTable className="m2-table-scroll" label="Bảng giá trị ngoại lai"><table className="m2-table"><thead><tr><th scope="col">Dòng</th><th scope="col" className="m2-num">Giá trị</th><th scope="col" className="m2-num">Z-score</th><th scope="col">Vị trí</th></tr></thead><tbody>{result.rows.slice(offset,offset+size).map(r=><tr key={r.row}><td data-copy-value={String(r.row)}>{r.row}</td><td className="m2-num" data-copy-value={String(r.value)} title={String(r.value)}>{fmt(r.value)}</td><td className="m2-num" data-copy-value={r.z==null?'':String(r.z)}>{fmt(r.z)}</td><td>{r.side}</td></tr>)}</tbody></table>{!result.rows.length&&<p className="m2-empty-small">Không phát hiện giá trị ngoại lai.</p>}</SelectableTable>
 {result.rows.length>0&&<div className="m2-outlier-table-footer"><span>{fmt(offset+1)}–{fmt(Math.min(offset+size,result.rows.length))} / {fmt(result.rows.length)}</span><label>Số dòng <select aria-label="Số dòng ngoại lai mỗi trang" value={size} onChange={e=>{S(Number(e.target.value));P(1)}}>{[10,20,50,100].map(n=><option key={n} value={n}>{n}</option>)}</select></label><PageNav page={current} pages={pages} onChange={P} label="Trang ngoại lai"/></div>}
 </section>
}
