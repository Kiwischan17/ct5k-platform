export const topics = {
  macro: {label: 'Kinh tế vĩ mô', icon: 'monitoring', terms: ['kinh te xa hoi', 'gdp', 'cpi', 'lam phat', 'ngan sach']},
  business: {label: 'Doanh nghiệp', icon: 'business', terms: ['doanh nghiep', 'khoi nghiep', 'dang ky kinh doanh', 'dau tu']},
  consumer: {label: 'Tiêu dùng', icon: 'shopping_bag', terms: ['ban le', 'tieu dung', 'mua sam', 'khuyen mai', 'thuong mai dien tu']},
  trade: {label: 'Thương mại', icon: 'local_shipping', terms: ['xuat khau', 'nhap khau', 'xuat nhap khau', 'giao thuong', 'logistics', 'chuoi cung ung']},
  finance: {label: 'Tài chính', icon: 'account_balance', terms: ['lai suat', 'ngan hang', 'ty gia', 'tin dung', 'thanh khoan']},
  policy: {label: 'Chính sách', icon: 'policy', terms: ['nghi dinh', 'nghi quyet', 'chi thi', 'chinh sach', 'quy hoach']},
  general: {label: 'Kinh tế tổng hợp', icon: 'newspaper', terms: []},
  green: {label: 'Phát triển bền vững', icon: 'eco', terms: ['ben vung', 'phat thai', 'tuan hoan', 'carbon', 'esg', 'chuyen doi xanh']},
};

export const industries = {
  economy: 'Tổng hợp',
  retail: 'Bán lẻ và dịch vụ',
  agriculture: 'Nông, lâm, thủy sản',
  manufacturing: 'Công nghiệp chế biến',
  banking: 'Tài chính – ngân hàng',
  energy: 'Năng lượng',
  logistics: 'Vận tải và logistics',
  technology: 'Công nghệ',
};

const industryRules = [
  ['agriculture', ['nong nghiep', 'nong san', 'thuy san', 'ca tra', 'lam san', 'ca phe', 'gao', 'hat tieu']],
  ['energy', ['xang dau', 'dien luc', 'nang luong', 'dien gio', 'nhiet dien']],
  ['banking', ['ngan hang', 'tin dung', 'lai suat', 'ty gia', 'thanh khoan']],
  ['logistics', ['logistics', 'van tai', 'giao nhan', 'chuoi cung ung']],
  ['retail', ['tieu dung', 'ban le', 'mua sam', 'khuyen mai', 'thuong mai dien tu']],
  ['manufacturing', ['che bien', 'che tao', 'bao bi', 'cong nghiep', 'san xuat']],
  ['technology', ['chuyen doi so', 'cong nghe', 'chip', 'du lieu']],
];

