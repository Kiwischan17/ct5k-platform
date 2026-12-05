import type {Step} from './engine';
import type {Rule} from './profiling';
import type {VisualObject} from './visuals';

export type VisualDraft={key:string;visual:VisualObject|null};
export type WorkspaceSession={
 schema:1;datasetRoute:string;history:Step[];selection:Record<string,number>;redoByTab:Record<string,number[]>;ruleVersions:Record<string,Record<string,Rule>>;excludeByTab:Record<string,boolean>;saved:VisualObject[];reportTemplateId:string;reportTitle:string;reportNote:string;visualInitial:VisualObject|null;visualDraft:VisualDraft|null;
};
function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open('ct5k-m2-workspace',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('session'))r.result.createObjectStore('session')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Kho phiên làm việc đang bị khóa.'))})}
export async function readWorkspace():Promise<WorkspaceSession|null>{
 const db=await database();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('session','readonly'),r=tx.objectStore('session').get('active');r.onsuccess=()=>{try{const v=typeof r.result==='string'?JSON.parse(r.result):null;resolve(v?.schema===1&&Array.isArray(v.history)&&Array.isArray(v.saved)?v:null)}catch(e){reject(e)}};r.onerror=()=>reject(r.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}
}
// Serialize writes in order so an older snapshot cannot overwrite a newer one.
// JSON omits nonserializable chart formatter callbacks; source values and chart settings remain.
let queue:Promise<void>=Promise.resolve();
export function writeWorkspace(value:WorkspaceSession):Promise<void>{
 let payload:string;try{payload=JSON.stringify(value)}catch(e){return Promise.reject(e)}
 const next=queue.catch(()=>{}).then(async()=>{const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('session','readwrite');tx.objectStore('session').put(payload,'active');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}});
 queue=next;return next;
}
