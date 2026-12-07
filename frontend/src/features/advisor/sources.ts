import {projectColumns} from '../../shared/components/ColumnPicker';
import {infer, numeric, parseCSV, rowsToFrame, type Field, type Frame} from '../analytics/engine';
import {filterRows, normalize, provider, type Metadata, type Observation, type Selection} from '../datasets/dataSource';

export type TableSource = {
  kind: 'table'; id: string; title: string; publisher: string;
  metadata?: Metadata; fields: Field[]; rows: Observation[]; filters?: Selection;
};
export type Passage = {text: string; location: string};
export type DocumentSource = {
  kind: 'document'; id: string; title: string; publisher: string; href?: string; passages: Passage[];
};
export type Source = TableSource | DocumentSource;

export async function systemSource(meta: Metadata, filters: Selection = {}): Promise<TableSource> {
  const rows = filterRows(await provider.read(meta.id), filters);
  return {
    kind: 'table', id: meta.id, title: meta.title, publisher: meta.source, metadata: meta, rows, filters,
    fields: meta.columns.map(column => ({...column, kind: infer(rows, column.key)})),
  };
}

function passages(text: string, location: string): Passage[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const result: Passage[] = [];
  for (let index = 0; index < words.length; index += 135) {
    result.push({text: words.slice(index, index + 155).join(' '), location});
  }
  return result;
}

async function readDocument(file: File, suffix: string): Promise<Passage[]> {
  if (suffix === 'pdf') {
    const [{getDocument, GlobalWorkerOptions}, worker] = await Promise.all([
      import('pdfjs-dist/legacy/build/pdf.mjs'),
      import('pdfjs-dist/legacy/build/pdf.worker.mjs?url'),
    ]);
    GlobalWorkerOptions.workerSrc = worker.default;
    const task = getDocument({data: new Uint8Array(await file.arrayBuffer())});
    try {
      const pdf = await task.promise;
      if (pdf.numPages > 60) throw Error('Tài liệu PDF tối đa 60 trang. Hãy chọn phần cần hỏi.');
      const sections: Passage[] = [];
      for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n);
        const {items} = await page.getTextContent();
        sections.push(...passages(items.map(item => 'str' in item ? item.str : '').join(' '), `Trang ${n}`));
        page.cleanup();
      }
      return sections;
    } finally {
      await task.destroy();
    }
  }

  let content: string;
  if (suffix === 'docx') {
    const {extractRawText} = await import('mammoth');
    content = (await extractRawText({arrayBuffer: await file.arrayBuffer()})).value;
  } else {
    content = await file.text();
  }

  return content.split(/\n\s*\n/).flatMap((text, index) => passages(text, `Đoạn ${index + 1}`));
}

async function readSpreadsheet(file: File, suffix: string) {
  if (suffix === 'csv') return rowsToFrame(file.name, file.name, parseCSV(await file.text()));
  const {Workbook} = await import('exceljs');
  const workbook = new Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const sheet = workbook.worksheets.find(item => item.actualRowCount > 1);
  if (!sheet) throw Error('Excel cần ít nhất một trang tính có tiêu đề và dữ liệu.');
  if (sheet.rowCount > 50001 || sheet.columnCount > 150) throw Error('Trang tính vượt quá 50.000 dòng hoặc 150 cột.');
  const matrix = Array.from({length: sheet.rowCount}, (_, index) => {
    const row = sheet.getRow(index + 1);
    return Array.from({length: sheet.columnCount}, (_, column) => {
      const cell = row.getCell(column + 1);
      const value = cell.value;
      if (value && typeof value === 'object' && 'result' in value) return value.result ?? null;
      return typeof value === 'object' && value !== null ? cell.text : value;
    });
  });
  return rowsToFrame(`${file.name} (${sheet.name})`, file.name, matrix);
}

export async function uploadedSource(file: File): Promise<Source> {
  if (!file.size || file.size > 10_000_000) throw Error('Chọn tệp có dữ liệu, dung lượng tối đa 10 MB.');
  const suffix = file.name.split('.').at(-1)?.toLowerCase();
  const id = crypto.randomUUID();
  if (suffix === 'csv' || suffix === 'xlsx') {
    const frame = await readSpreadsheet(file, suffix);
    return {
      kind: 'table', id, title: frame.name, publisher: file.name,
      rows: frame.rows,
      fields: frame.fields.map(field => ({
        ...field,
        role: /^(nam|year)$/.test(normalize(field.label)) ? 'time' : field.kind === 'number' ? 'value' : 'dimension',
      })),
    };
  }
  if (suffix === 'pdf' || suffix === 'docx' || suffix === 'txt' || suffix === 'md') {
    const snippets = await readDocument(file, suffix);
    if (!snippets.length) throw Error('Tệp không có lớp văn bản đọc được. Với PDF scan, hãy chọn bản có thể sao chép chữ.');
    if (snippets.length > 2500) throw Error('Tài liệu quá dài. Hãy tải phần liên quan đến câu hỏi.');
    return {kind: 'document', id, title: file.name, publisher: file.name, passages: snippets};
  }
  throw Error('Định dạng hỗ trợ gồm CSV, XLSX, PDF, DOCX, TXT và MD.');
}

export function tableFields(source: TableSource) {
  return {
    time: source.fields.find(field => field.role === 'time'),
    measures: source.fields.filter(field => field.role === 'value' && source.rows.some(row => numeric(row[field.key]) !== null)),
    dimensions: source.fields.filter(field => field.role === 'dimension'),
  };
}

export function frameSource(frame:Frame):TableSource {return {kind:'table',id:crypto.randomUUID(),title:frame.name,publisher:frame.source,rows:frame.rows,fields:frame.fields.map(field=>({...field,role:/^(nam|year)$/.test(normalize(field.label))?'time':field.kind==='number'?'value':'dimension'}))};}

export async function sourceForYears(source:TableSource,years:number[]):Promise<TableSource>{
 const m=source.metadata;if(!m||!years.length)return source;
 const time=m.columns.find(c=>c.role==='time');if(!time)return source;
 const available=new Set(source.rows.map(r=>Number(r[time.key])));
 if(years.every(y=>available.has(y)))return source;
 const filters:Selection={...source.filters};
 if(!source.filters){for(const c of m.columns.filter(c=>c.role!=='time'&&(c.filter??c.role==='dimension'))){const values=[...new Set(source.rows.map(r=>String(r[c.key]??'')))];if(values.length)filters[c.key]=values}}
 delete filters[time.key];
 const full=await systemSource(m,filters);return projectColumns(full,source.fields.map(c=>c.key));
}
