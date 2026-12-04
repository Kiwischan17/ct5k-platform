// Pure, dependency-free annual-series calculations. No model-generated values.
export function annualMetrics(points, baseline=null){
 const rows=points.map(p=>({...p})).sort((a,b)=>a.year-b.year);
 if(!rows.length||rows.some((p,i)=>!Number.isInteger(p.year)||!Number.isFinite(p.value)||(i>0&&p.year===rows[i-1].year)))return null;
 const series=rows.map((p,i)=>{const prev=i?rows[i-1]:baseline;return {...p,yoy:prev&&prev.year===p.year-1&&prev.value>0?100*(p.value/prev.value-1):null}});
 const first=series[0],last=series.at(-1),years=last.year-first.year;
 const rates=series.slice(1).map(p=>p.yoy).filter(v=>v!==null);
 const mean=rates.length?rates.reduce((a,b)=>a+b,0)/rates.length:null;
 return {series,cagr:years>0&&first.value>0&&last.value>=0?100*((last.value/first.value)**(1/years)-1):null,delta:last.value-first.value,mean,volatility:rates.length>1?Math.sqrt(rates.reduce((a,b)=>a+(b-mean)**2,0)/(rates.length-1)):null,peak:series.reduce((a,b)=>a.value>=b.value?a:b),trough:series.reduce((a,b)=>a.value<=b.value?a:b)};
}