export const sources = {
  gov: {
    name: 'Báo Điện tử Chính phủ', short: 'Báo Chính phủ', domain: 'baochinhphu.vn',
    url: 'https://baochinhphu.vn/kinh-te.htm', feed: 'https://baochinhphu.vn/kinh-te.rss',
    imageHosts: ['bcp.cdnchinhphu.vn', 'bcp2.cdnchinhphu.vn', 'tphcm.cdnchinhphu.vn', 'tl.cdnchinhphu.vn'], logo: 'gov.png',
    description: 'Tin kinh tế, điều hành, chính sách và thị trường trong nước.',
  },
  nso: {
    name: 'Cục Thống kê', short: 'Cục Thống kê', domain: 'nso.gov.vn',
    url: 'https://www.nso.gov.vn/bao-cao-tinh-hinh-kinh-te-xa-hoi-hang-thang/', logo: 'nso.png',
    description: 'Báo cáo vĩ mô, số liệu kinh tế – xã hội và công bố thống kê.',
  },
  moit: {
    name: 'Bộ Công Thương', short: 'Bộ Công Thương', domain: 'moit.gov.vn',
    url: 'https://moit.gov.vn/tin-tuc', logo: 'moit.ico', imageHosts: ['moit.gov.vn'],
    description: 'Thông tin thương mại, thị trường ngành hàng và quy định liên quan.',
  },
  vne: {
    name: 'VnExpress Kinh doanh', short: 'VnExpress', domain: 'vnexpress.net',
    url: 'https://vnexpress.net/kinh-doanh', logo: 'vne.png',
    feed: 'https://vnexpress.net/rss/kinh-doanh.rss', rssPage: 'https://vnexpress.net/rss',
    imageHosts: ['vcdn1-kinhdoanh.vnecdn.net'],
    description: 'Tin báo chí về tài chính, doanh nghiệp và thị trường.',
  },
  tuoitre: {
    name: 'Tuổi Trẻ Online', short: 'Tuổi Trẻ', domain: 'tuoitre.vn', logo: 'tuoitre.png',
    url: 'https://tuoitre.vn/kinh-doanh.htm', feed: 'https://tuoitre.vn/kinh-doanh.rss',
    rssPage: 'https://tuoitre.vn/rss.htm', imageHosts: ['cdn2.tuoitre.vn'],
    description: 'Kinh doanh, doanh nghiệp, tài chính và mua sắm trong nước.',
  },
  congthuong: {
    name: 'Báo Công Thương', short: 'Báo Công Thương', domain: 'congthuong.vn', logo: 'congthuong.png',
    url: 'https://congthuong.vn/thi-truong-7.html', feed: 'https://congthuong.vn/rss/thi-truong.rss',
    rssPage: 'https://congthuong.vn/rss', imageHosts: ['cdn-i2.congthuong.vn'],
    description: 'Thị trường hàng hóa, nông sản, sức mua và giá cả.',
  },
  vneconomy: {
    name: 'VnEconomy', short: 'VnEconomy', domain: 'vneconomy.vn', logo: 'vneconomy.ico',
    url: 'https://vneconomy.vn/thi-truong', feed: 'https://vneconomy.vn/thi-truong.rss',
    rssPage: 'https://vneconomy.vn/rss.html', imageHosts: ['premedia.vneconomy.vn'],
    description: 'Sản xuất, thương mại, xuất nhập khẩu và thị trường ngành hàng.',
  },
  dantri: {
    name: 'Báo Dân trí', short: 'Dân trí', domain: 'dantri.com.vn', logo: 'dantri.ico',
    url: 'https://dantri.com.vn/kinh-doanh.htm', feed: 'https://dantri.com.vn/rss/kinh-doanh.rss',
    rssPage: 'https://dantri.com.vn/rss.htm', imageHosts: ['cdnphoto.dantri.com.vn'],
    description: 'Doanh nghiệp, đầu tư, tài chính cá nhân và giá cả.',
  },
  thanhnien: {
    name: 'Báo Thanh Niên', short: 'Thanh Niên', domain: 'thanhnien.vn', logo: 'thanhnien.png',
    url: 'https://thanhnien.vn/kinh-te.htm', feed: 'https://thanhnien.vn/rss/kinh-te.rss',
    rssPage: 'https://thanhnien.vn/rss.html', imageHosts: ['images2.thanhnien.vn'],
    description: 'Chính sách kinh tế, thị trường, doanh nghiệp và kinh tế xanh.',
  },
  vietnamnet: {
    name: 'Báo VietNamNet', short: 'VietNamNet', domain: 'vietnamnet.vn', logo: 'vietnamnet.png',
    url: 'https://vietnamnet.vn/kinh-doanh', feed: 'https://vietnamnet.vn/kinh-doanh.rss',
    rssPage: 'https://vnn.vietnamnet.vn/rss/', imageHosts: ['static-images.vnncdn.net', 'static2-images.vnncdn.net'],
    feedByteLimit: 2_000_000,
    description: 'Kinh doanh, giá thị trường, tài chính và đầu tư.',
  },
};

export function fold(value) {
  return String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const matches = (text, terms) => terms.some(term => text.includes(` ${term} `));

export function classify(title) {
  const text = ` ${fold(title)} `;
  const tags = Object.entries(topics).filter(([, entry]) => matches(text, entry.terms)).map(([id]) => id);
  const industry = industryRules.find(([, terms]) => matches(text, terms))?.[0] ?? 'economy';
  return {topics: tags.length ? tags : ['general'], industry};
}

export function canonicalLink(raw, sourceId) {
  if (typeof raw !== 'string' || !Object.hasOwn(sources, sourceId)) return null;
  try {
    const url = new URL(raw.trim());
    const host = sources[sourceId].domain;
    if (url.protocol !== 'https:' || url.username || url.password || url.port
      || (url.hostname !== host && !url.hostname.endsWith('.' + host))
      || url.pathname === '/') return null;
    for (const name of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid$|gclid$)/i.test(name)) url.searchParams.delete(name);
    }
    url.hash = '';
    return url.href;
  } catch {
    return null;
  }
}

export function publisherImage(raw, sourceId) {
  if (typeof raw !== 'string' || raw.length > 1800 || !Object.hasOwn(sources, sourceId)) return null;
  try {
    const url = new URL(raw.trim());
    const hosts = sources[sourceId].imageHosts ?? [];
    if (url.protocol !== 'https:' || url.username || url.password || url.port
      || !hosts.includes(url.hostname) || !/\.(?:jpe?g|png|webp|avif)$/i.test(url.pathname)) return null;
    url.hash = '';
    return url.href;
  } catch {
    return null;
  }
}
