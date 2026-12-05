import {reportFonts} from './reportFormat';
import type {Artifact} from './copilot';
export type RichDraft={title?:string;sections:Record<number,{title?:string;body?:string}>};
const tags=new Set(['P','DIV','BR','B','STRONG','I','EM','U','S','STRIKE','SPAN','FONT','H1','H2','H3','H4','UL','OL','LI','SUB','SUP','BLOCKQUOTE','TABLE','TBODY','THEAD','TR','TD','TH']);
const safeColor=(v:string)=>/^(#[0-9a-f]{3,8}|rgba?\([\d.,%\s]+\)|[a-z]+)$/i.test(v);
export function cleanRich(html:string):string{
 const doc=new DOMParser().parseFromString(html,'text/html'),out=document.createElement('div');
 function copy(n:Node,parent:HTMLElement){if(n.nodeType===3){parent.append(document.createTextNode(n.textContent??''));return}if(!(n instanceof HTMLElement)||['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH','IMG','LINK'].includes(n.tagName))return;
 if(!tags.has(n.tagName)){n.childNodes.forEach(c=>copy(c,parent));return}
 const e=document.createElement(n.tagName==='FONT'?'span':n.tagName.toLowerCase());
 const font=(n.style.fontFamily||n.getAttribute('face')||'').replace(/["']/g,'').split(',')[0].trim();if(reportFonts.some(f=>f===font))e.style.fontFamily=font;
 const fontSize=n.style.fontSize;const legacy=n.getAttribute('size');if(/^\d+(\.\d+)?(pt|px)$/.test(fontSize)&&parseFloat(fontSize)>=6&&parseFloat(fontSize)<=96)e.style.fontSize=fontSize;else if(legacy&&/^[1-7]$/.test(legacy))e.style.fontSize=[8,10,12,14,18,24,36][Number(legacy)-1]+'pt';
 if(/^(bold|[4-9]00|normal)$/.test(n.style.fontWeight))e.style.fontWeight=n.style.fontWeight;
 if(['italic','normal'].includes(n.style.fontStyle))e.style.fontStyle=n.style.fontStyle;
 if(/^(underline|line-through|none)(\s+(underline|line-through))*$/.test(n.style.textDecorationLine||n.style.textDecoration))e.style.textDecoration=n.style.textDecorationLine||n.style.textDecoration;
 const color=n.style.color||n.getAttribute('color')||'';if(safeColor(color))e.style.color=color;
 if(safeColor(n.style.backgroundColor))e.style.backgroundColor=n.style.backgroundColor;
 const align=n.style.textAlign||n.getAttribute('align')||'';if(['left','right','center','justify'].includes(align))e.style.textAlign=align;
 if(/^(1|1\.15|1\.3|1\.5|1\.75|2)$/.test(n.style.lineHeight))e.style.lineHeight=n.style.lineHeight;
 if(/^(P|H[1-4]|LI|BLOCKQUOTE|DIV)$/.test(n.tagName)){if(/^\d+(\.\d+)?px$/.test(n.style.marginLeft)&&parseFloat(n.style.marginLeft)<=192)e.style.marginLeft=n.style.marginLeft;for(const k of ['border','borderBottom'] as const){const v=n.style[k];if(/^(none|1px solid (#[0-9a-f]{6}|rgb\(\d+, \d+, \d+\)))$/i.test(v))e.style[k]=v}}
 n.childNodes.forEach(c=>copy(c,e));parent.append(e)
 }
 doc.body.childNodes.forEach(n=>copy(n,out));return out.innerHTML
}
export function richText(html:string){const d=document.createElement('div');d.innerHTML=cleanRich(html);d.querySelectorAll('br').forEach(x=>x.replaceWith('\n'));d.querySelectorAll('p,div,h1,h2,h3,h4,li,tr,blockquote').forEach(x=>x.append('\n'));return (d.textContent??'').trim()}
export function draftArtifact(a:Artifact,d:RichDraft):Artifact{return {...a,title:d.title!==undefined?richText(d.title):a.title,sections:a.sections.map((s,i)=>({...s,title:d.sections[i]?.title!==undefined?richText(d.sections[i].title!):s.title,body:d.sections[i]?.body!==undefined?richText(d.sections[i].body!):s.body}))}}
export function initialRich(text:string){
 const wrap=document.createElement('div'),lines=text.split(/\r?\n/);
 function inline(parent:HTMLElement,line:string){for(const part of line.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g)){if(part.startsWith('**')&&part.endsWith('**')){const b=document.createElement('strong');b.textContent=part.slice(2,-2);parent.append(b)}else if(part.startsWith('*')&&part.endsWith('*')&&part.length>2){const e=document.createElement('em');e.textContent=part.slice(1,-1);parent.append(e)}else parent.append(document.createTextNode(part))}}
 const cells=(line:string)=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(x=>x.trim());
 const list=/^(?:[-*+]\s+|\d+[.)]\s+)/;
 for(let i=0;i<lines.length;){const line=lines[i],trim=line.trim();
 if(trim.includes('|')&&i+1<lines.length&&cells(lines[i+1]).length>1&&cells(lines[i+1]).every(x=>/^:?-{3,}:?$/.test(x))){const table=document.createElement('table'),head=document.createElement('thead'),body=document.createElement('tbody');const row=(parent:HTMLElement,values:string[],tag:string)=>{const tr=document.createElement('tr');values.forEach(x=>{const cell=document.createElement(tag);inline(cell,x);tr.append(cell)});parent.append(tr)};row(head,cells(trim),'th');i+=2;while(i<lines.length&&lines[i].includes('|')&&lines[i].trim()){row(body,cells(lines[i]),'td');i++}table.append(head,body);wrap.append(table);continue}
 if(list.test(trim)){const ordered=/^\d/.test(trim),ul=document.createElement(ordered?'ol':'ul');while(i<lines.length&&list.test(lines[i].trim())&&/^\d/.test(lines[i].trim())===ordered){const li=document.createElement('li');inline(li,lines[i].trim().replace(list,''));ul.append(li);i++}wrap.append(ul);continue}
 const h=trim.match(/^#{1,6}\s+(.*)$/),p=document.createElement(h?'h4':'p');inline(p,h?h[1]:line);if(!p.hasChildNodes())p.append(document.createElement('br'));wrap.append(p);i++}
 return wrap.innerHTML
}
