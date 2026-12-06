import {fmt, numeric, stats, vals} from '../analytics/engine';
import {normalize, options, type Observation} from '../datasets/dataSource';
import {tableFields, type Source, type TableSource} from './sources';

export type Operation = 'lookup' | 'compare' | 'trend' | 'summary' | 'guide';
export type Citation = {id: string; title: string; publisher: string; reference?: string; href?: string};
export type Evidence = {label: string; value: number | string; citation: Citation};
export type Answer = {
  datasetId: string;
  source: Citation;
  title: string;
  text: string;
  evidence: Evidence[];
  limits: string[];
  next: string[];
  chart?: 'line' | 'bar';
  context?: {group: string; metric: string};
  ai?: string;
  seriesProfile?: import('./verifiedResponse').SeriesProfile;
  alignment?: import('./verifiedResponse').Alignment;
  researchProfile?: import('./researchTools').ResearchProfile;
  sectorProfile?: {years:number[];unit:string;records:{name:string;values:number[];cagr:number|null;mean:number|null;sd:number|null;rates:number[];refs:string[]}[]};
};
type Preferences = {
  operation?: Operation; metric?: string;
  dimension?: string; group?: string;
  previous?: Answer['context'];
};

const formatPercent = new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 2});
const semantic = (value: unknown) => normalize(value).replace(/[^a-z0-9]+/g, ' ').trim();
const contains = (text: string, phrase: string) => ` ${text} `.includes(` ${phrase} `);
const comparison = /\b(so sanh|thay doi|chenh lech|ti le tang|ty le tang|tang bao nhieu|giam bao nhieu|tang truong|so voi|tang hay giam|tang bao nhieu phan tram)\b/;
const trend = /\b(ve bieu do|truc quan hoa|xu huong|qua cac nam|qua thoi gian|dien bien|giai doan|chuoi so lieu)\b/;
const summary = /\b(tom tat|mo ta|thong ke|trung binh|gia tri lon nhat|gia tri nho nhat)\b/;
const lookup = /\b(bao nhieu|may|tra cuu|gia tri|la gi|con nam)\b/;
const unsupported = /\b(du bao|du doan|nguyen nhan|tai sao|chung minh|tuong quan|hoi quy|kiem dinh|cong thuc excel|co phieu|xep hang|thi phan)\b/;

function sourceRef(source: Source, reference?: string): Citation {
  const metadata = source.kind === 'table' ? source.metadata : undefined;
  return {id: source.id, title: source.title, publisher: source.publisher, reference,
    href: metadata ? `/datasets/${encodeURIComponent(metadata.id)}` : undefined};
}

function result(source: Source, title: string, text: string, evidence: Evidence[] = [],
  limits: string[] = [], next: string[] = []): Answer {
  return {datasetId: source.id, source: sourceRef(source), title, text, evidence, limits, next};
}

function pickGroups(question: string, labels: string[]) {
  const full = labels.map(label => ({label, name: semantic(label)}))
    .filter(item => item.name && contains(question, item.name))
    .sort((a, b) => b.name.length - a.name.length);
  return full.filter(item => !full.some(other => other !== item && other.name.length > item.name.length
    && contains(other.name, item.name))).map(item => item.label);
}

