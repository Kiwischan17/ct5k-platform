import {useEffect,useSyncExternalStore} from 'react';
import type {Lang} from './preferences';
import {tr} from './locale';
import {sectorTranslations} from './sectorTranslations';
import {csaLabels,csaEnglish} from '../../features/datasets/csa';
import {uiStrings} from 'virtual:ct5k-ui-strings';
// Prefer the official UNSD English terminology, not a generated translation.
const officialEnglish=new Map(Object.entries(csaLabels).map(([code,label])=>[label,csaEnglish[code]]));
const countLabels:Record<string,Record<string,string>>={
 en:{'chủ đề':'topics','bộ dữ liệu':'datasets','nhóm chủ đề':'topic groups','chủ đề con':'subtopics','Tất cả bộ dữ liệu':'All datasets','Xem toàn bộ dữ liệu':'View all datasets','Đang tải…':'Loading…'},
 'zh-CN':{'chủ đề':'个主题','bộ dữ liệu':'个数据集','nhóm chủ đề':'个主题组','chủ đề con':'个子主题'},
 hi:{'chủ đề':'विषय','bộ dữ liệu':'डेटासेट','nhóm chủ đề':'विषय समूह','chủ đề con':'उपविषय'},
 es:{'chủ đề':'temas','bộ dữ liệu':'conjuntos de datos','nhóm chủ đề':'grupos temáticos','chủ đề con':'subtemas'},
 ar:{'chủ đề':'موضوعات','bộ dữ liệu':'مجموعات بيانات','nhóm chủ đề':'مجموعات مواضيع','chủ đề con':'مواضيع فرعية'}
};
function known(lang:Lang,key:string){return sectorTranslations[lang]?.[key]??countLabels[lang]?.[key]??(lang==='en'?officialEnglish.get(key):undefined)??tr(lang,key)}
const norm=(v:string)=>v.trim().replace(/\s+/g,' ');
const allowed=new Set([...uiStrings,...Object.keys(sectorTranslations.en)].map(norm));
// Dynamic labels containing numbers are translated using their static source phrases.
// Never send captured values or unknown user content to the service.
const fragments=[...allowed].filter(x=>x.length>=3&&x.length<=100&&!/\d/.test(x)).sort((a,b)=>b.length-a.length);
const matched=new Map<string,{key:string;start:number;end:number}|null>();
function match(value:string){const v=norm(value);if(allowed.has(v))return {key:v,start:0,end:v.length};if(matched.has(v))return matched.get(v)!;let result:null|{key:string;start:number;end:number}=null;if(v.length<=180&&/\d/.test(v)&&/[À-ỹđĐ]/.test(v)){for(const key of fragments){const i=v.indexOf(key);if(i<0)continue;const rest=v.slice(0,i)+v.slice(i+key.length);if(/^[\d\s.,:;()/%+–—−-]*$/.test(rest)){result={key,start:i,end:i+key.length};break}}}if(matched.size>4000)matched.clear();matched.set(v,result);return result}

const stores=new Map<Lang,Map<string,string>>(),pending=new Map<Lang,Set<string>>(),running=new Set<Lang>(),failedUntil=new Map<Lang,number>(),listeners=new Set<()=>void>();
let version=0;
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>listeners.delete(fn)};
const getSnapshot=()=>version;
function notify(){version++;for(const fn of listeners)fn()}
function cache(lang:Lang){let m=stores.get(lang);if(!m){m=new Map();try{const parsed=JSON.parse(localStorage.getItem('ct5k.ui-translations.v1.'+lang)||'{}');for(const [k,v] of Object.entries(parsed))if(allowed.has(k)&&typeof v==='string')m.set(k,v)}catch{}stores.set(lang,m)}return m}
export function eligible(value:unknown):value is string{return typeof value==='string'&&!!match(value)}
export function translated(lang:Lang,value:string){if(lang==='vi'||!eligible(value))return value;const v=norm(value),m=match(v);if(!m)return value;const key=m.key,t=known(lang,key),out=t!==key?t:cache(lang).get(key);return out?value.slice(0,value.length-value.trimStart().length)+v.slice(0,m.start)+out+v.slice(m.end)+value.slice(value.trimEnd().length):value}
function persist(lang:Lang){try{localStorage.setItem('ct5k.ui-translations.v1.'+lang,JSON.stringify(Object.fromEntries(cache(lang))))}catch{}}
async function flush(lang:Lang){if(running.has(lang)||Date.now()<(failedUntil.get(lang)??0))return;const q=pending.get(lang);if(!q?.size)return;running.add(lang);try{while(q.size){const batch:string[]=[];let n=0;for(const t of q){if(batch.length>=30||n+t.length>4500)break;batch.push(t);n+=t.length}if(!batch.length)break;for(const t of batch)q.delete(t);const response=await fetch('/api/translate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang,texts:batch}),signal:AbortSignal.timeout(45000)});if(!response.ok)throw Error('translation unavailable');const data=await response.json();if(!Array.isArray(data.translations)||data.translations.length!==batch.length)throw Error('invalid');let count=0;batch.forEach((t,i)=>{const v=data.translations[i];if(typeof v==='string'&&v.trim()){cache(lang).set(t,v);count++}});if(count){persist(lang);notify()}if(count!==batch.length){failedUntil.set(lang,Date.now()+60000);break}}}catch{failedUntil.set(lang,Date.now()+30000);}finally{running.delete(lang)}}
let scheduled:ReturnType<typeof setTimeout>|undefined;
function enqueue(lang:Lang,values:string[]){if(lang==='vi'||Date.now()<(failedUntil.get(lang)??0))return;let q=pending.get(lang);if(!q){q=new Set();pending.set(lang,q)}for(const v of values){const key=match(v)?.key;if(key&&known(lang,key)===key&&!cache(lang).has(key))q.add(key)}if(q.size&&!scheduled)scheduled=setTimeout(()=>{scheduled=undefined;for(const l of pending.keys())void flush(l)},70)}
export function useAutoText(lang:Lang,values:string[]){useSyncExternalStore(subscribe,getSnapshot,getSnapshot);const signature=JSON.stringify(values);useEffect(()=>{enqueue(lang,values)},[lang,signature]);return (v:string)=>translated(lang,v)}
