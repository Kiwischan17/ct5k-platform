import {normalize,type Metadata} from '../datasets/dataSource';
const stop=new Set('cho toi hay vui long biet bao nhieu nam viet nam phan tich du lieu cua cac theo trong giai doan bieu do ve nhan xet danh gia ket qua tang truong so sanh tu den va co la nao mot nhung nay'.split(' '));
const tokens=(s:string)=>[...new Set(normalize(s).split(/[^a-z0-9]+/).filter(w=>w.length>=2&&!stop.has(w)&&!/^\d+$/.test(w)))];
export function discoveryScore(q:string,m:Metadata){
 const query=normalize(q),title=normalize(m.title),words=tokens(q),primary=new Set(tokens(m.title+' '+m.indicators.join(' '))),secondary=new Set(tokens(m.description));
 if(query.includes(m.id)||m.tableCode&&query.includes(m.tableCode.toLowerCase()))return 100;
 if(title.length>10&&query.includes(title))return 90;
 if(m.id==='wdi-ny-gdp-mktp-cd'&&/\bgdp\b/.test(query)&&!/(binh quan|dau nguoi|tang truong|toc do|thuc|gia co dinh|ppp|suc mua|ty trong|phan tram)/.test(query))return 75;
 // The V05.01 table measures registrations, not firm revenue, profit or exits.
 if(m.id==='nso-v05-01'&&/doanh nghiep/.test(query)&&/(thanh lap|dang ky)/.test(query)&&!/(doanh thu|loi nhuan|rut lui|giai the)/.test(query))return 80;
 const hits=words.filter(w=>primary.has(w)).length;
 if(hits<2||hits/Math.max(1,words.length)<.4)return 0;
 return hits*3+words.filter(w=>secondary.has(w)).length;
}
export function discover(q:string,catalog:Metadata[]){
 const ranked=catalog.map(m=>({m,score:discoveryScore(q,m)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 if(!ranked.length)return [];
 // Avoid silently selecting among equally plausible tables.
 return ranked[0].score>=80?[ranked[0].m]:ranked.length===1||ranked[0].score>=ranked[1].score+3?[ranked[0].m]:[];
}
export const requestedYears=(q:string)=>[...new Set((normalize(q).match(/\b(?:19|20)\d{2}\b/g)??[]).map(Number))].sort((a,b)=>a-b);
export const factualRequest=(q:string)=>/(bao nhieu|so lieu|tra cuu|gia tri|doanh thu|loi nhuan|thong ke|bieu do|xep hang)/.test(normalize(q));
export const methodRequest=(q:string)=>/(dong y|nhan dinh|chac chan|phan bien|khai niem|khac nhau|de xuat.*mo hinh|quy trinh kiem dinh)/.test(normalize(q));
