import {useState} from 'react';
export type CapyPose='grass'|'carrot'|'book'|'laptop'|'news'|'tea'|'sleep'|'search'|'sniffle'|'shock';
const outline='#4d3328';
/** Rounded, sleepy sticker mascot inspired by the approved mood reference. */
function Pet({pose='grass'}:{pose?:CapyPose}){
 const eating=pose==='grass'||pose==='carrot';
 const resting=pose==='sleep'||pose==='sniffle';
 const shocked=pose==='shock';
 return <g stroke={outline} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
  <ellipse cx="90" cy="148" rx="71" ry="7" fill="#9b6f51" opacity=".17" stroke="none"/>
  <g className="capy-body">
   <path d="M46 97C22 97 15 114 20 130C23 143 41 147 66 145L126 145C150 146 163 136 160 120C158 105 143 98 128 96Z" fill="#ca916d"/>
   <g className="capy-head">
    <g transform={resting?'rotate(-5 90 83)':pose==='grass'?'rotate(-7 90 83)':'rotate(3 90 83)'}>
     <path d="M34 64C14 62 13 43 27 37C39 31 49 40 48 52Z" fill="#b98367"/>
     <path d="M28 48q-7-6-10 2" stroke="#76503f" strokeWidth="3" fill="none"/>
     <path d="M114 30C107 10 127 5 137 15C148 26 138 39 126 40Z" fill="#b98367"/>
     <path d="M124 29q-3-9 5-10" fill="none" stroke="#76503f" strokeWidth="3"/>
     <path d="M29 76C29 49 49 27 76 25C101 21 122 31 134 45C152 53 163 69 162 91C163 114 145 130 123 133L54 134C29 133 17 119 19 102C20 91 24 84 29 76Z" fill="#d7a17c"/>
     <path d="M63 23l-5-4m12 3-1-5" strokeWidth="3.2" fill="none"/>
     <path d="M43 57q10-15 26-19" stroke="#ecc19d" strokeWidth="3.5" fill="none" opacity=".8"/>
     <ellipse cx="39" cy="99" rx="15" ry="11" fill="#df987d" opacity=".52" stroke="none"/>
     <ellipse cx="39" cy="99" rx="9" ry="6" fill="#d98671" opacity=".6" stroke="none"/>
     <ellipse cx="140" cy="82" rx="14" ry="10" fill="#df987d" opacity=".62" stroke="none"/>
     <path d="M35 96l-1 4m7-3-1 4m97-21-1 4m7-4-1 4" stroke="#bd725f" strokeWidth="1.2" opacity=".7"/>
     <g className="capy-eyes" fill="none" stroke={outline} strokeWidth="4.4">
      {shocked?<><ellipse cx="54" cy="73" rx="8" ry="10" fill="#fff8ee"/><ellipse cx="121" cy="62" rx="8" ry="10" fill="#fff8ee"/><circle cx="56" cy="74" r="3" fill={outline} stroke="none"/><circle cx="122" cy="63" r="3" fill={outline} stroke="none"/></>:resting?<path d="M48 76q6 5 13-2M115 63q7 4 13-2"/>:<path d="M48 76l10-4M115 61l11-2"/>}
     </g>
     <path d="M69 88C65 72 79 66 94 70C111 73 120 91 117 107C114 121 97 125 83 118C71 113 68 101 69 88Z" fill="#9b6b55" stroke="none"/>
     <g className={eating?'capy-chew':undefined} stroke={outline} fill="none" strokeWidth="2.7">
      {shocked?<><path d="M85 80l3 2m7-2-3 2"/><ellipse cx="94" cy="102" rx="6" ry="8" fill={outline}/></>:<path d="M85 80l3 2m7-2-3 2M90 86l5 16m-9 3 9-3 7 5"/>}
     </g>
     {pose==='grass'&&<g className="capy-grass" stroke="#526b42" strokeWidth="2.3"><path d="M99 103q15 4 21 16M100 103q16-8 23-5M101 105q11 4 14 16" fill="none"/><path d="M115 115q11-5 14 4q-9 5-14-4M114 99q4-10 13-6q-3 8-13 6" fill="#93ad69"/></g>}
     {pose==='sniffle'&&<g className="capy-nose-bubble" stroke="#80a5ad" strokeWidth="1.8"><path d="M91 84C99 89 110 90 113 100C117 111 105 116 98 109C93 104 92 93 91 84Z" fill="#c8e5e7" fillOpacity=".85"/><path d="M105 97q4 4 2 8" stroke="#fff" fill="none"/></g>}
     {shocked&&<g className="capy-surprise-mark" stroke="#a66c40" strokeWidth="3" fill="none"><path d="M155 24l5 11m8-17-1 13m10-5-7 9"/></g>}
     {pose==='sleep'&&<g className="capy-dream" fill="#98785f" stroke="none"><path d="M150 42h10l-10 10h10v3h-15v-3l10-10h-5z"/><path d="M165 27h8l-8 8h8v3h-12v-3l8-8h-4z"/></g>}
    </g>
   </g>
   {pose==='carrot'?<g className="capy-carrot" strokeWidth="3"><path d="M107 111Q116 101 128 107Q138 115 124 127L104 141Q99 143 101 135Z" fill="#ed9455"/><path d="M126 107q-1-14 7-19q5 8 0 15q10-11 17-6q-2 10-17 13" fill="#94ab68" stroke="#526b42"/><path d="m116 117 5 3m-10 5 4 2" fill="none" stroke="#b36b42" strokeWidth="1.6"/></g>:pose==='book'||pose==='news'?<g strokeWidth="3" className="capy-reading"><path d="M50 113q20-7 40 2q20-9 40-2v28q-20-7-40 2q-20-9-40-2Z" fill={pose==='news'?'#fff5e5':'#f3d4a1'}/><path d="M90 115v28M58 122l23 4m-23 3 23 4m18-7 23-4m-23 11 23-4" fill="none" stroke="#ad8868" strokeWidth="1.6"/></g>:(pose==='laptop'||shocked)?<g strokeWidth="3" className={shocked?'capy-shock-chart':'capy-laptop'}><rect x="49" y="111" width="82" height="37" rx="7" fill="#fff5e5"/><path d="M64 137v-9m12 9v-14m12 14v-20m12 20v-15m12 15v-23" stroke="#b77b55" strokeWidth="4"/><path d="M45 149h90" strokeWidth="3.5"/></g>:pose==='tea'?<g strokeWidth="3" className="capy-sip"><path d="M76 111h35l-4 32H80Z" fill="#efc996"/><path d="M72 111h43M94 111l8-16h9" fill="none"/><circle cx="87" cy="132" r="3" fill="#90634c" stroke="none"/><circle cx="98" cy="136" r="3" fill="#90634c" stroke="none"/></g>:pose==='search'?<g strokeWidth="3" className="capy-magnifier"><circle cx="120" cy="116" r="15" fill="#fff5e5" stroke="#77533d"/><path d="m130 127 11 12" strokeWidth="6"/><path d="M111 111q1-7 9-8" stroke="#dbb38e" strokeWidth="2" fill="none"/></g>:null}
   {pose==='grass'||resting?<><path d="M24 139q1-18 19-18q17-1 23 17l-2 7H30Z" fill="#d7a17c"/><path d="M116 142q1-21 20-23q18-1 24 16l-7 10h-33Z" fill="#d7a17c"/><path d="M43 124q13 1 17 15M133 123q-9 6-9 18" fill="none" stroke="#a77458" strokeWidth="3"/></>:<><ellipse cx="47" cy="126" rx="13" ry="17" fill="#d7a17c" transform="rotate(-30 47 126)"/><ellipse cx="140" cy="126" rx="12" ry="16" fill="#d7a17c" transform="rotate(28 140 126)"/></>}
  </g>
 </g>;
}
export function CapySticker({pose='grass',animated=false,className=''}:{pose?:CapyPose;animated?:boolean;className?:string}){
 return <svg viewBox="-14 -15 208 190" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className={'capy-sticker '+(animated?'capy-animated ':'')+className}><g className={'capy-sticker-motion capy-pose-'+pose}><Pet pose={pose}/></g></svg>;
}
export function CapyHero({preview=false}:{preview?:boolean}){
 const [paused,setPaused]=useState(false);
 return <div className={'capy-scene '+(preview?'capy-preview':paused?'capy-paused':'capy-animated')}>
  <svg viewBox="0 0 640 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
   <rect width="640" height="400" rx="24" fill="#fff3e4"/>
   <circle cx="513" cy="75" r="44" fill="#f9d9a5"/>
   <path d="M0 249Q100 204 205 248T420 244T640 218V400H0Z" fill="#f5e2c4"/>
   <path d="M0 306Q130 262 246 298T460 282T640 293V400H0Z" fill="#e8d9b7"/>
   <g fill="#fff9ef" stroke="#dec19a" strokeWidth="2"><path d="M78 82q-9-19 13-22q4-17 25-12q13 1 17 15q24-4 25 15q-1 8-12 8H88Z"/><path d="M372 63q-9-17 10-19q10-21 30-10q8 4 9 15q23-3 23 10q-1 9-13 9h-49Z"/></g>
   <g stroke="#9cba75" strokeWidth="3" strokeLinecap="round" fill="none"><path d="M61 315q-4-11-10-16m10 16q2-14 8-19M565 323q-3-13-10-19m10 19q5-12 12-14M335 344q-4-13-12-16m12 16q5-13 11-13M173 350q-4-12-11-15m11 15q4-13 9-15"/></g>
   <g transform="translate(17 170) scale(1.08)"><g className="capy-bob"><Pet pose="grass"/></g></g>
   <g transform="translate(219 143) scale(1.12)"><g className="capy-bob capy-delay"><Pet pose="sniffle"/></g></g>
   <g transform="translate(427 170) scale(1.08)"><g className="capy-reaction"><Pet pose="shock"/></g></g>
   <g fill="#f2b18d" opacity=".9"><path d="M312 109q-11-15-20-4q-10 12 20 28q30-16 20-28q-9-11-20 4Z"/><circle cx="250" cy="71" r="5"/><circle cx="559" cy="153" r="5"/></g>
   <g fill="#fffaf0" stroke="#dcbb98" strokeWidth="2"><rect x="47" y="101" width="95" height="51" rx="12"/><path d="M61 138v-11m14 11v-18m14 18v-25m14 25v-14m14 14v-30" stroke="#c78a60" strokeWidth="5" strokeLinecap="round"/><rect x="490" y="83" width="101" height="52" rx="12"/><path d="M505 121l15-13 12 6 17-20 13 8 13-9" fill="none" stroke="#8eaa68" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></g>
  </svg>
  {!preview&&<button type="button" className="capy-motion-toggle" aria-pressed={paused} onClick={()=>setPaused(v=>!v)} aria-label={paused?'Bật chuyển động Capypara':'Tạm dừng chuyển động Capypara'} title={paused?'Bật chuyển động':'Tạm dừng chuyển động'}>{paused?'▶':'Ⅱ'}</button>}
 </div>;
}

/** Small illustrations for navigation; standard icons remain available for precise controls. */
const capyIconPoses:Partial<Record<string,CapyPose>>={database:'search',analytics:'laptop',calculate:'shock',auto_awesome:'book',newspaper:'news',search:'search',settings:'carrot',language:'book',person:'tea',palette:'grass',accessibility_new:'carrot',info:'book',monitoring:'shock',eco:'grass',menu_book:'book',bar_chart:'shock',show_chart:'laptop',description:'news',insights:'shock',home:'grass'};
export function capyIconPose(name:string){return capyIconPoses[name]}
