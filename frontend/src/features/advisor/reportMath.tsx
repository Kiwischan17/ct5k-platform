import {createElement,type ReactNode} from 'react';
type M={tag:string;text?:string;children?:M[]};
const symbol:Record<string,string>={times:'×',cdot:'·',div:'÷',pm:'±',le:'≤',leq:'≤',ge:'≥',geq:'≥',neq:'≠',approx:'≈',infty:'∞',sum:'∑',prod:'∏',int:'∫',alpha:'α',beta:'β',gamma:'γ',delta:'δ',Delta:'Δ',epsilon:'ε',theta:'θ',lambda:'λ',mu:'μ',sigma:'σ',Sigma:'Σ',rho:'ρ',pi:'π',phi:'φ',rightarrow:'→',uparrow:'↑',downarrow:'↓',ldots:'…',log:'log',ln:'ln',exp:'exp',lim:'lim'};
const node=(tag:string,children:M[]):M=>({tag,children});
const txt=(tag:string,text:string):M=>({tag,text});
function parse(s:string):M{
 let i=0,depth=0;
 function group():M{while(i<s.length&&/\s/.test(s[i]))i++;if(s[i]==='{'){i++;return sequence('}')}return atom()}
 function atom():M{if(i>=s.length)return txt('mtext','');const c=s[i++];if(c==='{')return sequence('}');if(c==='\\'){const cmd=s.slice(i).match(/^[a-zA-Z]+/)?.[0]??s[i]??'';i+=cmd.length;if(['frac','dfrac','tfrac'].includes(cmd))return node('mfrac',[group(),group()]);if(cmd==='sqrt')return node('msqrt',[group()]);if(['text','mathrm','mathbf','operatorname','mathit'].includes(cmd)){if(s[i]==='{'){const end=s.indexOf('}',i+1);if(end>=0){const v=s.slice(i+1,end);i=end+1;return txt('mtext',v)}}return group()}if(['left','right','big','Big'].includes(cmd))return atom();if([',',';','!','quad','qquad',' '].includes(cmd))return txt('mtext',' ');return txt('mo',symbol[cmd]??(cmd.length===1?cmd:'\\'+cmd))}if(/\d/.test(c)){const n=s.slice(i).match(/^[\d.]*/)?.[0]??'';i+=n.length;return txt('mn',c+n)}return txt(/[a-zA-Z\u0370-\u03ff]/.test(c)?'mi':'mo',c)}
 function sequence(end?:string):M{if(++depth>32){i=s.length;return txt('mtext',s)}const items:M[]=[];while(i<s.length){if(end&&s[i]===end){i++;break}if(/\s/.test(s[i])){i++;continue}let n=atom(),sub:M|undefined,sup:M|undefined;while(s[i]==='_'||s[i]==='^'){const k=s[i++],v=group();if(k==='_')sub=v;else sup=v}if(sub&&sup)n=node('msubsup',[n,sub,sup]);else if(sub)n=node('msub',[n,sub]);else if(sup)n=node('msup',[n,sup]);items.push(n)}depth--;return node('mrow',items)}
 return sequence()
}
function render(n:M,k:number):ReactNode{return createElement(n.tag,{key:k},n.text??n.children?.map(render))}
function plain(n:M):string{const a=n.children??[];if(n.tag==='mfrac')return '('+plain(a[0])+') / ('+plain(a[1])+')';if(n.tag==='msqrt')return '√('+plain(a[0])+')';if(n.tag==='msub')return plain(a[0])+'_('+plain(a[1])+')';if(n.tag==='msup')return plain(a[0])+'^('+plain(a[1])+')';if(n.tag==='msubsup')return plain(a[0])+'_('+plain(a[1])+')^('+plain(a[2])+')';return n.text??a.map(plain).join('')}
export const mathPattern=/(\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g;
export const isMath=(s:string)=>s.startsWith('\\[')||s.startsWith('\\(')||s.startsWith('$');
const unwrap=(s:string)=>s.startsWith('$$')||s.startsWith('\\')?s.slice(2,-2):s.slice(1,-1);
export function MathFormula({source}:{source:string}){const block=source.startsWith('$$')||source.startsWith('\\[');const formula=unwrap(source);return <span className={'m4-math'+(block?' m4-math-block':'')} translate="no">{createElement('math',{display:block?'block':'inline','aria-label':formula},render(parse(formula),0))}</span>}
export function mathPlainText(s:string){return s.replace(mathPattern,m=>plain(parse(unwrap(m))))}
