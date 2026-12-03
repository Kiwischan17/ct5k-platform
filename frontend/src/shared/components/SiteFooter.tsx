import {Link} from 'react-router-dom';
import {Brand} from './ui';
import {modules} from '../../app/modules';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-intro">
        <Link to="/" aria-label="CT5K Platform — Trang chủ"><Brand/></Link>
        <p>Hiểu thị trường, khám phá dữ liệu và mở rộng góc nhìn cùng CT5K.</p>
      </div>
      <nav className="footer-group" aria-label="Khám phá nền tảng">
        <h2>Khám phá</h2>
        {modules.map(module => (
          <Link key={module.path} to={module.path}>
            {module.path === '/datasets' ? 'Kho dữ liệu' : module.name}
          </Link>
        ))}
        <Link to="/about">Giới thiệu</Link>
      </nav>
      <div className="footer-bottom">
        <small className="footer-credit">
          <span>© 2026 CT5K Platform.</span>{' '}
          <span>Phát triển bởi Cơm Tấm 5 Kí.</span>
        </small>
        <Link to="/">Về trang chủ <span aria-hidden="true">↑</span></Link>
      </div>
    </footer>
  );
}
