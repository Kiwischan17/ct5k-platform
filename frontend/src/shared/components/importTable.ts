import {parseCSV,type Frame,canonicalCell,infer,type Field} from '../../features/analytics/engine';
export type Sheet={name:string;rows:unknown[][]};
export type ImportRange={header:number;headerRows:number;lastRow:number;firstCol:number;lastCol:number;hasHeader:boolean;dataStart?:number;selectedCols?:number[]};
export const populated=(v:unknown)=>v!==null&&v!==undefined&&!(typeof v==='string'&&!v.trim());
// Physical blank padding is not an observation. Scan all source columns, not just the imported ones.
export function lastPopulatedRow(rows:unknown[][]){let end=rows.length;while(end>0&&!rows[end-1].some(populated))end--;return end}
export function trimSheetRows(sheet:Sheet):Sheet{const end=lastPopulatedRow(sheet.rows);return end===sheet.rows.length?sheet:{...sheet,rows:sheet.rows.slice(0,end)}}
export const columnName=(n:number)=>{let s='';for(;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
export function width(rows:unknown[][]){return rows.reduce((max,row)=>Math.max(max,row.length),0)}
export function suggest(rows:unknown[][]):ImportRange{
 const w=width(rows);let best=0,score=-Infinity;
 for(let i=0;i<Math.min(rows.length-1,40);i++){
  const r=rows[i],filled=r.filter(populated).length;if(!filled)continue;
  const next=rows.slice(i+1,i+7).filter(row=>row.some(populated));if(!next.length)continue;
  const typical=next.map(row=>row.filter(populated).length).sort((a,b)=>a-b)[Math.floor(next.length/2)];
  const text=r.filter(v=>typeof v==='string'&&populated(v)&&!Number.isFinite(Number(v))).length;
  const points=filled*2+Math.min(text,filled)*.6-Math.abs(filled-typical)*2-(filled===1&&typical>1?8:0)-i*.12;
  if(points>score){best=i;score=points}
 }
 // Only a suggestion. Never commit until the user confirms the range.
 return {header:best+1,headerRows:1,lastRow:lastPopulatedRow(rows),firstCol:1,lastCol:w,hasHeader:true};
}
export const dataStartRow=(r:ImportRange)=>r.dataStart??r.header+(r.hasHeader?r.headerRows:0);
export function validate(rows:unknown[][],r:ImportRange){
 const w=width(rows),n=rows.length,start=dataStartRow(r);
 if(![r.header,r.headerRows,r.lastRow,r.firstCol,r.lastCol].every(Number.isInteger)||r.header<1||r.header>n||r.lastRow>n||!Number.isInteger(start)||start<r.header+(r.hasHeader?r.headerRows:0)||r.lastRow<start||r.headerRows<1||r.headerRows>3||r.firstCol<1||r.lastCol> w||r.lastCol<r.firstCol)throw Error('Chọn phạm vi hợp lệ và ít nhất một dòng dữ liệu.');
}
export function importColumns(r:ImportRange){return r.selectedCols===undefined?Array.from({length:Math.max(0,r.lastCol-r.firstCol+1)},(_,i)=>r.firstCol+i):[...new Set(r.selectedCols)].filter(c=>Number.isInteger(c)&&c>=r.firstCol&&c<=r.lastCol).sort((a,b)=>a-b)}
export function prepare(rows:unknown[][],r:ImportRange){
 validate(rows,r);
 const cols=importColumns(r).map(c=>c-1);if(!cols.length)throw Error('Chọn ít nhất một cột để nạp dữ liệu.');
 const h=r.hasHeader?rows.slice(r.header-1,r.header-1+r.headerRows):[];
 const used=new Set<string>();const headers=cols.map(c=>{
 const base=h.map(row=>row[c]).filter(populated).map(v=>String(v).trim()).filter((v,i,all)=>i===0||v!==all[i-1]).join(' / ')||'Cột '+columnName(c+1);
 let label=base,i=2;while(used.has(label))label=base+' ('+i+++')';used.add(label);return label;
 });
 const start=dataStartRow(r)-1;
 // Limit the selection to the source's actual row extent, before projecting selected columns.
 const lastRow=Math.min(r.lastRow,lastPopulatedRow(rows));
 if(lastRow<=start)throw Error('Không có dòng dữ liệu trong phạm vi đã chọn.');
 const data=rows.slice(start,lastRow).map(row=>cols.map(c=>row[c]??null));
 return {headers,data,start,lastRow};
}
export function toFrame(name:string,sheet:Sheet,r:ImportRange):Frame{
 const p=prepare(sheet.rows,r);
 // Keep the effective row interval, even when all selected columns are blank in a row.
 const fields:Field[]=p.headers.map((label,i)=>({key:'c'+i,label,role:'dimension',kind:'text'}));
 if(p.data.length>50000||fields.length>150)throw Error('Giới hạn 50.000 dòng và 150 cột.');
 const rows=p.data.map(row=>Object.fromEntries(fields.map((c,i)=>[c.key,canonicalCell(row[i])])));
 for(const c of fields)c.kind=infer(rows,c.key);
 const f:Frame={name:name+' ('+sheet.name+')',source:name,fields,rows,notes:['Giữ các hàng trong phạm vi dữ liệu thực tế, kể cả hàng trống ở các cột được chọn.']};
 return {...f,notes:[...f.notes,'Phạm vi nhập: '+columnName(r.firstCol)+r.header+':'+columnName(r.lastCol)+p.lastRow+'. Cột nhập: '+importColumns(r).map(columnName).join(', ')+'. '+(r.hasHeader?'Tiêu đề '+r.headerRows+' hàng.':'Tên cột tự tạo.')+' Dữ liệu bắt đầu ở hàng '+dataStartRow(r)+'. Không tự điền ô gộp hay bỏ dòng chú thích.']};
}
export async function loadSheets(file:File):Promise<Sheet[]>{
 if(!file.size||file.size>20*1024*1024)throw Error('Tệp phải có dữ liệu và tối đa 20 MB.');
 // Detect the actual file content before trusting the filename.
 const bytes=new Uint8Array(await file.arrayBuffer());
 const zip=bytes[0]===0x50&&bytes[1]===0x4b&&((bytes[2]===3&&bytes[3]===4)||(bytes[2]===5&&bytes[3]===6)||(bytes[2]===7&&bytes[3]===8));
 const ole=bytes[0]===0xd0&&bytes[1]===0xcf&&bytes[2]===0x11&&bytes[3]===0xe0;
 if(ole)throw Error('Tệp Excel dạng cũ (.xls) hoặc được mã hóa. Hãy mở bằng Excel và lưu dưới dạng .xlsx không mật khẩu.');
 if(!zip){
  if(!/\.csv$/i.test(file.name))throw Error('Nội dung tệp không phải Excel XLSX hợp lệ. Kiểm tra định dạng hoặc xuất lại CSV.');
  let text:string;
  try{
   const encoding=bytes[0]===0xff&&bytes[1]===0xfe?'utf-16le':bytes[0]===0xfe&&bytes[1]===0xff?'utf-16be':'utf-8';
   text=new TextDecoder(encoding,{fatal:true}).decode(bytes);
  }catch{throw Error('Không đọc được CSV dưới dạng UTF-8 hoặc UTF-16 có BOM. Hãy xuất lại CSV UTF-8 từ Excel.')}
  if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)||/^\s*(?:<!DOCTYPE\s+html|<html\b|%PDF-)/i.test(text))throw Error('Tệp chứa nội dung nhị phân hoặc trang web, không phải CSV. Hãy kiểm tra định dạng gốc.');
  const rows=parseCSV(text);
  if(rows.length>50003||width(rows)>150)throw Error('Giới hạn 50.000 dòng dữ liệu và 150 cột.');
  return [{name:'CSV',rows}];
 }
 // A ZIP signature can be XLSX or another archive; only accept a workbook ExcelJS actually reads.
 const {Workbook}=await import('exceljs');const wb=new Workbook();
 try{await wb.xlsx.load(bytes.buffer)}catch{throw Error('Tệp có cấu trúc ZIP/Excel nhưng không đọc được workbook XLSX. Hãy mở bằng Excel và lưu lại dưới dạng Excel Workbook (.xlsx), hoặc CSV UTF-8. Chỉ đổi đuôi tệp không chuyển đổi định dạng.')}

 let cells=0;const sheets:Sheet[]=[];
 for(const ws of wb.worksheets){
  if(!ws.rowCount||!ws.columnCount)continue;
  if(ws.rowCount>50003||ws.columnCount>150)throw Error('Trang tính '+ws.name+' vượt giới hạn 50.000 dòng dữ liệu và 150 cột.');
  cells+=ws.rowCount*ws.columnCount;if(cells>3000000)throw Error('Tổng kích thước các trang tính quá lớn. Hãy tách tệp.');
  const rows=Array.from({length:ws.rowCount},(_,i)=>Array.from({length:ws.columnCount},(_,j)=>{
   const cell=ws.getRow(i+1).getCell(j+1),v=cell.value;
   if(cell.isMerged&&cell.master.address!==cell.address)return null;
   if(v instanceof Date)return v.toISOString().slice(0,10);
   if(v&&typeof v==='object'){if('error' in v)return v.error;if('formula' in v||'sharedFormula' in v){const result=v.result;if(result instanceof Date)return result.toISOString().slice(0,10);if(result&&typeof result==='object'&&'error' in result)return result.error;return result??null}}
   return v==null?null:typeof v==='number'||typeof v==='boolean'?v:cell.text;
  }));
  sheets.push({name:ws.name,rows});
 }
 if(!sheets.length)throw Error('Tệp không có trang tính chứa dữ liệu.');return sheets;
}
