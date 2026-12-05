// Each notebook is an independent structured-clone record in local IndexedDB.
export type NotebookRecord<T>={id:string;title:string;createdAt:number;updatedAt:number;data:T};
const DB='ct5k-research-notebooks',STORE='notebooks';
let connection:Promise<IDBDatabase>|undefined;
function db():Promise<IDBDatabase>{
 if(!connection)connection=new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open(DB,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE,{keyPath:'id'})};request.onsuccess=()=>{const result=request.result;result.onversionchange=()=>{result.close();connection=undefined};resolve(result)};request.onerror=()=>reject(request.error??Error('Không mở được bộ nhớ'));request.onblocked=()=>reject(Error('Bộ nhớ đang bị khóa'))}).catch(e=>{connection=undefined;throw e});
 return connection;
}
export async function readNotebooks<T>():Promise<NotebookRecord<T>[]>{
 const conn=await db();return new Promise((resolve,reject)=>{const tx=conn.transaction(STORE,'readonly'),request=tx.objectStore(STORE).getAll();request.onsuccess=()=>resolve(request.result as NotebookRecord<T>[]);request.onerror=()=>reject(request.error);tx.onabort=()=>reject(tx.error)});
}
async function change(action:(store:IDBObjectStore)=>void):Promise<void>{
 const conn=await db();return new Promise((resolve,reject)=>{const tx=conn.transaction(STORE,'readwrite');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);try{action(tx.objectStore(STORE))}catch(e){tx.abort();reject(e)}});
}
export function writeNotebook<T>(item:NotebookRecord<T>):Promise<void>{return change(store=>{store.put(item)})}
export function deleteNotebook(id:string):Promise<void>{return change(store=>{store.delete(id)})}
