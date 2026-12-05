import {useState} from 'react';
export type CapyPose='grass'|'carrot'|'book'|'laptop'|'news'|'tea'|'sleep'|'search';
const outline='#704a37';
/** Original vector sticker, no remote images or font dependencies. */
function Pet({pose='grass'}:{pose?:CapyPose}){
 const eating=pose==='grass'||pose==='carrot';
 return <g stroke={outline} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
  <ellipse cx="100" cy="144" rx="72" ry="10" fill="#b27a54" opacity=".15" stroke="none"/>
  <g className="capy-body">
   <path d="M42 88Q18 89 21 119Q23 141 49 141L133 141Q159 139 163 117Q166 94 143 86Z" fill="#d8a378"/>
   <path d="M38 129Q29 142 45 146Q59 149 66 140L66 132M126 132Q126 147 141 145Q154 143 151 132" fill="#ad7856"/>
   <path d="M45 110Q39 119 44 123" fill="none" stroke="#bd895e"/>
   <g className="capy-head">
    <ellipse cx="56" cy="42" rx="13" ry="13" fill="#ce986d"/><ellipse cx="57" cy="42" rx="6" ry="6" fill="#9b654f" stroke="none"/>
    <ellipse cx="125" cy="39" rx="13" ry="12" fill="#ce986d"/><ellipse cx="124" cy="40" rx="6" ry="5.5" fill="#9b654f" stroke="none"/>
    <path d="M45 53Q53 35 83 35Q117 32 137 53Q150 67 152 91Q153 111 132 121Q112 130 78 123Q44 121 37 99Q30 74 45 53Z" fill="#e8bb92"/>
    <path d="M51 57Q65 43 82 45" fill="none" stroke="#f7d8b9" strokeWidth="4"/>
    <ellipse cx="101" cy="92" rx="29" ry="21" fill="#d7a077" stroke="none"/>
    <ellipse cx="58" cy="93" rx="12" ry="7" fill="#e99588" stroke="none"/><ellipse cx="139" cy="92" rx="9" ry="6" fill="#e99588" stroke="none"/>
    <g className="capy-eyes" stroke="#4b3027" strokeWidth="3.2" fill="#4b3027">
      {pose==='sleep'?<path d="M61 77q7 6 14 0M124 77q7 6 14 0" fill="none"/>:<><ellipse cx="68" cy="76" rx="3.7" ry="4.6" stroke="none"/><ellipse cx="130" cy="76" rx="3.7" ry="4.6" stroke="none"/><circle cx="69" cy="74.5" r="1" fill="#fff" stroke="none"/><circle cx="131" cy="74.5" r="1" fill="#fff" stroke="none"/></>}
    </g>
    <path d="M93 85Q101 82 109 85Q107 91 101 92Q95 90 93 85Z" fill="#684536" stroke="none"/>
    <path className={eating?'capy-chew':undefined} d="M101 92v5m-9 0q5 7 9 0q5 7 10 0" fill="none" stroke="#684536" strokeWidth="2"/>
    {pose==='grass'&&<g className="capy-grass" stroke="#54734a" strokeWidth="2"><path d="M109 99q12 1 19 11M111 100q15-11 19-9M112 101q11 4 15 18" fill="none"/><path d="M123 106q13-3 14 7q-10 3-14-7M121 97q2-10 13-9q-1 9-13 9" fill="#9cba75"/></g>}
    {pose==='sleep'&&<g fill="#d5ad80" stroke="none"><path d="M152 41h10l-10 10h10v3h-15v-3l10-10h-5z"/><path d="M168 24h8l-8 8h8v3h-12v-3l8-8h-4z"/></g>}
   </g>
   {pose==='carrot'?<g className="capy-carrot"><path d="M113 116Q119 103 132 108Q142 117 128 129L111 137Q108 139 109 133Z" fill="#ee9a50"/><path d="M131 110q-1-16 7-18q4 7 0 15q9-11 17-7q-2 9-17 13" fill="#8dab64" stroke="#59794b"/><path d="m119 119 5 3m-10 5 4 2" fill="none" stroke="#b76b3d" strokeWidth="1.6"/></g>:pose==='book'||pose==='news'?<g><path d="M67 115q17-7 34 1q17-8 34-1v24q-16-6-34 2q-17-8-34-2Z" fill={pose==='news'?'#fff7e8':'#f8d7a7'}/><path d="M101 116v25M75 122l18 4m-18 3 18 4m16-7 18-4m-18 11 18-4" fill="none" stroke="#b68b69" strokeWidth="1.5"/></g>:pose==='laptop'?<g><rect x="66" y="109" width="70" height="37" rx="5" fill="#fff8ed"/><path d="M78 135v-8m11 8v-12m11 12v-19m11 19v-15m11 15v-22" stroke="#c78454" strokeWidth="4"/><path d="M60 147h82" strokeWidth="4"/></g>:pose==='tea'?<g><path d="M80 112h38l-3 29H85Z" fill="#f5e1bd"/><path d="M78 112h42M99 112l8-16h9" fill="none"/><circle cx="92" cy="132" r="3" fill="#a06d52" stroke="none"/><circle cx="103" cy="127" r="3" fill="#a06d52" stroke="none"/></g>:pose==='search'?<g><circle cx="118" cy="120" r="13" fill="#fff6e6" stroke="#976f55" strokeWidth="3"/><path d="m127 130 11 12" strokeWidth="5"/></g>:null}
   {pose!=='grass'&&pose!=='sleep'&&<><ellipse cx="64" cy="119" rx="10" ry="13" fill="#d8a378" transform="rotate(-23 64 119)"/><ellipse cx="139" cy="119" rx="9" ry="13" fill="#d8a378" transform="rotate(20 139 119)"/></>}
  </g>
 </g>;
}
export function CapySticker({pose='grass',animated=false,className=''}:{pose?:CapyPose;animated?:boolean;className?:string}){
 return <svg viewBox="0 0 180 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className={'capy-sticker '+(animated?'capy-animated ':'')+className}><Pet pose={pose}/></svg>;
}
export function CapyHero({preview=false}:{preview?:boolean}){
 const [paused,setPaused]=useState(false);
 return <div className={'capy-scene '+(preview?'capy-preview':paused?'capy-paused':'capy-animated')}>
  <svg viewBox="0 0 640 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
   <rect width="640" height="400" rx="24" fill="#fff1de"/>
   <circle cx="513" cy="75" r="44" fill="#f9d9a5"/>
   <path d="M0 249Q100 204 205 248T420 244T640 218V400H0Z" fill="#f5e2c4"/>
   <path d="M0 306Q130 262 246 298T460 282T640 293V400H0Z" fill="#e7d6ac"/>
   <g fill="#fff9ef" stroke="#dec19a" strokeWidth="2"><path d="M78 82q-9-19 13-22q4-17 25-12q13 1 17 15q24-4 25 15q-1 8-12 8H88Z"/><path d="M372 63q-9-17 10-19q10-21 30-10q8 4 9 15q23-3 23 10q-1 9-13 9h-49Z"/></g>
   <g stroke="#9cba75" strokeWidth="3" strokeLinecap="round" fill="none"><path d="M61 315q-4-11-10-16m10 16q2-14 8-19M565 323q-3-13-10-19m10 19q5-12 12-14M335 344q-4-13-12-16m12 16q5-13 11-13M173 350q-4-12-11-15m11 15q4-13 9-15"/></g>
   <g transform="translate(52 130) scale(1.52)"><g className="capy-bob"><Pet pose="grass"/></g></g>
   <g transform="translate(300 124) scale(1.62)"><g className="capy-bob capy-delay"><Pet pose="carrot"/></g></g>
   <g fill="#f2b18d" opacity=".9"><path d="M312 109q-11-15-20-4q-10 12 20 28q30-16 20-28q-9-11-20 4Z"/><circle cx="250" cy="71" r="5"/><circle cx="559" cy="153" r="5"/></g>
   <g fill="#fffaf0" stroke="#dcbb98" strokeWidth="2"><rect x="47" y="108" width="95" height="51" rx="12"/><path d="M61 145v-11m14 11v-18m14 18v-25m14 25v-14m14 14v-30" stroke="#c78a60" strokeWidth="5" strokeLinecap="round"/><rect x="490" y="111" width="101" height="52" rx="12"/><path d="M505 149l15-13 12 6 17-20 13 8 13-9" fill="none" stroke="#8eaa68" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></g>
  </svg>
  {!preview&&<button type="button" className="capy-motion-toggle" aria-pressed={paused} onClick={()=>setPaused(v=>!v)} aria-label={paused?'Bật chuyển động Capypara':'Tạm dừng chuyển động Capypara'} title={paused?'Bật chuyển động':'Tạm dừng chuyển động'}>{paused?'▶':'Ⅱ'}</button>}
 </div>;
}
