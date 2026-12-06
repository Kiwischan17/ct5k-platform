import {Link} from 'react-router-dom';
import {useEffect,useState} from 'react';
import {modules} from '../../app/modules';
import {Glyph} from '../../shared/components/ui';
import ModuleArt from '../../shared/components/ModuleArt';
import Tami from '../../shared/components/Tami';
import './about.css';

type Member={id:string;name:string;role:string;studentId?:string;photo?:string};
const members:Member[]=[
 {id:'ky-quyen',photo:'/brand/team/ky-quyen.webp?v=019f9b78',name:'Lê Trương Kỳ Quyên',studentId:'K244131531',role:'Định hướng dự án, thiết kế và phát triển hệ thống web, cấu hình và tinh chỉnh AI, thiết kế đầu ra các module'},
 {id:'hoai-thi',photo:'/brand/team/hoai-thi.webp?v=03d259a0',name:'Nguyễn Thị Hoài Thi',studentId:'K244131535',role:'Tami (M4): Nghiên cứu và xây dựng nội dung chuyên môn cho trợ lý AI; thiết kế bài trình bày'},
 {id:'thanh-tam',photo:'/brand/team/thanh-tam.webp',name:'Trương Thị Thanh Tâm',studentId:'K244191986',role:'DataHub (M1): Nghiên cứu và xây dựng nội dung chuyên môn cho thư viện dữ liệu; thiết kế bài trình bày'},
 {id:'phuong-linh',photo:'/brand/team/phuong-linh.webp?v=aa1273cd',name:'Phạm Lê Phương Linh',studentId:'K244131511',role:'MetricLab (SPI): Xây dựng cơ sở phương pháp, triển khai thuật toán SPI và chuẩn hóa trình bày'},
 {id:'trung-kien',photo:'/brand/team/trung-kien.webp?v=81e4f4ea',name:'Nguyễn Trung Kiên',studentId:'K244131509',role:'MetricLab (ESG): Xây dựng nội dung và cơ sở nghiên cứu đánh giá ESG'}
];
function MemberCard({member}:{member:Member}){
 const [failed,setFailed]=useState(false);
 return <article className="ct-about-member" data-member={member.id}><div className="ct-about-member-photo">{member.photo&&!failed?<img src={member.photo} alt={member.name} width={480} height={600} loading="lazy" decoding="async" onError={()=>setFailed(true)}/>:<div className="ct-about-member-placeholder" aria-hidden="true"><Glyph name="person"/></div>}</div><div className="ct-team-caption"><h3 translate="no">{member.name}</h3><div className="ct-about-member-id"><span>MSSV</span><span translate="no">{member.studentId??"—"}</span></div><p>{member.role}</p></div></article>
}

