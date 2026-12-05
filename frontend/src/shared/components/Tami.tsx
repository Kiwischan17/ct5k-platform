import {useState} from 'react';
import './tami.css';
import {usePreferences} from '../preferences/preferences';
import {CapySticker,type CapyPose} from './CapyArt';

export const tamiVariants = ['default','icon','focused','thinking','surprised','success','wink','analytics','search','report'] as const;
export type TamiVariant = typeof tamiVariants[number];
type Props = {variant?:TamiVariant; size?:number; className?:string; decorative?:boolean; animated?:boolean; hideIfMissing?:boolean};

/** Minimal, deterministic fallback for compact UI. The illustration files are the approved artwork. */
function FallbackIcon({size}:{size:number}) {
 return <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <path d="M9 26Q12 16 19 18Q23 10 31 16Q39 9 45 17Q54 15 56 26" fill="#FFF2DA" stroke="#1B365D" strokeWidth="2.5" strokeLinejoin="round"/>
  <path d="M20 16Q22 9 32 10L38 13L32 23L21 22Z" fill="#BA7746" stroke="#1B365D" strokeWidth="1.6" strokeLinejoin="round"/>
  <path d="M25 13L30 17" stroke="#855232" strokeWidth="1.8" strokeLinecap="round"/>
  <path d="M35 13L43 12L47 21L38 23Z" fill="#F4C96F" stroke="#1B365D" strokeWidth="1.6" strokeLinejoin="round"/>
  <ellipse cx="47" cy="21" rx="7" ry="5" fill="#fff"/><circle cx="48" cy="21" r="3.5" fill="#F9B846"/>
  <path d="M10 26Q32 32 54 26L51 43Q48 56 32 56Q16 56 13 43Z" fill="#FFFFFF" stroke="#1B365D" strokeWidth="2.5" strokeLinejoin="round"/>
  <rect x="5" y="31" width="9" height="16" rx="4.5" fill="#60C1E5" stroke="#1B365D" strokeWidth="2"/>
  <rect x="50" y="31" width="9" height="16" rx="4.5" fill="#60C1E5" stroke="#1B365D" strokeWidth="2"/>
  <rect x="17" y="32" width="30" height="18" rx="8" fill="#1B365D"/>
  <path d="M22 42Q25 37 28 42M36 42Q39 37 42 42" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round"/>
 </svg>;
}

export default function Tami({variant='icon',size=40,className='',decorative=true,animated=false,hideIfMissing=false}:Props){
 const [failed,setFailed]=useState<string[]>([]);
 const {prefs}=usePreferences();
 const poses:Record<TamiVariant,CapyPose>={default:'tea',icon:'grass',focused:'laptop',thinking:'book',surprised:'carrot',success:'carrot',wink:'grass',analytics:'laptop',search:'search',report:'book'};
 if(prefs.theme==='capypara'&&decorative)return <span className={'ct-tami '+className} style={{width:size}} aria-hidden="true"><CapySticker pose={poses[variant]} animated={animated||size>=100}/></span>;
 const isMissing=failed.includes(variant);
 if(isMissing&&hideIfMissing)return null;
 return <span className={'ct-tami '+(animated?'ct-tami-motion ':'')+className} style={{width:size}} role={decorative?undefined:'img'} aria-hidden={decorative?true:undefined} aria-label={decorative?undefined:'Tami, trợ lý dữ liệu CT5K'}>
  {isMissing?<FallbackIcon size={size}/>:<img src={'/brand/tami/tami-'+variant+'.webp'} alt="" width={size} decoding="async" draggable={false} onError={()=>setFailed(old=>old.includes(variant)?old:[...old,variant])}/>}
 </span>;
}
