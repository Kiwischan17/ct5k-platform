import {useLayoutEffect,useRef} from 'react';
import {cleanRich,initialRich,type RichDraft} from './reportRich';
import type {Artifact} from './copilot';
import RichText from './RichText';
export function RichField({html,text,onChange,label,kind='body'}:{html?:string;text:string;onChange:(v:string)=>void;label:string;kind?:'body'|'title'|'heading'}){
 const ref=useRef<HTMLDivElement>(null),initial=useRef(html??initialRich(text));
 useLayoutEffect(()=>{if(ref.current)ref.current.innerHTML=cleanRich(initial.current)},[]);
 return <div ref={ref} className={'m4-rich-field m4-rich-'+kind} data-report-editable="true" contentEditable suppressContentEditableWarning role="textbox" aria-label={label} aria-multiline={kind==='body'} spellCheck={false} onInput={e=>onChange(cleanRich(e.currentTarget.innerHTML))} onBlur={e=>onChange(cleanRich(e.currentTarget.innerHTML))} onPaste={e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))}} onDrop={e=>e.preventDefault()} onKeyDown={e=>{if(kind!=='body'&&e.key==='Enter')e.preventDefault()}}/>
}
export function RichPreview({html,text,kind='body'}:{html?:string;text:string;kind?:'body'|'title'|'heading'}){
 if(html!==undefined)return <div className={'m4-rich-preview m4-rich-'+kind} dangerouslySetInnerHTML={{__html:cleanRich(html)}}/>;
 return kind==='body'?<RichText text={text}/>:kind==='title'?<h1>{text}</h1>:<h3>{text}</h3>
}
export default function ReportEditor({a,draft,onChange,editing}:{a:Artifact;draft?:RichDraft;onChange:(field:'title'|'body',index:number,html:string)=>void;editing:boolean}){
 return <div className="m4-editor-content">{editing?<RichField kind="title" label="Tiêu đề báo cáo" text={a.title} html={draft?.title} onChange={html=>onChange('title',-1,html)}/>:<RichPreview kind="title" text={a.title} html={draft?.title}/>}<p className="m4-muted">Bản thảo nghiên cứu cần kiểm chứng trước khi công bố</p><div className="m4-sections">{a.sections.map((s,i)=><section key={i}>{editing?<><RichField kind="heading" label={'Tiêu đề mục '+(i+1)} text={s.title} html={draft?.sections[i]?.title} onChange={html=>onChange('title',i,html)}/><RichField label={'Nội dung mục '+(i+1)} text={s.body} html={draft?.sections[i]?.body} onChange={html=>onChange('body',i,html)}/></>:<><RichPreview kind="heading" text={s.title} html={draft?.sections[i]?.title}/><RichPreview text={s.body} html={draft?.sections[i]?.body}/></>}</section>)}</div></div>
}