const values=[
 {icon:'verified',title:'Tin cậy',description:'Tôn trọng dữ liệu gốc, minh bạch nguồn công bố và giới hạn của phương pháp.'},
 {icon:'lightbulb',title:'Đổi mới',description:'Kết hợp tư duy kinh tế, toán ứng dụng và công nghệ để mở rộng khả năng phân tích.'},
 {icon:'diversity_3',title:'Dễ tiếp cận',description:'Đưa công cụ dữ liệu đến gần hơn với người học, nhà nghiên cứu và người ra quyết định.'}
];
const journey=[
 {name:'Khởi nguồn',title:'Từ câu hỏi nghiên cứu',body:'Làm thế nào để tìm kiếm, đối chiếu và sử dụng dữ liệu kinh tế Việt Nam thuận tiện hơn? CT5K bắt đầu từ nhu cầu kết nối những bước thường được thực hiện trên nhiều công cụ riêng lẻ.'},
 {name:'Nền tảng',title:'Kết nối dữ liệu và phân tích',body:'DataHub và DataLab kết nối việc tra cứu nguồn với tiền xử lý, khảo sát, thống kê, trực quan hóa và xây dựng Dashboard.'},
 {name:'Mở rộng',title:'Đưa phân tích vào bối cảnh',body:'MetricLab, Tami và News mở rộng không gian làm việc với mô hình nghiên cứu, trợ lý AI và thông tin thị trường.'},
 {name:'Hướng tới',title:'Một không gian nghiên cứu mở',body:'Tiếp tục hoàn thiện chất lượng dữ liệu, khả năng sử dụng, phương pháp phân tích và trải nghiệm chia sẻ kết quả.'}
];
function AboutArt(){return <div className="ct-about-art" aria-hidden="true"><div className="ct-about-art-ring"/><div className="ct-about-art-ring second"/><div className="ct-about-art-card first"><ModuleArt kind="datahub"/></div><div className="ct-about-art-card second"><ModuleArt kind="datalab"/></div><div className="ct-about-art-card third"><ModuleArt kind="metriclab"/></div><div className="ct-about-art-mark"><img src="/brand/logo.svg" alt=""/></div></div>}
export default function About(){
 useEffect(()=>{const previous=document.title;document.title='Về chúng tôi | CT5K Platform';return()=>{document.title=previous}},[]);
 return <article className="ct-about">
  <section className="ct-about-hero"><div className="ct-about-wrap ct-about-hero-grid"><div className="ct-about-intro"><span className="ct-about-kicker">VỀ CHÚNG TÔI</span><h1>Hiểu dữ liệu.<br/><span>Hiểu thị trường.</span></h1><p>CT5K Platform là nền tảng tích hợp dữ liệu và phân tích kinh tế, tập trung vào thị trường Việt Nam. Chúng tôi kết nối nguồn thông tin, phương pháp định lượng và công cụ trực quan trong một không gian nghiên cứu thống nhất.</p><p>Được phát triển bởi nhóm Cơm Tấm 5 Kí, CT5K hướng tới việc giúp người dùng tiếp cận dữ liệu thuận tiện hơn và đưa ra nhận định có cơ sở.</p><Link className="ct-about-primary" to="/datasets">Khám phá nền tảng <Glyph name="arrow_forward"/></Link></div><AboutArt/></div></section>
  <section className="ct-about-section ct-about-wrap"><div className="ct-about-section-head"><span className="ct-about-kicker">NĂNG LỰC CỐT LÕI</span><h2>CT5K có thể giúp bạn như thế nào?</h2></div><div className="ct-about-capabilities">
   <div><ModuleArt kind="datahub"/><h3>Tiếp cận dữ liệu</h3><p>Khám phá các bộ dữ liệu kinh tế theo lĩnh vực, chỉ tiêu và thời gian; đối chiếu với nguồn công bố.</p><Link to="/datasets">DataHub <Glyph name="arrow_forward"/></Link></div>
   <div><ModuleArt kind="datalab"/><h3>Phân tích trực quan</h3><p>Nhập và xử lý dữ liệu, thực hiện thống kê, xây dựng biểu đồ và xuất Dashboard phục vụ nghiên cứu.</p><Link to="/analytics">DataLab <Glyph name="arrow_forward"/></Link></div>
   <div><ModuleArt kind="metriclab"/><h3>Đánh giá có cơ sở</h3><p>Khám phá kết quả mô hình SPI và ESG, đọc các tiêu chí, phương pháp và giới hạn nghiên cứu.</p><Link to="/evaluation">MetricLab <Glyph name="arrow_forward"/></Link></div>
  </div></section>
  <section className="ct-about-statement"><div className="ct-about-wrap ct-about-statement-grid"><div><span className="ct-about-kicker">SỨ MỆNH</span><h2>Biến dữ liệu thành hiểu biết.<br/>Biến hiểu biết thành quyết định.</h2><p>Không chỉ cung cấp con số, CT5K mong muốn giúp người dùng hiểu bối cảnh, đặt câu hỏi đúng và lựa chọn phương pháp phân tích phù hợp.</p></div><div className="ct-about-statement-art"><Tami variant="analytics" size={218}/></div></div></section>
  <section className="ct-about-section ct-about-wrap"><div className="ct-about-section-head"><span className="ct-about-kicker">GIÁ TRỊ CỐT LÕI</span><h2>Điều chúng tôi theo đuổi</h2></div><div className="ct-about-values">{values.map(v=><div key={v.icon}><span className="ct-about-value-icon"><Glyph name={v.icon}/></span><h3>{v.title}</h3><p>{v.description}</p></div>)}</div></section>
  <section className="ct-about-journey"><div className="ct-about-wrap ct-about-section ct-about-journey-grid"><div><span className="ct-about-kicker">CÂU CHUYỆN CT5K</span><h2>Hành trình từ ý tưởng đến nền tảng</h2><p>Được định hình từ nhu cầu nghiên cứu và thực hành phân tích kinh tế, CT5K là sự kết nối giữa dữ liệu, phương pháp và trải nghiệm người dùng.</p></div><div className="ct-about-timeline">{journey.map((v,i)=><section key={v.name}><span className="ct-about-step">{String(i+1).padStart(2,'0')}</span><div><span className="ct-about-kicker">{v.name}</span><h3>{v.title}</h3><p>{v.body}</p></div></section>)}</div></div></section>
  <section className="ct-about-section ct-about-wrap"><div className="ct-about-section-head"><span className="ct-about-kicker">HỆ SINH THÁI</span><h2>Một nền tảng, năm không gian làm việc</h2></div><div className="ct-about-modules">{modules.map(m=><Link key={m.path} to={m.path}><span className="ct-about-module-icon"><Glyph name={m.icon}/></span><div><strong>{m.name}</strong><span>{m.title}</span></div><Glyph name="arrow_forward"/></Link>)}</div></section>
  <section className="ct-about-team ct-team-editorial"><div className="ct-about-wrap"><header className="ct-team-masthead"><div><span className="ct-about-kicker">ĐỘI NGŨ PHÁT TRIỂN</span><h2>Cơm Tấm<br/><em>5 Kí.</em></h2></div><div className="ct-team-intro"><img src="/brand/logo.svg" alt="CT5K"/><p>CT5K Platform là dự án của nhóm Cơm Tấm 5 Kí, với định hướng kết hợp kiến thức kinh tế, phương pháp định lượng và công nghệ dữ liệu.</p><a className="ct-about-text-link" href="https://github.com/Kiwischan17/ct5k-platform" target="_blank" rel="noreferrer">Khám phá dự án <Glyph name="open_in_new"/></a></div></header><div className="ct-about-members" aria-label="Thành viên nhóm">{members.map(member=><MemberCard key={member.id} member={member}/>)}</div></div></section>
  <section className="ct-about-cta"><div className="ct-about-wrap"><h2>Dữ liệu đầy ví, ý tưởng hết ý.</h2><Link className="ct-about-primary" to="/analytics">Bắt đầu phân tích <Glyph name="arrow_forward"/></Link></div></section>
 </article>
}
