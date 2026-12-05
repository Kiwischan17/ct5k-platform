import type {VisualObject} from './visuals';
import {freeReportLayout,appendReportItem} from './reportLayout';
export type ReportSlot={width:number;height:number;type:string;label:string};
export type ReportTemplate={id:string;name:string;description:string;slots:ReportSlot[]};
const slot=(width:number,height:number,type:string,label:string):ReportSlot=>({width,height,type,label});
export const reportTemplates:ReportTemplate[]=[
 {id:'overview',name:'Tổng quan',description:'Các chỉ tiêu chính, xu hướng và so sánh.',slots:[slot(4,200,'kpi','Chỉ tiêu 1'),slot(4,200,'kpi','Chỉ tiêu 2'),slot(4,200,'kpi','Chỉ tiêu 3'),slot(8,300,'line','Xu hướng'),slot(4,300,'horizontal','So sánh'),slot(12,280,'table','Bảng chi tiết')]},
 {id:'trend',name:'Xu hướng theo thời gian',description:'Một biểu đồ chủ đạo và hai góc nhìn bổ sung.',slots:[slot(12,360,'line','Xu hướng chính'),slot(6,280,'bar','Biến động'),slot(6,280,'line','Xu hướng bổ sung')]},
 {id:'comparison',name:'So sánh và xếp hạng',description:'Hai vùng so sánh và một bảng chi tiết.',slots:[slot(6,320,'horizontal','So sánh'),slot(6,320,'bar','Xếp hạng'),slot(12,280,'table','Bảng chi tiết')]},
 {id:'composition',name:'Cơ cấu',description:'Tỷ trọng, quy mô và phân bố thành phần.',slots:[slot(5,320,'donut','Cơ cấu'),slot(7,320,'stackbar','So sánh thành phần'),slot(12,280,'table','Bảng chi tiết')]},
 {id:'report',name:'Báo cáo phân tích',description:'Kết quả chính, bảng thống kê và biểu đồ bổ sung.',slots:[slot(12,320,'line','Kết quả chính'),slot(12,280,'table','Thống kê'),slot(6,280,'scatter','Mối liên hệ'),slot(6,280,'histogram','Phân phối')]}
];
export function reportTemplate(id:string){return reportTemplates.find(t=>t.id===id)}
export function templateSize(id:string,index:number,v:VisualObject):VisualObject{
 const s=reportTemplate(id)?.slots[index];return s?{...v,width:s.width,height:s.height,reportSlot:index}:v;
}
export function applyReportTemplate(id:string,items:VisualObject[]):VisualObject[]{return id==='free'?freeReportLayout(reportOrder(items)):items.map((v,i)=>templateSize(id,i,v.reportSlot===undefined&&v.reportPosition===undefined?v:{...v,reportSlot:undefined,reportPosition:undefined}))}
export function placeReportItem(id:string,items:VisualObject[],item:VisualObject):VisualObject{
 if(id==='free')return appendReportItem(items,item);
 const slots=reportTemplate(id)?.slots??[],occupied=new Set(items.map(v=>v.reportSlot));
 const requested=item.reportSlot;
 const i=requested!==undefined&&requested>=0&&requested<slots.length&&!occupied.has(requested)?requested:slots.findIndex((_,j)=>!occupied.has(j));
 return i>=0?templateSize(id,i,item):{...item,reportSlot:undefined};
}
export function reportOrder(items:VisualObject[]):VisualObject[]{return [...items].sort((a,b)=>(a.reportSlot??Infinity)-(b.reportSlot??Infinity))}
export function moveReportItem(items:VisualObject[],id:string,targetId?:string,targetSlot?:number,templateId=''):VisualObject[]{
 const source=items.find(v=>v.id===id);if(!source)return items;
 const target=targetId?items.find(v=>v.id===targetId):items.find(v=>v.reportSlot===targetSlot);
 if(source.id===target?.id)return items;
 if(source.reportSlot!==undefined||target?.reportSlot!==undefined||targetSlot!==undefined){
  const assign=(v:VisualObject,slot:number|undefined)=>slot===undefined?{...v,reportSlot:undefined}:templateSize(templateId,slot,{...v,reportSlot:slot});return items.map(v=>v.id===source.id?assign(v,target?.reportSlot??targetSlot):v.id===target?.id?assign(v,source.reportSlot):v);
 }
 if(!target)return items;const next=items.slice(),from=next.findIndex(v=>v.id===id),to=next.findIndex(v=>v.id===target.id);const [v]=next.splice(from,1);next.splice(to,0,v);return next;
}
