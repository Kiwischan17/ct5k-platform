import {Fragment} from 'react';
// Safe text-only formatting: React escapes all user/model strings.
function inline(s:string){return s.split(/(\*\*[^*\n]+\*\*|\x60[^\x60\n]+\x60)/g).map((p,i)=>p.startsWith('**')&&p.endsWith('**')?<strong key={i}>{p.slice(2,-2)}</strong>:p.startsWith('\x60')&&p.endsWith('\x60')?<code key={i}>{p.slice(1,-1)}</code>:<Fragment key={i}>{p}</Fragment>)}
export default function RichText({text}:{text:string}){
 const lines=text.replace(/&#x20;/g,' ').replace(/\\([*|.-])/g,'$1').split('\n');
 return <div style={{overflowWrap:'anywhere'}}>{lines.map((line,i)=>{const s=line.trim();if(!s)return <div key={i} style={{height:8}}/>;if(/^#{1,6}\s/.test(s))return <h4 key={i}>{inline(s.replace(/^#+\s/,''))}</h4>;return <div key={i} style={{whiteSpace:'pre-wrap',marginBottom:4}}>{inline(s)}</div>})}</div>
}
