import type {Frame} from './engine';
export async function exportXLSX(f:Frame){
 const {Workbook}=await import('exceljs');const wb=new Workbook(),ws=wb.addWorksheet('Dữ liệu');
 ws.addRow(f.fields.map(c=>c.label));
 for(const r of f.rows)ws.addRow(f.fields.map(c=>r[c.key]??null));
 ws.views=[{state:'frozen',ySplit:1}];
 const raw=await wb.xlsx.writeBuffer(),bytes=new Uint8Array(raw),copy=new Uint8Array(bytes.length);copy.set(bytes);
 const url=URL.createObjectURL(new Blob([copy.buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const link=document.createElement('a');link.href=url;link.download='ct5k-du-lieu.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
