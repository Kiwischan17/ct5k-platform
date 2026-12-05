import {jsx as rawJsx,jsxs as rawJsxs,Fragment} from 'react/jsx-runtime';
import {jsxDEV as rawDev} from 'react/jsx-dev-runtime';
import {Link,NavLink} from 'react-router-dom';
import {usePreferences} from './preferences';
import {eligible,useAutoText} from './autoTranslate';
import type {ElementType,ReactNode} from 'react';
export {Fragment};
const attrs=['title','placeholder','aria-label','alt'] as const;
type Props=Record<string,any>;
function strings(type:string,p:Props){const result:string[]=[];if(!['td','script','style','code','pre','textarea'].includes(type)&&!p.contentEditable&&p.translate!=='no'){const children=Array.isArray(p.children)?p.children:[p.children];for(const c of children)if(eligible(c))result.push(c);for(const k of attrs)if(eligible(p[k]))result.push(p[k])}return result}
function Localized({tag,original,values}:{tag:ElementType;original:Props;values:string[]}){
 const {prefs}=usePreferences(),t=useAutoText(prefs.lang,values);
 if(prefs.lang==='vi')return rawJsx(tag as ElementType,original);
 const p={...original};const text=(v:ReactNode):ReactNode=>eligible(v)?t(v):v;
 if(Array.isArray(p.children))p.children=p.children.map(text);else p.children=text(p.children);
 if(tag==='option'&&original.value===undefined&&typeof original.children==='string')p.value=original.children;
 for(const k of attrs)if(eligible(p[k]))p[k]=t(p[k]);
 return rawJsx(tag as ElementType,p);
}
function render(type:ElementType,p:Props,key?:string|number){if(typeof type==='string'||type===Link||type===NavLink){const values=strings(typeof type==='string'?type:'a',p);if(values.length)return rawJsx(Localized,{tag:type,original:p,values},key)}return rawJsx(type,p,key)}
export function jsx(type:ElementType,p:Props,key?:string|number){return render(type,p,key)}
export function jsxs(type:ElementType,p:Props,key?:string|number){if(typeof type==='string'||type===Link||type===NavLink){const values=strings(typeof type==='string'?type:'a',p);if(values.length)return rawJsx(Localized,{tag:type,original:p,values},key)}return rawJsxs(type,p,key)}
export function jsxDEV(type:ElementType,p:Props,key:string|number|undefined,isStaticChildren:boolean,source:any,self:any){if(typeof type==='string'||type===Link||type===NavLink){const values=strings(typeof type==='string'?type:'a',p);if(values.length)return rawJsx(Localized,{tag:type,original:p,values},key)}return rawDev(type,p,key,isStaticChildren,source,self)}
