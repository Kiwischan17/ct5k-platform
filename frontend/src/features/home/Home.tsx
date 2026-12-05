import {Link} from 'react-router-dom';
import {useState} from 'react';
import {modules} from '../../app/modules';
import {Glyph} from '../../shared/components/ui';
import Tami from '../../shared/components/Tami';

const descriptions=[
 'Tìm và khai thác dữ liệu kinh tế Việt Nam theo nhu cầu của bạn.',
 'Làm sạch, xử lý và khám phá dữ liệu để tìm ra những điểm đáng chú ý.',
 'Hiểu thêm về ngành và doanh nghiệp qua các mô hình như SPI, ESG.',
 'Đặt câu hỏi, khám phá dữ liệu và tạo báo cáo cùng AI.',
 'Theo dõi tin tức, chính sách và những chuyển động của thị trường.'
];
const slides=[
 {first:'Hiểu thị trường,',second:'bắt đầu từ',accent:'dữ liệu.',body:'Tìm điều bạn cần, khám phá những góc nhìn mới và tự tin hơn với mỗi quyết định.',path:'/datasets',cta:'Khám phá dữ liệu'},
 {first:'Góc nhìn mới,',second:'từ những',accent:'con số.',body:'Dữ liệu của bạn hay dữ liệu từ CT5K - hãy khám phá theo cách phù hợp với bài toán của mình.',path:'/analytics',cta:'Bắt đầu phân tích'},
 {first:'Thêm hiểu biết,',second:'thêm tự tin',accent:'quyết định.',body:'Kết nối dữ liệu, kết quả đánh giá và bối cảnh thị trường để nhìn nhận vấn đề toàn diện hơn.',path:'/evaluation',cta:'Khám phá mô hình'}
];
function Grains({className=''}:{className?:string}) {
 return <svg className={className} viewBox="0 0 56 48" fill="none" aria-hidden="true" focusable="false">
  <path d="M8 21C6 16 11 4 16 2C21 0 20 9 15 16C12 20 9 23 8 21Z" fill="#60C1E5"/>
  <path d="M23 31C23 27 34 15 41 14C47 13 46 19 40 24C33 30 26 34 23 31Z" fill="#60C1E5"/>
  <path d="M31 43C34 39 46 34 51 36C57 39 50 44 42 46C36 47 30 46 31 43Z" fill="#60C1E5"/>
 </svg>
}
function BrandArt(){
 const [failed,setFailed]=useState(false);
 return <div className="brand-art brand-art-image">{failed ? <div className="hero-asset-missing" role="status"></div> : <img src="/brand/ct5k-hero.webp" alt="CT5K Platform - Từ dữ liệu đến quyết định. Dữ liệu, Phân tích, Đánh giá, Trợ lý AI và Thị trường." width={896} height={555} onError={()=>setFailed(true)} decoding="async" fetchPriority="high"/>}</div>;
}
export default function Home(){const [slide,setSlide]=useState(0);const s=slides[slide];return <div className="home-v2"><section className="intro-hero"><div className="intro-copy"><div className="intro-title"><h1><span className="intro-first-line">{s.first}<Grains className="headline-grains"/></span><br/>{s.second} <em>{s.accent}<svg viewBox="0 0 180 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 11Q90 -3 177 8" stroke="#60C1E5" strokeWidth="4" fill="none" strokeLinecap="round"/></svg></em></h1></div><p>{s.body}</p><div className="intro-actions"><Link className="intro-primary" to={s.path}>{s.cta}<Glyph name="arrow_forward"/></Link><Link className="intro-secondary" to={slide===1?'/datasets':'/analytics'}>{slide===1?'Khám phá dữ liệu':'Bắt đầu phân tích'}</Link></div><div className="intro-pagination" aria-label="Nội dung giới thiệu">{slides.map((_,i)=><button type="button" key={i} aria-label={'Xem giới thiệu '+(i+1)} aria-pressed={i===slide} onClick={()=>setSlide(i)} className={i===slide?'selected':''}/>)}</div></div><BrandArt/><svg className="hero-wave" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 23C300 4 515 51 798 32C1100 11 1221 65 1440 22V70H0Z" fill="white"/></svg></section><section className="discovery"><div className="discovery-heading"><Grains className="discovery-grains"/><h2>Bạn muốn khám phá điều gì?</h2></div><div className="discovery-grid">{modules.map((m,i)=><Link className="discovery-item" key={m.path} to={m.path}>{m.path==='/ai-assistant'?<Tami size={28}/>:<Glyph name={m.icon}/>}<div><h3>{m.name}</h3><p>{descriptions[i]}</p><Glyph name="arrow_forward"/></div></Link>)}</div></section><section className="home-about"><svg viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0C170 94 265 28 420 66S743 182 958 101S1244 4 1440 19V170H0Z" fill="#F0F8FC"/><path d="M890 170C1130 78 1240 6 1440 8V170Z" fill="#A0E0EF" opacity=".35"/></svg><div className="ct-tami-about"><div><h2>Một nền tảng, nhiều cách khám phá.</h2><p>Tra cứu dữ liệu kinh tế, phân tích và theo dõi tin thị trường Việt Nam.</p><Link to="/about">Tìm hiểu về CT5K <Glyph name="arrow_forward"/></Link></div><Tami variant="default" size={210} className="ct-tami-hero" hideIfMissing/></div></section></div>}
