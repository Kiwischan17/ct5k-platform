import {Fragment,type ReactNode} from 'react';
import {MathFormula,mathPattern,isMath} from './reportMath';
// No HTML injection: all model text is escaped by React.
function inline(s:string){return s.split(mathPattern).map((part,j)=>isMath(part)&&part.length>1?<MathFormula source={part} key={j}/>:<Fragment key={j}>{basic(part)}</Fragment>)}
function basic(s:string){return s.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*|\x60[^\x60\n]+\x60)/g).map((p,i)=>p.startsWith('**')&&p.endsWith('**')?<strong key={i}>{p.slice(2,-2)}</strong>:p.startsWith('*')&&p.endsWith('*')&&p.length>2?<em key={i}>{p.slice(1,-1)}</em>:p.startsWith('\x60')&&p.endsWith('\x60')?<code key={i}>{p.slice(1,-1)}</code>:<Fragment key={i}>{p}</Fragment>)}
const cells=(s:string)=>s.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(x=>x.trim());
const tableRule=(s:string)=>cells(s).length>1&&cells(s).every(c=>/^:?-{3,}:?$/.test(c));
const listRule=/^(?:[-*+]\s+|\d+[.)]\s+)/;
export default function RichText({text}:{text:string}){
 const lines=text.replace(mathPattern,m=>m.replace(/\r?\n/g,' ')).replace(/&#x20;/g,' ').replace(/\\([*|])/g,'$1').replace(/\\n(?=\s*(?:#|[-*]|\d+\.|\|))/g,'\n').split(/\r?\n/);
 const blocks:ReactNode[]=[];
 for(let i=0;i<lines.length;){
  const s=lines[i].trim(),start=i;
  if(!s){i++;continue}
  if(s.includes('|')&&i+1<lines.length&&tableRule(lines[i+1])){
   const head=cells(s),rows:string[][]=[];i+=2;
   while(i<lines.length&&lines[i].includes('|')&&lines[i].trim()){rows.push(cells(lines[i]));i++}
   blocks.push(<div className="m4-table m4-model-table" key={start} tabIndex={0}><table><thead><tr>{head.map((h,j)=><th key={j}>{inline(h)}</th>)}</tr></thead><tbody>{rows.map((row,j)=><tr key={j}>{head.map((_,k)=><td key={k}>{inline(row[k]??'')}</td>)}</tr>)}</tbody></table><small className="m4-muted">Bảng diễn giải của AI; đối chiếu với dữ liệu kiểm chứng nếu có.</small></div>);continue;
  }
  if(listRule.test(s)){
   const ordered=/^\d/.test(s),items:string[]=[];
   while(i<lines.length&&listRule.test(lines[i].trim())&&/^\d/.test(lines[i].trim())===ordered){items.push(lines[i].trim().replace(listRule,''));i++}
   const children=items.map((v,j)=><li key={j}>{inline(v)}</li>);blocks.push(ordered?<ol key={start}>{children}</ol>:<ul key={start}>{children}</ul>);continue;
  }
  if(/^#{1,6}\s/.test(s)){blocks.push(<h4 key={start}>{inline(s.replace(/^#+\s/,''))}</h4>);i++;continue}
  if(/^---+$/.test(s)){blocks.push(<hr key={start}/>);i++;continue}
  if(s.startsWith('> ')){blocks.push(<blockquote key={start}>{inline(s.slice(2))}</blockquote>);i++;continue}
  blocks.push(<p key={start}>{inline(s)}</p>);i++;
 }
 return <div className="m4-rich-text">{blocks}</div>
}
