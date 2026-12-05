import {Link} from 'react-router-dom';
import {useState} from 'react';
import {modules} from '../../app/modules';
import {Glyph} from '../../shared/components/ui';
import {usePreferences} from '../../shared/preferences/preferences';
import {CapyHero,CapySticker} from '../../shared/components/CapyArt';
import {CapyBrandSticker,type CapyBrand} from '../../shared/components/CapyBrandSticker';
import Tami from '../../shared/components/Tami';
const slides=[
 {first:'Dữ liệu đầy ví,',second:'Ý tưởng hết ý',body:'Khám phá dữ liệu kinh tế Việt Nam, phân tích và đưa ra quyết định có cơ sở.',path:'/datasets',cta:'Khám phá dữ liệu'},
 {first:'Góc nhìn mới',second:'Từ những con số',body:'Làm việc với dữ liệu CT5K hoặc dữ liệu của bạn trong không gian phân tích linh hoạt.',path:'/analytics',cta:'Bắt đầu phân tích'},
 {first:'Hiểu biết sâu hơn',second:'Quyết định tự tin hơn',body:'Kết nối dữ liệu, kết quả đánh giá và bối cảnh thị trường.',path:'/evaluation',cta:'Khám phá mô hình'}
];
function BrandArt(){const [failed,setFailed]=useState(false);const {prefs}=usePreferences();if(prefs.theme==='capypara')return <div className="brand-art brand-art-image ct-capy-hero"><CapyHero/></div>;return <div className="brand-art brand-art-image">{failed?<div className="ct-hero-fallback"><Tami size={160}/></div>:<img src="/brand/ct5k-hero.webp" alt="CT5K Platform" width={896} height={555} onError={()=>setFailed(true)} decoding="async" fetchPriority="high"/>}</div>}
export default function Home(){const [slide,setSlide]=useState(0);const {prefs}=usePreferences();const capy=prefs.theme==='capypara';const s=slides[slide];const brands:CapyBrand[]=['datahub','datalab','metriclab','tami','news'];return <div className="home-v2 ct-home-refresh">
 <section className="intro-hero"><div className="intro-copy"><div key={slide} className="ct-hero-message"><span className="ct-home-eyebrow">CT5K PLATFORM</span><h1>{s.first}<br/><em>{s.second}</em></h1><p>{s.body}</p><div className="intro-actions"><Link className="intro-primary" to={s.path}>{s.cta}<Glyph name="arrow_forward"/></Link><Link className="intro-secondary" to={slide===1?'/datasets':'/analytics'}>{slide===1?'Khám phá dữ liệu':'Bắt đầu phân tích'}</Link></div></div><div className="intro-pagination" aria-label="Nội dung giới thiệu">{slides.map((_,i)=><button type="button" key={i} aria-label={'Xem giới thiệu '+(i+1)} aria-pressed={i===slide} onClick={()=>setSlide(i)} className={i===slide?'selected':''}/>)}</div></div><BrandArt/></section>
 <section className="discovery ct-discovery-classic"><div className="ct-home-section-head"><h2>KHÁM PHÁ CT5K</h2></div><div className="discovery-grid">{modules.map((m,i)=><Link className={'discovery-item'+(capy?' capy-editorial-item':'')} key={m.path} to={m.path}>{capy?<span className="capy-home-icon"><CapyBrandSticker kind={brands[i%brands.length]}/></span>:m.path==='/ai-assistant'?<Tami size={28}/>:<Glyph name={m.icon}/>}<div><h3>{m.name}</h3><strong className="ct-classic-module-title">{m.title}</strong><p>{m.desc}</p><Glyph name="arrow_forward"/></div></Link>)}</div></section>
 <section className="home-about"><div className="ct-tami-about"><div><span className="ct-home-eyebrow">CT5K</span><h2>ĐỒNG HÀNH CÙNG NGHIÊN CỨU</h2><p>Tổ chức nguồn dữ liệu, trao đổi cùng AI và tạo báo cáo trong sổ tay nghiên cứu của bạn.</p><Link to="/ai-assistant">Mở sổ tay nghiên cứu <Glyph name="arrow_forward"/></Link></div>{capy?<span className="capy-about-art"><CapySticker pose="tea" animated/></span>:<Tami variant="default" size={180} className="ct-tami-hero" hideIfMissing/>}</div></section>
 </div>}
