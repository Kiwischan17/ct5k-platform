import {numeric,missing,stats,type Frame} from './engine';
import type {Observation} from '../datasets/dataSource';

const finite=(x:number)=>Number.isFinite(x)?x:null;
export function describe(rows:Observation[],key:string){
 const a=rows.map(r=>numeric(r[key])).filter((x):x is number=>x!==null),s=stats(a);
 const n=a.length,mean=s.mean,sd=s.sd;
 const m2=mean===null?0:a.reduce((t,x)=>t+(x-mean)**2,0)/n;
 const m3=m2>0?a.reduce((t,x)=>t+(x-mean!)**3,0)/n:0;
 const m4=m2>0?a.reduce((t,x)=>t+(x-mean!)**4,0)/n:0;
 const iqr=s.q1!==null&&s.q3!==null?s.q3-s.q1:null;
 return {...s,sum:n?s.sum:null,total:rows.length,missing:rows.filter(r=>missing(r[key])).length,invalid:rows.filter(r=>!missing(r[key])&&numeric(r[key])===null).length,
  range:s.max!==null&&s.min!==null?s.max-s.min:null,iqr,
  cv:mean!==null&&mean>0&&s.min!==null&&s.min>=0&&sd!==null?finite(100*sd/mean):null,
  skew:n>2&&m2>0?finite(Math.sqrt(n*(n-1))/(n-2)*m3/m2**1.5):null,
  kurtosis:n>3&&m2>0?finite((n-1)/((n-2)*(n-3))*((n+1)*(m4/m2**2-3)+6)):null,
  outliers:iqr===null?null:a.filter(x=>x<s.q1!-1.5*iqr||x>s.q3!+1.5*iqr).length};
}
export function category(v:Observation[string]|undefined){return missing(v)?'':JSON.stringify(v)}
export function categoryLabel(k:string){return k===''?'(Thiếu)':String(JSON.parse(k))}
export function frequency(f:Frame,key:string){
 const counts=new Map<string,number>();for(const r of f.rows){const k=category(r[key]);counts.set(k,(counts.get(k)??0)+1)}
 return [...counts].sort(([a,na],[b,nb])=>nb-na||a.localeCompare(b,'vi')).map(([k,n])=>({label:categoryLabel(k),n,pct:f.rows.length?100*n/f.rows.length:null}));
}
export function crossTab(f:Frame,x:string,y:string){
 const xs=[...new Set(f.rows.map(r=>category(r[x])))],ys=[...new Set(f.rows.map(r=>category(r[y])))];
 if(xs.length>100||ys.length>50)throw Error('Bảng chéo tối đa 100 nhóm hàng và 50 nhóm cột. Hãy chọn biến ít danh mục hơn.');
 const ix=new Map(xs.map((k,i)=>[k,i])),iy=new Map(ys.map((k,i)=>[k,i]));
 const matrix=xs.map(()=>ys.map(()=>0));for(const r of f.rows)matrix[ix.get(category(r[x]))!][iy.get(category(r[y]))!]++;
 return {headers:['Nhóm',...ys.map(categoryLabel),'Tổng'],rows:[...matrix.map((row,i)=>[categoryLabel(xs[i]),...row,row.reduce((a,b)=>a+b,0)]),['Tổng',...ys.map((_,j)=>matrix.reduce((a,r)=>a+r[j],0)),f.rows.length]]};
}
function ranks(a:number[]){const sorted=a.map((v,i)=>({v,i})).sort((a,b)=>a.v-b.v),out=Array(a.length).fill(0) as number[];for(let i=0;i<sorted.length;){let j=i+1;while(j<sorted.length&&sorted[j].v===sorted[i].v)j++;for(let k=i;k<j;k++)out[sorted[k].i]=(i+1+j)/2;i=j}return out}
export function association(rows:Observation[],x:string,y:string,method:'pearson'|'spearman'|'covariance'){
 const pairs: [number,number][]=[];for(const r of rows){const a=numeric(r[x]),b=numeric(r[y]);if(a!==null&&b!==null)pairs.push([a,b])}
 const n=pairs.length;if(n<2)return {n,value:null};
 let a=pairs.map(p=>p[0]),b=pairs.map(p=>p[1]);if(method==='spearman'){a=ranks(a);b=ranks(b)}
 const ma=a.reduce((t,v)=>t+v,0)/n,mb=b.reduce((t,v)=>t+v,0)/n;
 let xy=0,xx=0,yy=0;for(let i=0;i<n;i++){const dx=a[i]-ma,dy=b[i]-mb;xy+=dx*dy;xx+=dx*dx;yy+=dy*dy}
 return {n,value:method==='covariance'?finite(xy/(n-1)):xx>0&&yy>0?finite(Math.max(-1,Math.min(1,xy/Math.sqrt(xx)/Math.sqrt(yy)))):null};
}
export function annualSeries(rows:Observation[],time:string,key:string,window:number){
 const a=rows.map(r=>({year:numeric(r[time]),value:numeric(r[key])}));
 if(a.some(p=>p.year===null||!Number.isInteger(p.year)||p.year<1800||p.year>2199))throw Error('Chọn cột năm hợp lệ (1800–2199).');
 const sorted=a.map(p=>({year:p.year!,value:p.value})).sort((a,b)=>a.year-b.year);
 if(new Set(sorted.map(p=>p.year)).size!==sorted.length)throw Error('Mỗi năm cần đúng một quan sát. Chọn một nhóm hoặc tổng hợp dữ liệu trước.');
 const base=sorted[0],last=sorted.at(-1),byYear=new Map(sorted.map(p=>[p.year,p.value]));
 const series=sorted.map(p=>{const prev=byYear.get(p.year-1),v=p.value,initial=base?.value;
  const ma=Array.from({length:window},(_,i)=>byYear.get(p.year-i));
  return {...p,yoy:v!==null&&prev!=null&&prev>0&&v>=0?finite(100*(v/prev-1)):null,base:v!==null&&initial!=null&&initial>0&&v>=0?finite(100*(v/initial-1)):null,index:v!==null&&initial!=null&&initial>0&&v>=0?finite(100*v/initial):null,
   moving:ma.every((x):x is number=>x!=null)?finite(ma.reduce((a,b)=>a+b,0)/window):null}
 });
 const cagr=base&&last&&last.year>base.year&&base.value!==null&&base.value>0&&last.value!==null&&last.value>=0?finite(100*((last.value/base.value)**(1/(last.year-base.year))-1)):null;
 return {series,cagr,start:base?.year,end:last?.year};
}
