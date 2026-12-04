import type {Cell,Observation} from '../datasets/dataSource';
import {missing,numeric,infer,spreadsheetError,type Field,type Frame,type SemanticType,type AnalysisRole} from './engine';

export type Structure='wide'|'long'|'cross'|'unknown';
export type Suggestion={key:string;type:SemanticType;role:AnalysisRole;reason:string};
export type Recognition={fields:Suggestion[];structure:Structure;timeColumns:string[];warnings:string[];sampleSize:number};
export const typeLabels:Record<SemanticType,string>={number:'Số',text:'Văn bản',boolean:'Logic',date:'Ngày',period:'Kỳ thời gian',mixed:'Hỗn hợp'};
export const roleLabels:Record<AnalysisRole,string>={identifier:'Định danh',category:'Phân loại',time:'Thời gian',measure:'Định lượng',unit:'Đơn vị',base:'Kỳ gốc',status:'Trạng thái',other:'Khác / chưa rõ'};
export const structureLabels:Record<Structure,string>={wide:'Dạng rộng (Wide)',long:'Dạng dài (Long)',cross:'Dữ liệu chéo / bảng thông thường',unknown:'Chưa xác định'};
const labelNorm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function dateValid(s:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===s}
export function periodKind(s:string):'year'|'month'|'quarter'|'day'|null{
 s=s.trim();
 if(/^(?:18|19|20|21)\d{2}$/.test(s))return 'year';
 if(/^(?:18|19|20|21)\d{2}[-/](?:0[1-9]|1[0-2])$/.test(s))return 'month';
 if(/^(?:18|19|20|21)\d{2}[- ]?[Qq][1-4]$/.test(s))return 'quarter';
 if(dateValid(s))return 'day';
 return null;
}
const timeName=(s:string)=>/^(date|time|year|month|quarter|period|ref period|time period|thoi gian|nam|thang|quy|ngay|ky|ky bao cao)$/.test(s);
const baseName=(s:string)=>/^(base per|base period|base year|nam goc|ky goc)$/.test(s);
const idName=(s:string)=>/(^| )(id|code|ma|identifier|isbn|stt)( |$)/.test(s);
const unitName=(s:string)=>/^(unit|units|unit measure|don vi|don vi tinh)$/.test(s);
const statusName=(s:string)=>/^(status|flag|obs status|trang thai)$/.test(s);
const typed=(v:Cell,t:SemanticType)=>missing(v)||(!spreadsheetError(v)&&(t==='number'?numeric(v)!==null:t==='boolean'?typeof v==='boolean':t==='date'?typeof v==='string'&&dateValid(v):t==='period'?periodKind(String(v))!==null:true));
export function recognize(f:Frame):Recognition{
 const n=f.rows.length,limit=Math.min(n,2000),sample=Array.from({length:limit},(_,i)=>f.rows[Math.floor(i*n/limit)]);
 const headerGroups=new Map<string,Field[]>();
 for(const c of f.fields){const k=periodKind(c.label);if(k)headerGroups.set(k,[...(headerGroups.get(k)??[]),c])}
 const best=[...headerGroups.values()].sort((a,b)=>b.length-a.length)[0]??[];
 const timeColumns=best.length>=3&&new Set(best.map(c=>c.label)).size===best.length?best.map(c=>c.key):[];
 const timeSet=new Set(timeColumns);
 const warnings:string[]=[];
 const suggestions=f.fields.map(c=>{
  const name=labelNorm(c.label),all=sample.map(r=>r[c.key]),v=all.filter(x=>!missing(x)&&!spreadsheetError(x)),distinct=new Set(v.map(x=>JSON.stringify(x))).size;
  let type:SemanticType=c.kind,role:AnalysisRole='other',reason='Cần kiểm tra ngữ nghĩa của biến.';
  if(v.length&&v.every(x=>typeof x==='string'&&dateValid(x)))type='date';
  else if(v.length&&v.every(x=>periodKind(String(x))!==null)&&(timeName(name)||baseName(name)||v.some(x=>typeof x==='string'&&periodKind(x)!=='year')))type='period';
  else if(v.length&&v.some(x=>numeric(x)!==null)&&v.some(x=>numeric(x)===null)&&c.kind==='text')type='mixed';
  if(baseName(name)){role='base';reason='Tên cột chỉ kỳ hoặc năm gốc.'}
  else if(timeSet.has(c.key)){role=c.kind==='number'?'measure':'other';reason='Tiêu đề là mốc thời gian; có thể chuyển cột thành dòng.'}
  else if(idName(name)||v.some(x=>typeof x==='string'&&/^0\d+$/.test(x))){role='identifier';reason='Tên cột hoặc mã có số 0 đầu gợi ý định danh.'}
  else if(unitName(name)||c.role==='unit'){role='unit';reason='Đơn vị đo.'}
  else if(statusName(name)||c.role==='status'){role='status';reason='Cờ hoặc trạng thái quan sát.'}
  else if(timeName(name)||c.role==='time'||type==='date'||type==='period'){role='time';reason='Tên cột hoặc định dạng thời gian.'}
  else if(c.role==='value'||c.kind==='number'){role='measure';reason='Dữ liệu số; xác nhận không phải mã phân loại.'}
  else if(c.kind==='boolean'||v.length&&distinct<=Math.max(8,Math.min(50,Math.ceil(v.length*.2)))){role='category';reason='Logic hoặc ít giá trị phân biệt.'}
  if(!v.length){reason='Không có giá trị hợp lệ trong mẫu; cần xác nhận.';if(!c.analysisRole&&!timeSet.has(c.key))role='other'}
  if(v.length&&all.some(spreadsheetError))warnings.push(c.label+': có lỗi bảng tính trong mẫu.');
  return {key:c.key,type:c.semanticType??type,role:c.analysisRole??role,reason:c.analysisRole?'Vai trò đã xác nhận trước đó.':reason};
 });
 const times=suggestions.filter(s=>s.role==='time'),measures=suggestions.filter(s=>s.role==='measure');
 const structure:Structure=timeColumns.length?'wide':times.length&&measures.length?'long':!times.length&&measures.length?'cross':'unknown';
 if(timeColumns.length)warnings.unshift('Phát hiện '+timeColumns.length+' tiêu đề theo kỳ thời gian. Các cột này có thể là cùng một chỉ tiêu, nhưng cần xác nhận đơn vị và ý nghĩa.');
 if(limit<n)warnings.push('Nhận diện dựa trên '+limit.toLocaleString('vi-VN')+' dòng lấy đều toàn bảng; khi xác nhận kiểu dữ liệu sẽ kiểm tra toàn bộ.');
 if(times.length>1)warnings.push('Có nhiều chiều thời gian; cần chọn đúng kỳ quan sát.');
 if(structure==='long'&&times.length){const tk=times[0].key,ids=suggestions.filter(s=>s.role==='identifier'||s.role==='category').map(s=>s.key),seen=new Set<string>();let duplicate=false;for(const r of sample){const k=JSON.stringify([...ids.map(x=>r[x]),r[tk]]);if(seen.has(k)){duplicate=true;break}seen.add(k)}if(duplicate)warnings.push('Khóa nhóm và thời gian đề xuất có trùng trong mẫu; không kết luận đây là dữ liệu bảng cân bằng.')}
 return {fields:suggestions,structure,timeColumns,warnings,sampleSize:limit};
}
export function confirmSchema(f:Frame,choices:Suggestion[],structure:Structure):Frame{
 const map=new Map(choices.map(s=>[s.key,s]));
 const fields=f.fields.map(c=>{
  const s=map.get(c.key);if(!s)return {...c};
  if(s.type!=='mixed'&&s.type!=='text'&&f.rows.some(r=>!typed(r[c.key],s.type)))throw Error('Cột "'+c.label+'" có giá trị không phù hợp kiểu '+typeLabels[s.type]+'. Chọn kiểu khác hoặc xử lý lỗi trước.');
  const role:Field['role']=s.role==='time'?'time':s.role==='measure'?'value':s.role==='unit'?'unit':s.role==='status'?'status':'dimension';
  const kind:Field['kind']=s.type==='number'?'number':s.type==='boolean'?'boolean':'text';
  return {...c,kind,role,semanticType:s.type,analysisRole:s.role};
 });
 return {...f,fields,notes:[...f.notes,'Xác nhận vai trò và kiểu biến; cấu trúc người dùng chọn: '+structureLabels[structure]+'. Không sửa giá trị ô.']};
}
function uniqueKey(fields:Field[],base:string){let key=base,i=1;while(fields.some(c=>c.key===key))key=base+'_'+i++;return key}
function validNames(fields:Field[],names:string[]){const list=[...fields.map(c=>c.label),...names].map(s=>s.trim().toLowerCase());if(names.some(s=>!s.trim())||new Set(list).size!==list.length)throw Error('Tên cột mới phải khác nhau và không trùng tên cột giữ lại.')}
function sizeCheck(rows:number,cols:number){if(rows>50000||cols>150||rows*cols>3000000)throw Error('Kết quả vượt giới hạn 50.000 dòng, 150 cột hoặc 3 triệu ô. Hãy chọn ít cột hoặc lọc dữ liệu trước.')}
export function unpivot(f:Frame,keys:string[],attribute:string,value:string):Frame{
 const selected=f.fields.filter(c=>keys.includes(c.key)),keep=f.fields.filter(c=>!keys.includes(c.key)).map(c=>({...c}));
 if(!selected.length)throw Error('Chọn ít nhất một cột cần chuyển.');
 validNames(keep,[attribute,value]);
 if(new Set(selected.map(c=>c.label)).size!==selected.length)throw Error('Tên cột được chuyển bị trùng; hãy đổi tên trước.');
 sizeCheck(f.rows.length*selected.length,keep.length+2);
 const attr=uniqueKey(f.fields,'__ct5k_attribute'),val=uniqueKey([...f.fields,{key:attr,label:attribute,role:'dimension',kind:'text'}],'__ct5k_value');
 const periods=selected.map(c=>periodKind(c.label)),isTime=periods.every(p=>p!==null&&p===periods[0]);
 const rows:Observation[]=[];
 for(const r of f.rows)for(const c of selected)rows.push({...Object.fromEntries(keep.map(k=>[k.key,r[k.key]??null])),[attr]:c.label,[val]:r[c.key]??null});
 const kind=infer(rows,val),isMeasure=kind==='number'&&selected.every(c=>!c.analysisRole||c.analysisRole==='measure');
 const fields:Field[]=[...keep,{key:attr,label:attribute.trim(),kind:'text',role:isTime?'time':'dimension',semanticType:isTime?(periods[0]==='day'?'date':'period'):'text',analysisRole:isTime?'time':'category'},{key:val,label:value.trim(),kind,role:isMeasure?'value':'dimension',semanticType:kind,analysisRole:isMeasure?'measure':'other'}];
 return {...f,fields,rows,notes:[...f.notes,'Unpivot: '+selected.length+' cột thành '+attribute.trim()+' / '+value.trim()+'. Giữ cả ô thiếu; không tự cộng hoặc đổi đơn vị.']};
}
export type PivotMethod='none'|'sum'|'mean'|'min'|'max'|'count';
export const pivotMethods:Record<PivotMethod,string>={none:'Không tổng hợp (báo lỗi nếu trùng)',sum:'Tổng',mean:'Trung bình',min:'Nhỏ nhất',max:'Lớn nhất',count:'Đếm giá trị không thiếu'};
export function pivot(f:Frame,attribute:string,value:string,method:PivotMethod):Frame{
 if(!attribute||!value||attribute===value)throw Error('Chọn hai cột khác nhau: tiêu đề mới và giá trị.');
 const af=f.fields.find(c=>c.key===attribute),vf=f.fields.find(c=>c.key===value);
 if(!af||!vf)throw Error('Không tìm thấy cột.');
 const keep=f.fields.filter(c=>c.key!==attribute&&c.key!==value).map(c=>({...c}));
 const names=new Map<string,string>(),labels=new Set(keep.map(c=>c.label.trim().toLowerCase()));
 type Bucket={count:number;valid:number;first:Cell;sum:number;min:number;max:number};
 const groups=new Map<string,{base:Observation;cells:Map<string,Bucket>}>();
 for(const r of f.rows){
  const av=r[attribute],v=r[value]??null;
  if(missing(av)||spreadsheetError(av))throw Error('Cột tạo tiêu đề có ô thiếu hoặc lỗi bảng tính.');
  const key=JSON.stringify(av),label=String(av).trim();
  if(!names.has(key)){if(!label||labels.has(label.toLowerCase()))throw Error('Tiêu đề mới bị trùng: '+label+'. Chuẩn hóa hoặc đổi tên trước.');labels.add(label.toLowerCase());names.set(key,label);if(keep.length+names.size>150)throw Error('Pivot tạo quá 150 cột. Hãy lọc bớt giá trị.')}
  const gkey=JSON.stringify(keep.map(c=>r[c.key]??null));let g=groups.get(gkey);if(!g){g={base:Object.fromEntries(keep.map(c=>[c.key,r[c.key]??null])),cells:new Map()};groups.set(gkey,g)}
  let b=g.cells.get(key);if(!b){b={count:0,valid:0,first:v,sum:0,min:Infinity,max:-Infinity};g.cells.set(key,b)}
  b.count++;if(method==='none'&&b.count>1)throw Error('Nhiều giá trị cho cùng khóa nhóm và tiêu đề "'+label+'". Chọn phương pháp tổng hợp có chủ đích hoặc sửa khóa.');
  if(!missing(v)){if(spreadsheetError(v)&&method!=='none')throw Error('Có lỗi bảng tính trong cột giá trị.');b.valid++;if(method!=='none'&&method!=='count'){const x=numeric(v);if(x===null)throw Error('Phương pháp tổng hợp này yêu cầu dữ liệu số hợp lệ.');b.sum+=x;b.min=Math.min(b.min,x);b.max=Math.max(b.max,x)}}
 }
 sizeCheck(groups.size,keep.length+names.size);
 const fields=[...keep],columns=[...names.entries()].map(([id,label],i)=>{const key=uniqueKey([...f.fields,...fields],'__ct5k_pivot_'+i),kind=method==='none'?vf.kind:'number';const c:Field={...vf,key,label,kind,semanticType:method==='none'?vf.semanticType: 'number',role:method==='none'?vf.role:'value',analysisRole:method==='none'?vf.analysisRole:'measure'};fields.push(c);return {id,key}});
 const rows=[...groups.values()].map(g=>{const r={...g.base};for(const c of columns){const b=g.cells.get(c.id);r[c.key]=!b?null:method==='none'?b.first:method==='count'?b.valid:!b.valid?null:method==='sum'?b.sum:method==='mean'?b.sum/b.valid:method==='min'?b.min:b.max;if(typeof r[c.key]==='number'&&!Number.isFinite(r[c.key]))throw Error('Kết quả tổng hợp vượt phạm vi số hữu hạn.')}return r});
 return {...f,fields,rows,notes:[...f.notes,'Pivot: '+af.label+' thành cột; giá trị '+vf.label+'; '+pivotMethods[method]+'. Mọi cột còn lại là khóa nhóm. Các tổ hợp không có dữ liệu được giữ là ô thiếu.']};
}
