import {isSharedTable,isSupersededSchema,type Frame,type Step} from './engine';
import {archiveLeaf,type SavedTable} from './tableArchive';
import {classify,type Rule} from './profiling';
export type ReportSource={id:string;name:string;frame:Frame;rawFrame:Frame;rules:Record<string,Rule>;exclude:boolean;masked:number;original?:boolean};
export function collectReportSources(history:Step[],archives:SavedTable[],ruleVersions:Record<string,Record<string,Rule>>,exclude:boolean):ReportSource[]{
 const ids=new Set(archives.map(a=>archiveLeaf(a).versionId).filter((id):id is string=>!!id));
 const entries=new Map<string,{name:string;step:Step;rules:Record<string,Rule>;original:boolean}>();
 for(const a of archives){const step=archiveLeaf(a),id=step.versionId;if(id)entries.set(id,{name:a.name,step,rules:a.rules[id]??{},original:step.parentIndex===undefined})}
 for(const [i,step] of history.entries()){const id=step.versionId;if(!id||!isSharedTable(step,ids)||(!ids.has(id)&&isSupersededSchema(history,i)))continue;const archived=entries.get(id);entries.set(id,{name:archived?.name??step.tableName??step.frame.name,step,rules:ruleVersions[id]??archived?.rules??{},original:!!step.sharedInput||!!archived?.original})}
 return [...entries].sort((a,b)=>Number(b[1].original)-Number(a[1].original)).map(([id,{name,step,rules,original}])=>{
  const rawFrame=step.frame;let masked=0;const rows=exclude&&Object.keys(rules).length?rawFrame.rows.map(r=>{let next=r;for(const c of rawFrame.fields){if(!rules[c.key])continue;const s=classify(r[c.key],c,rules[c.key]).status;if(s==='invalid'||s==='review'){masked++;if(next===r)next={...r};next[c.key]=null}}return next}):rawFrame.rows;
  return {id,name,rawFrame,frame:rows===rawFrame.rows?rawFrame:{...rawFrame,rows},rules,exclude,masked,original};
 });
}
