import type { SVGProps } from 'react';
import { iconRegistry, type IconName } from './iconRegistry';
import '../../styles/icons.css';
export type IconProps = Omit<SVGProps<SVGSVGElement>, 'name' | 'children' | 'width' | 'height' | 'viewBox'> & { name: IconName; size?: 16 | 20 | 24 | 32 | 48; active?: boolean; label?: string };
export function Icon({name, size=24, active=false, label, className='', ...props}: IconProps) {
  return <svg {...props} className={['ct5k-icon', active ? 'ct5k-icon--active' : '', className].join(' ')} width={size} height={size} viewBox="0 -960 960 960" focusable="false" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>{iconRegistry[name].map((d,i)=><path key={i} d={d}/>)}</svg>;
}
