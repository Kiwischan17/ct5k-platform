import {useState, type FormEvent} from 'react';
import {Glyph} from '../../shared/components/ui';

export const spiDimensions = [
  {key: 'score_scale', title: 'Quy mô', metric: 'revenue', unit: 'tỷ đồng'},
  {key: 'score_growth', title: 'Tăng trưởng', metric: 'cagr_pct', unit: '%'},
  {key: 'score_stability', title: 'Ổn định', metric: 'volatility_pp', unit: 'điểm %'},
  {key: 'score_efficiency', title: 'Hiệu quả kinh tế', metric: 'ros_pct', unit: '% ROS'},
  {key: 'score_market_outlook', title: 'Triển vọng thị trường', metric: 'outlook_pct', unit: '%'},
] as const;

type Metric = typeof spiDimensions[number]['metric'];
type Dimension = typeof spiDimensions[number]['key'];

export type SpiSector = Record<Metric | Dimension, number | null> & {
  sector_id: string;
  sector_name: string;
  year: number;
  spi: number | null;
  rank: number | null;
  classification: string | null;
  productivity_million: number | null;
  forecast_model: string | null;
  forecast_note: string;
  data_issues: string[];
  warnings: string[];
};

export type SpiResult = {
  metadata: {
    algorithm_version: string;
    start_year: number;
    evaluation_year: number;
    forecast_year: number;
    note: string;
  };
  sectors: SpiSector[];
};

function encodeFile(file: File) {
  return new Promise<{name: string; content: string}>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({
      name: file.name,
      content: String(reader.result).split(',', 2)[1],
    });
    reader.onerror = () => reject(new Error('Không đọc được tệp đã chọn.'));
    reader.readAsDataURL(file);
  });
}

export function SpiAssessment({onResult}: {onResult: (result: SpiResult) => void}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    const form = new FormData(event.currentTarget);
    const files = form.getAll('files').filter((file): file is File => file instanceof File && file.size > 0);
    if (![1, 4].includes(files.length)) {
      setError('Chọn 1 tệp tổng hợp hoặc chọn cùng lúc 4 tệp REV, GVA, PBT, L.');
      return;
    }
    if (files.reduce((size, file) => size + file.size, 0) > 2_800_000) {
      setError('Tổng dung lượng tệp tối đa là 2,8 MB.');
      return;
    }
    const startYear = Number(form.get('startYear')) || null;
    const evaluationYear = Number(form.get('evaluationYear')) || null;
    if (startYear && evaluationYear && evaluationYear - startYear < 2) {
      setError('Chọn giai đoạn có ít nhất 3 năm.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('/api/spi', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          files: await Promise.all(files.map(encodeFile)),
          laborUnit: form.get('laborUnit'),
          startYear,
          evaluationYear,
        }),
      });
      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Dịch vụ tính SPI hiện chưa phản hồi. Em có thể thử lại sau.');
      }
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? 'Chưa tính được SPI.');
      onResult(body as SpiResult);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tính được SPI.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="ev-panel ev-assessment" aria-labelledby="ev-input-title">
    <h2 id="ev-input-title">Dữ liệu đầu vào</h2>
    <p>Chọn các ngành cùng cấp và cùng phạm vi thống kê để điểm có thể so sánh được.</p>
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <label className="ev-field ev-upload">
          <span><Glyph name="upload_file"/> Tệp dữ liệu CSV hoặc XLSX</span>
          <input type="file" name="files" multiple accept=".csv,.xlsx" required aria-describedby="ev-upload-hint"/>
        </label>
        <p id="ev-upload-hint" className="ev-hint">
          Chọn 4 tệp có tên bắt đầu bằng REV, GVA, PBT và L, hoặc chọn 1 bảng dài đã chuẩn hóa. Tối đa 2,8 MB cho tất cả các tệp.
        </p>
        <details className="ev-input-help">
          <summary>Cột và đơn vị cần dùng</summary>
          <p>Gộp theo mã ngành và năm. REV và PBT tính bằng tỷ đồng. GVA tính bằng tỷ đồng giá so sánh, cùng năm gốc. Lao động trong bảng dài tính bằng người.</p>
          <code>sector_id, sector_name, year, revenue, gva_real, profit_before_tax, labor</code>
          <p>Chọn đơn vị riêng bên dưới nếu nộp bảng lao động dạng ngang. Điểm triển vọng cần tối thiểu 6 năm doanh thu liên tục.</p>
        </details>
        <div className="ev-fields">
          <label className="ev-field">
            Năm bắt đầu
            <input name="startYear" type="number" min="1900" max="2100" placeholder="Tự chọn"/>
          </label>
          <label className="ev-field">
            Năm đánh giá
            <input name="evaluationYear" type="number" min="1900" max="2100" placeholder="Tự chọn"/>
          </label>
          <label className="ev-field">
            Đơn vị lao động (bảng ngang)
            <select name="laborUnit"><option>Nghìn người</option><option>Người</option></select>
          </label>
        </div>
        <button className="ev-button ev-primary" type="submit">{busy ? 'Đang tính SPI…' : 'Tính chỉ số SPI'}</button>
        {busy && <p className="ev-hint" role="status">Đang kiểm tra dữ liệu và tính điểm từng ngành.</p>}
        {error && <p className="ev-error" role="alert">{error}</p>}
      </fieldset>
    </form>
  </section>;
}
