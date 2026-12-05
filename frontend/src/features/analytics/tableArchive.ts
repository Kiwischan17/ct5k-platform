import type {Step} from './engine';
import type {Rule} from './profiling';
export type SavedTable={id:string;name:string;description:string;tags:string;createdAt:string;updatedAt:string;steps:Step[];rules:Record<string,Record<string,Rule>>};
export function archiveLeaf(item:SavedTable){return item.steps[item.steps.length-1]}
export function captureSteps(history:Step[],index:number,name:string):Step[]{
 const chain:Step[]=[];let i:number|undefined=index;const visited=new Set<number>();while(i!==undefined&&history[i]&&!visited.has(i)){visited.add(i);const s:Step=history[i];chain.unshift(s);i=s.parentIndex}
 return chain.map((s,j)=>({...s,parentIndex:j===0?undefined:j-1,...(j===chain.length-1?{tableName:name}:{})}));
}
export function restoreSteps(history:Step[],steps:Step[]):{history:Step[];index:number|undefined}{
 const next=history.slice();let parent:number|undefined;
 for(const s of steps){const existing=s.versionId?next.findIndex(v=>v.versionId===s.versionId):-1;if(existing>=0){parent=existing;continue}next.push({...s,parentIndex:parent});parent=next.length-1}
 return {history:next,index:parent};
}
function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open('ct5k-m2-tables',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('tables'))r.result.createObjectStore('tables',{keyPath:'id'})};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error??new Error('Không mở được kho lưu trên trình duyệt.'))})}
export async function readSavedTables():Promise<SavedTable[]>{const db=await database();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('tables','readonly'),r=tx.objectStore('tables').getAll();r.onsuccess=()=>resolve((r.result as SavedTable[]).filter(v=>v.steps?.length).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)));r.onerror=()=>reject(r.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}}
export async function writeSavedTable(item:SavedTable):Promise<void>{const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('tables','readwrite');tx.objectStore('tables').put(item);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error??new Error('Không lưu được bảng.'));tx.onabort=()=>reject(tx.error??new Error('Không lưu được bảng.'))})}finally{db.close()}}

export async function deleteSavedTable(id:string):Promise<void>{const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('tables','readwrite');tx.objectStore('tables').delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error??new Error('Không xóa được bảng.'));tx.onabort=()=>reject(tx.error??new Error('Không xóa được bảng.'))})}finally{db.close()}}
export function renameSavedTable(item:SavedTable,name:string,description:string,tags:string,updatedAt:string):SavedTable{
 return {...item,name,description,tags,updatedAt,steps:item.steps.map((s,i)=>i===item.steps.length-1?{...s,tableName:name}:s)};
}
// Keep ancestors and stable indices for other saved tables, but remove the deleted leaf from selectable temporary tables.
export function revokeArchiveAccess(history:Step[],versionId:string|undefined,remaining:SavedTable[]):Step[]{
 if(!versionId||remaining.some(a=>archiveLeaf(a).versionId===versionId))return history;
 return history.map(s=>s.versionId===versionId&&!s.sharedInput?{...s,workspaceOwner:undefined}:s);
}
