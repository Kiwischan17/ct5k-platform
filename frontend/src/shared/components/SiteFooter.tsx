import {Link} from 'react-router-dom';
import {Brand} from './ui';
import {modules} from '../../app/modules';

export default function SiteFooter(){
 return <footer className="site-footer">
  <div className="footer-intro">
   <Link to="/" aria-label="CT5K Platform — Trang chủ"><Brand/></Link>
   <p>Hiểu thị trường, khám phá dữ liệu và mở rộng góc nhìn cùng CT5K.</p>
  </div>
  <nav className="footer-group" aria-label="Khám phá nền tảng">
   <h2>Khám phá</h2>
   {modules.map(m=><Link key={m.path} to={m.path}>{m.path==='/datasets'?'Kho dữ liệu':m.name}</Link>)}
  </nav>
  <div className="footer-group footer-about">
   <h2>Về CT5K</h2>
   <Link to="/about">Giới thiệu</Link>
   <p>Phát triển bởi<br/><strong>Cơm Tấm 5 Kí</strong></p>
  </div>
  <div className="footer-bottom"><small>© 2026 CT5K Platform. Cơm Tấm 5 Kí.</small><Link to="/">Về trang chủ <span aria-hidden="true">↑</span></Link></div>
 </footer>;
}
