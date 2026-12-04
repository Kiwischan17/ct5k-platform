/// <reference types="vite/client" />
import {csaLabels,csaPath,csaAncestors} from './csa';
export type Cell=string|number|boolean|null;
export type Observation=Record<string,Cell>;
export type Column={key:string;label:string;role:'dimension'|'time'|'value'|'unit'|'status'|'source';filter?:boolean};
export type Metadata={id:string;title:string;description:string;csaCodes:string[];csaVersion?:string;topicPath:string[];indicators:string[];geography:string[];frequency:string;years:number[];source:string;sourceFile:string;sheet:string;unit?:string;updated?:string;sourceUrl?:string;sourcePage?:string;tableCode?:string;publicNotes?:string[];compositionDimensions?:string[];notes:string[];columns:Column[];rowCount:number};
export interface DatasetProvider {list():Promise<Metadata[]>;read(id:string):Promise<Observation[]>}
const metas=import.meta.glob<Metadata>('./registry/*/metadata.json',{eager:true,import:'default'});
const tables=import.meta.glob<Observation[]>('./registry/*/rows.json',{import:'default'});
const byId=new Map(Object.values(metas).map(m=>{const codes=(m.csaCodes??[]).filter(c=>Object.hasOwn(csaLabels,c));return [m.id,{...m,csaCodes:codes,topicPath:codes.length?csaPath(codes[0]):['Chưa phân loại']}] as const}));
export function datasetTopics(m:Metadata){return m.csaCodes.length?[...new Set(m.csaCodes.flatMap(csaAncestors))]:['unclassified']}
export const provider:DatasetProvider={
 async list(){return [...byId.values()]},
 async read(id){if(!byId.has(id))throw Error('Không tìm thấy bộ dữ liệu.');const read=tables['./registry/'+id+'/rows.json'];if(!read)throw Error('Chưa có tệp dữ liệu cho bộ này.');return read()}
};
export const normalize=(s:unknown)=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();
export const text=(v:Cell|undefined)=>v===null||v===undefined?'-':String(v);
export const period=(m:Metadata)=>m.years.length?Math.min(...m.years)+'-'+Math.max(...m.years):'Chưa xác minh';
export const options=(rows:Observation[],key:string)=>[...new Set(rows.map(r=>r[key]).filter(v=>v!==null&&v!==undefined&&v!=='' ).map(String))].sort((a,b)=>a.localeCompare(b,'vi',{numeric:true}));
export type Selection=Record<string,string[]>;
export function filterRows(rows:Observation[],selection:Selection){return rows.filter(row=>Object.entries(selection).every(([key,vals])=>!vals.length||vals.includes(String(row[key]??''))))}
export function toggle(s:Selection,k:string,v:string):Selection{const arr=s[k]??[];return {...s,[k]:arr.includes(v)?arr.filter(x=>x!==v):[...arr,v]}}
export function readSelection(p:URLSearchParams,prefix:string,keys:string[]){const s:Selection={};for(const k of keys){const vals=p.getAll(prefix+k);if(vals.length)s[k]=vals}return s}
export function writeSelection(p:URLSearchParams,prefix:string,s:Selection){const next=new URLSearchParams(p);for(const k of [...next.keys()])if(k.startsWith(prefix))next.delete(k);for(const [k,vals] of Object.entries(s))for(const v of vals)next.append(prefix+k,v);return next}
