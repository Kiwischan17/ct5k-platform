import type {ButtonHTMLAttributes,ReactNode} from 'react';
export function Glyph({name}:{name:string}){return <span className="material-symbols-rounded glyph" aria-hidden="true">{name}</span>}
export function Button({children,className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>){return <button className={'button '+className} {...props}>{children}</button>}
export function EmptyState({title,children}:{title:string;children:ReactNode}){return <div className="empty-state"><Glyph name="info"/><h3>{title}</h3><p>{children}</p></div>}
export function Brand(){return <span className="brand-lockup"><img src="/brand/logo.svg" alt="" width="64" height="43"/><span><span className="brand-name">CT5K Platform</span><small>Từ dữ liệu đến quyết định</small></span></span>}