function documentAnswer(sources: Source[], question: string, fallback: Source): Answer {
  const noise = new Set(['theo', 'tai', 'lieu', 'trong', 'bang', 'cho', 'biet', 'khong', 'phan', 'tich', 'dieu', 'nhung', 'nhu', 'cua', 'nao', 'can', 'hoi', 'giup', 'giua', 'noi', 'dung', 'tom', 'tat']);
  const words = [...new Set(semantic(question).split(' ').filter(word => word.length >= 3 && !noise.has(word)))];
  const hits = sources.flatMap(source => source.kind === 'document' ? source.passages.map(passage => {
    const text = semantic(passage.text);
    return {
      citation: sourceRef(source, passage.location), label: passage.location, value: passage.text,
      score: words.filter(word => contains(text, word)).length,
    };
  }) : []).filter(passage => passage.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
  return result(fallback, hits.length ? 'Trích đoạn liên quan' : 'Chưa tìm thấy đoạn phù hợp',
    hits.length ? 'Các đoạn dưới đây khớp với từ khóa trong câu hỏi. Bạn có thể mở bản gốc để đọc đủ ngữ cảnh.'
      : 'Hãy hỏi theo một thuật ngữ, tên riêng hoặc cụm từ xuất hiện trong tài liệu.',
    hits.map(({score: _score, ...hit}) => hit),
    ['Trích đoạn được tìm theo từ khóa. Kết luận cần đối chiếu với nội dung đầy đủ của nguồn.']);
}

function evidenceFor(source: TableSource, rows: Observation[], metric: string, label: (row: Observation, index: number) => string) {
  return rows.flatMap((row, index) => {
    const value = numeric(row[metric]);
    return value === null ? [] : [{
      label: label(row, index), value,
      citation: sourceRef(source, String(row.sourceCell ?? label(row, index))),
    }];
  });
}

function change(evidence: Evidence[], unit: string) {
  const first = Number(evidence[0].value), last = Number(evidence.at(-1)!.value);
  const delta = last - first;
  const base = `Từ ${evidence[0].label} (${fmt(first)}) đến ${evidence.at(-1)!.label} (${fmt(last)}), chỉ tiêu `;
  if (delta === 0) return base + 'giữ nguyên.';
  const movement = `${delta > 0 ? 'tăng' : 'giảm'} ${fmt(Math.abs(delta))}${unit ? ' ' + unit.toLowerCase() : ''}`;
  const rate = first > 0 ? ` (${formatPercent.format(Math.abs(100 * delta / first))}%)` : '';
  return base + movement + rate + '.';
}

export function analyze(sources: Source[], activeId: string, question: string, preferences: Preferences = {}): Answer {
  const source = sources.find(item => item.id === activeId) ?? sources[0];
  if (!source) throw Error('Chọn ít nhất một nguồn dữ liệu để bắt đầu.');
  if (source.kind === 'document') return documentAnswer(sources, question, source);

  const query = semantic(question);
  const {time, measures, dimensions} = tableFields(source);
  const requestedMetric = measures.find(field => field.key === preferences.metric)
    ?? measures.find(field => contains(query, semantic(field.label)))
    ?? measures.find(field => field.key === preferences.previous?.metric)
    ?? measures[0];
  const limits = source.metadata?.id === 'nso-v05-01'
    ? ['Các mục ngành có thể bao gồm nhau. Sử dụng dòng TỔNG SỐ để đọc toàn quốc, tránh cộng các mục ngành.',
      'Bản sao dữ liệu từ PX-Web. Trạng thái sơ bộ hoặc chính thức chưa được xác minh.'] : [];
  const guides = time ? ['So sánh hai năm gần nhất', 'Xu hướng theo năm', 'Nên xem thông tin nào để ra quyết định?']
    : ['Thống kê mô tả', 'Nên xem thông tin nào để ra quyết định?'];
  const hint = (title: string, message: string, evidence: Evidence[] = []) => result(source, title, message, evidence, limits, guides);

  if (!requestedMetric) return hint('Nguồn chưa có cột số phù hợp', 'Chọn bảng có ít nhất một cột giá trị đọc được dưới dạng số, hoặc chọn tài liệu để tìm trích đoạn.');
  const metric = requestedMetric.key;
  const operation: Operation = preferences.operation ?? (
    unsupported.test(query) ? 'guide' : trend.test(query) ? 'trend' : comparison.test(query) ? 'compare'
      : summary.test(query) ? 'summary' : lookup.test(query) || /\b(?:19|20)\d{2}\b/.test(query) ? 'lookup' : 'guide'
  );
  const dimension = dimensions.find(field => field.key === preferences.dimension) ?? dimensions[0];
  const labels = dimension ? options(source.rows, dimension.key) : [];
  const matches = pickGroups(query, labels);
  const askedIndustry = /\bnganh (?!kinh te\b|nao\b|theo\b|va\b|cung\b|nhom\b|duoc\b|tang\b|giam\b)[a-z]+/.test(query);
  if (!matches.length && askedIndustry && source.metadata?.id === 'nso-v05-01' && !preferences.group && operation !== 'guide') {
    return hint('Chưa xác định được nhóm ngành', 'Tên ngành trong câu hỏi chưa khớp với bảng. Hãy chọn nhóm ở Studio hoặc dùng tên ngành chính xác từ nguồn.');
  }
  const group = matches[0] || preferences.group || preferences.previous?.group
    || labels.find(label => semantic(label) === 'tong so') || (labels.length === 1 ? labels[0] : '');
  const rows = dimension && group ? source.rows.filter(row => String(row[dimension.key]) === group) : source.rows;
  const context = {group, metric};
  const years = [...new Set(query.match(/\b(?:19|20)\d{2}\b/g)?.map(Number) ?? [])].sort((a, b) => a - b);
  const yearOf = (row: Observation) => time ? Number(row[time.key]) : NaN;

  if (operation === 'guide') {
    const title = unsupported.test(query) ? 'Phân tích này cần thêm phương pháp hoặc nguồn' : 'Thông tin nên xem trước';
    const period = source.metadata?.years.length ? ` Nguồn có dữ liệu ${source.metadata.years.at(0)}-${source.metadata.years.at(-1)}.` : '';
    const message = unsupported.test(query)
      ? 'Nguồn hiện tại có thể mô tả mức độ và biến động, nhưng chưa đủ căn cứ xác định nguyên nhân, dự báo hoặc thực hiện phép phân tích được hỏi.'
      : `Bắt đầu từ chỉ tiêu “${requestedMetric.label}”.${period} ${time ? 'Xem mức thay đổi qua từng năm và giữ nguyên phạm vi so sánh.' : 'Xem số quan sát hợp lệ và khoảng biến thiên.'} Nếu câu hỏi là chất lượng hoặc sức khỏe doanh nghiệp, cần thêm chỉ tiêu phù hợp như doanh thu, số doanh nghiệp rút lui hoặc việc làm.`;
    return {...hint(title, message), context};
  }

  if (operation === 'summary') {
    if (source.metadata?.id === 'nso-v05-01' && !group) return hint('Chọn nhóm ngành', 'Bảng có các cấp ngành chồng nhau. Hãy chọn một mục ngành trước khi mô tả.');
    if (years.length && !time) return hint('Chưa nhận ra cột năm', 'Bảng cần cột Năm hoặc Year để mô tả một kỳ cụ thể.');
    const periodRows = years.length
      ? rows.filter(row => years.length === 2 && /\bgiai doan\b/.test(query)
        ? yearOf(row) >= years[0] && yearOf(row) <= years[1] : years.includes(yearOf(row)))
      : rows;
    const nums = vals({...source, name: source.title, source: source.publisher, notes: [], rows: periodRows}, metric);
    if (!nums.length) return hint('Chưa có số hợp lệ', 'Chỉ tiêu đã chọn đang thiếu dữ liệu.');
    const summary = stats(nums);
    const evidence = [['Số giá trị hợp lệ', summary.n], ['Trung bình', summary.mean!], ['Nhỏ nhất', summary.min!], ['Lớn nhất', summary.max!]]
      .map(([label, value]) => ({label: String(label), value: Number(value), citation: sourceRef(source, [group, years.join('-')].filter(Boolean).join(', ') || 'Các dòng đã chọn')}));
    return {...hint(`Thống kê mô tả: ${requestedMetric.label}`,
      `${group ? group + ' có' : 'Có'} ${fmt(summary.n)} giá trị hợp lệ, ${fmt(periodRows.length - summary.n)} giá trị thiếu hoặc không phải số.`, evidence), context};
  }

  if (!time) return hint('Chưa nhận ra cột năm', 'Thử thống kê mô tả hoặc dùng bảng có cột Năm hoặc Year để so sánh theo thời gian.');
  if (matches.length > 2) return hint('Hãy thu hẹp phạm vi', 'Mỗi câu hỏi có thể so sánh tối đa hai nhóm ngành.');
  const hasYear = (row: Observation) => Number.isInteger(yearOf(row)) && yearOf(row) >= 1900 && yearOf(row) <= 2100;
  const groupRows = matches.length === 2 && dimension
    ? source.rows.filter(row => matches.includes(String(row[dimension.key])))
    : rows;
  const availableYears = [...new Set(groupRows.filter(hasYear).map(yearOf))].sort((a, b) => a - b);
  const unknown = years.filter(year => !availableYears.includes(year));
  if (unknown.length) return hint('Năm nằm ngoài dữ liệu đã chọn', `Không tìm thấy năm ${unknown.join(', ')} cho phạm vi này.`);

  let chosen: number[];
  if (matches.length === 2) {
    if (years.length > 1) return hint('Chọn một năm để so sánh hai nhóm', 'Hãy hỏi giá trị của hai nhóm trong cùng một năm.');
    chosen = years.length ? years : availableYears.slice(-1);
  } else if (operation === 'trend') {
    chosen = years.length === 2 ? availableYears.filter(year => year >= years[0] && year <= years[1])
      : years.length ? years : availableYears.slice(-30);
  } else if (operation === 'compare') {
    if (years.length === 1) {
      const previous = years[0] - 1;
      if (!availableYears.includes(previous)) return hint('Thiếu kỳ đối chiếu', `Năm ${previous} không có dữ liệu. Hãy nêu rõ hai năm muốn so sánh.`);
      chosen = [previous, years[0]];
    } else chosen = years.length ? years : availableYears.slice(-2);
  } else chosen = years.length ? years : availableYears.slice(-1);

  const selected = groupRows.filter(row => hasYear(row) && chosen.includes(yearOf(row)))
    .sort((a, b) => yearOf(a) - yearOf(b));
  const labelFor = (row: Observation) => matches.length === 2 && dimension
    ? `${row[dimension.key]} (${yearOf(row)})` : String(yearOf(row));
  const labelsFound = selected.map(labelFor);
  if (new Set(labelsFound).size !== selected.length) {
    return hint('Cần chọn đúng nhóm trước khi tính', 'Nguồn có nhiều dòng trong cùng năm. Hãy chọn một nhóm trong Studio hoặc chỉ rõ tên nhóm trong câu hỏi.');
  }
  const evidence = evidenceFor(source, selected, metric, labelFor);
  if (!evidence.length) return hint('Chưa có số hợp lệ', 'Nguồn chưa có giá trị số cho kỳ và nhóm được hỏi.');
  const unit = source.metadata?.unit ?? '';
  if (evidence.length < chosen.length || (matches.length === 2 && evidence.length < 2)) {
    return hint('Một phần dữ liệu còn thiếu', 'Bảng dưới đây chỉ trình bày giá trị có thể đối chiếu. Chưa tính mức chênh lệch cho kỳ thiếu.', evidence);
  }
  if (operation === 'trend' && years.length === 2 && chosen.at(-1)! - chosen[0] + 1 !== chosen.length) {
    limits.push('Chuỗi có năm bị khuyết. Biểu đồ chỉ thể hiện các kỳ có dữ liệu.');
  }
  if (matches.length === 2) {
    return {...hint(`Đối chiếu theo ngành: ${chosen[0]}`,
      'Đọc hai giá trị riêng trong cùng một năm. Nếu các ngành thuộc các cấp khác nhau, nên giữ lưu ý về phạm vi.', evidence),
      chart: 'bar', context};
  }
  const answerText = evidence.length === 1
    ? `${group ? group + ' năm' : 'Năm'} ${evidence[0].label} ghi nhận ${fmt(evidence[0].value)}${unit ? ' ' + unit.toLowerCase() : ''}.`
    : change(evidence, unit);
  return {...hint(`${operation === 'trend' ? 'Xu hướng' : operation === 'compare' ? 'So sánh theo năm' : 'Tra cứu'}: ${requestedMetric.label}`, answerText, evidence),
    chart: evidence.length > 1 ? operation === 'trend' ? 'line' : 'bar' : undefined, context};
}
