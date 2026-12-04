import {Link} from 'react-router-dom';
import {Brand,Glyph} from './ui';
import {modules} from '../../app/modules';

export default function SiteFooter() {
  const links=modules.map(m=>({path:m.path,title:m.title}));
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-main">
          <div className="footer-intro">
            <Link to="/" aria-label="CT5K Platform — Trang chủ"><Brand/></Link>
            <p>Hiểu thị trường, khám phá dữ liệu và mở rộng góc nhìn cùng CT5K.</p>
          </div>
          <nav className="footer-group" aria-label="Dữ liệu và phân tích">
            <h2>Dữ liệu và phân tích</h2>
            {links.slice(0,3).map(m=><Link key={m.path} to={m.path}>{m.title}</Link>)}
          </nav>
          <nav className="footer-group" aria-label="Khám phá thị trường">
            <h2>Khám phá thị trường</h2>
            {links.slice(3).map(m=><Link key={m.path} to={m.path}>{m.title}</Link>)}
            <Link to="/about">Giới thiệu CT5K</Link>
          </nav>
        </div>
        <div className="footer-bottom">
          <small className="footer-credit">
            <span>© 2026 CT5K Platform</span>
            <span>Phát triển bởi Cơm Tấm 5 Kí.</span>
          </small>
          <button className="footer-top" type="button" onClick={()=>{const main=document.getElementById('main');if(main?.closest('.app-shell'))main.scrollTo({top:0,behavior:'auto'});else window.scrollTo({top:0,behavior:'auto'});}}>Về đầu trang <Glyph name="arrow_upward"/></button>
        </div>
      </div>
    </footer>
  );
}
