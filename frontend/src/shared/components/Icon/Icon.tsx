import type { CSSProperties, HTMLAttributes } from 'react';
import 'material-symbols/rounded.css';
import { iconRegistry, type IconName } from './iconRegistry';
import '../../styles/icons.css';

export type IconProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  name: IconName;
  size?: 16 | 20 | 24 | 32 | 48;
  active?: boolean;
  label?: string;
};
export function Icon({ name, size = 24, active = false, label, className = '', style, ...props }: IconProps) {
  const iconStyle = {
    ...style,
    '--ct5k-icon-size': `${size}px`,
    '--ct5k-icon-opsz': Math.max(20, size),
    '--ct5k-icon-fill': active ? 1 : 0,
  } as CSSProperties;
  return <span {...props} className={['material-symbols-rounded', 'ct5k-icon', active ? 'ct5k-icon--active' : '', className].join(' ')} style={iconStyle} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>{iconRegistry[name]}</span>;
}
