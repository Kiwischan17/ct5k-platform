import {useEffect,useMemo,useRef,useState} from 'react';
import {loadSheets,suggest,prepare,toFrame,width,columnName,dataStartRow,type Sheet,type ImportRange} from './importTable';
import type {Frame} from '../../features/analytics/engine';
import './importWizard.css';

export type NavigatorSelection={sheetIndex:number;range:ImportRange};
type CellPoint={row:number;col:number};
const address=(r:ImportRange)=>columnName(r.firstCol)+r.header+':'+columnName(r.lastCol)+r.lastRow;
const colNumber=(s:string)=>[...s.toUpperCase()].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0);

export default function ImportWizard({file,sourceLabel,initialSelection,onCancel,onImport}:{file:File;sourceLabel?:string;initialSelection?:NavigatorSelection;onCancel:()=>void;onImport:(frame:Frame,selection:NavigatorSelection)=>void}){
 const [sheets,setSheets]=useState<Sheet[]>([]),[idx,setIdx]=useState(0),[range,setRange]=useState<ImportRange|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[raw,setRaw]=useState(true),[page,setPage]=useState(0),[rangeText,setRangeText]=useState('');
 const [drag,setDrag]=useState<{start:CellPoint;end:CellPoint}|null>(null);
 const dragRef=useRef<{start:CellPoint;end:CellPoint}|null>(null);
 const tableRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{let alive=true;setLoading(true);setError('');loadSheets(file).then(ss=>{if(alive){const i=initialSelection&&ss[initialSelection.sheetIndex]?initialSelection.sheetIndex:0;setSheets(ss);setIdx(i);setRange(initialSelection&&i===initialSelection.sheetIndex?initialSelection.range:suggest(ss[i].rows));setPage(0)}}).catch(e=>{if(alive)setError(e instanceof Error?e.message:'Không đọc được tệp.')}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[file,initialSelection]);
 useEffect(()=>{const esc=(event:KeyboardEvent)=>{if(event.key==='Escape')onCancel()};window.addEventListener('keydown',esc);return()=>window.removeEventListener('keydown',esc)},[onCancel]);
 useEffect(()=>{if(range)setRangeText(address(range))},[range]);
 const sheet=sheets[idx],total=sheet?.rows.length??0,cols=useMemo(()=>sheet?width(sheet.rows):0,[sheet]);
 const preview=useMemo(()=>{if(!sheet||!range)return null;try{return {value:prepare(sheet.rows,range),error:''}}catch(e){return {value:null,error:e instanceof Error?e.message:'Phạm vi không hợp lệ.'}}},[sheet,range]);
 function change(k:keyof ImportRange,v:number|boolean){setRange(r=>r?{...r,[k]:v,...(['header','headerRows','hasHeader'].includes(k)?{dataStart:undefined}:{})}:r);setError('')}
 function choose(i:number){setIdx(i);setRange(suggest(sheets[i].rows));setPage(0);setRaw(true);setError('');tableRef.current?.scrollTo(0,0)}
 function rect(start:CellPoint,end:CellPoint){return {header:Math.min(start.row,end.row),lastRow:Math.max(start.row,end.row),firstCol:Math.min(start.col,end.col),lastCol:Math.max(start.col,end.col)}}
 function selectRect(start:CellPoint,end:CellPoint){setRange(r=>r?{...r,...rect(start,end),dataStart:undefined}:r);setError('')}
 function begin(row:number,col:number){if(!raw)return;const point={row,col};dragRef.current={start:point,end:point};setDrag(dragRef.current)}
 function extend(row:number,col:number){if(!dragRef.current)return;dragRef.current={...dragRef.current,end:{row,col}};setDrag(dragRef.current)}
 useEffect(()=>{const finish=()=>{const d=dragRef.current;dragRef.current=null;setDrag(null);if(d){setRange(r=>r?{...r,header:Math.min(d.start.row,d.end.row),lastRow:Math.max(d.start.row,d.end.row),firstCol:Math.min(d.start.col,d.end.col),lastCol:Math.max(d.start.col,d.end.col),dataStart:undefined}:r);setError('')}};const cancel=()=>{dragRef.current=null;setDrag(null)};window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',cancel);window.addEventListener('blur',cancel);return()=>{window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',cancel);window.removeEventListener('blur',cancel)}},[]);
 function applyAddress(){const m=rangeText.trim().match(/^\$?([A-Z]{1,3})\$?([1-9]\d*):\$?([A-Z]{1,3})\$?([1-9]\d*)$/i);if(!m){setError('Nhập vùng theo dạng A10:DS15.');return}const p={row:Number(m[2]),col:colNumber(m[1])},q={row:Number(m[4]),col:colNumber(m[3])};if(p.row>q.row||p.col>q.col||q.row>total||q.col>cols){setError('Phạm vi nằm ngoài trang tính hoặc không đúng thứ tự.');return}selectRect(p,q);setRaw(true);setPage(Math.floor((p.row-1)/20))}
 const rowset=raw?sheet?.rows??[]:preview?.value?.data??[];
 const visibleCols=Array.from({length:raw?cols:preview?.value?.headers.length??0},(_,i)=>i);
 const selection=drag?rect(drag.start,drag.end):range;
 const currentPage=Math.min(page,Math.max(0,Math.ceil(rowset.length/20)-1));
 return <div className="ct-import-backdrop"><section className="ct-import" role="dialog" aria-modal="true" aria-labelledby="ct-import-title">
 <header><div><h2 id="ct-import-title">Xem trước và chọn dữ liệu</h2><p>{file.name} · Chỉ nhập sau khi xác nhận</p></div><button type="button" className="ct-import-btn" onClick={onCancel}>Đóng</button></header>
 {loading?<p className="ct-import-status">Đang đọc nguồn dữ liệu…</p>:sheet&&range?<><div className="ct-import-main">
 <aside><h3>Trang tính</h3>{sheets.map((s,i)=><button type="button" className={'ct-import-sheet '+(i===idx?'selected':'')} key={i} onClick={()=>choose(i)}>{s.name}<small>{s.rows.length} hàng, {width(s.rows)} cột</small></button>)}
 <h3>Phạm vi dữ liệu</h3><label>Vùng ô (A1:B10)<div className="ct-import-range"><input aria-label="Tọa độ vùng dữ liệu" value={rangeText} onChange={e=>setRangeText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();applyAddress()}}}/><button type="button" className="ct-import-btn" onClick={applyAddress}>Áp dụng</button></div></label>
 <label className="ct-import-check"><input type="checkbox" checked={range.hasHeader} onChange={e=>change('hasHeader',e.target.checked)}/> Có hàng tiêu đề</label>
 <label>{range.hasHeader?'Hàng tiêu đề đầu tiên':'Hàng đầu vùng chọn'}<input type="number" min={1} max={total} value={range.header} onChange={e=>change('header',Number(e.target.value))}/></label>
 {range.hasHeader&&<label>Số hàng tiêu đề<select value={range.headerRows} onChange={e=>change('headerRows',Number(e.target.value))}>{[1,2,3].map(n=><option key={n} value={n}>{n}</option>)}</select></label>}
 <label>Hàng bắt đầu dữ liệu<input type="number" min={1} max={total} value={dataStartRow(range)} onChange={e=>change('dataStart',Number(e.target.value))}/></label>
 <label>Hàng kết thúc<input type="number" min={1} max={total} value={range.lastRow} onChange={e=>change('lastRow',Number(e.target.value))}/></label>
 <div className="ct-import-columns"><label>Cột đầu<select value={range.firstCol} onChange={e=>change('firstCol',Number(e.target.value))}>{Array.from({length:cols},(_,i)=><option key={i} value={i+1}>{columnName(i+1)}</option>)}</select></label><label>Cột cuối<select value={range.lastCol} onChange={e=>change('lastCol',Number(e.target.value))}>{Array.from({length:cols},(_,i)=><option key={i} value={i+1}>{columnName(i+1)}</option>)}</select></label></div>
 <button type="button" className="ct-import-btn" onClick={()=>{setRange(suggest(sheet.rows));setError('');setPage(0);setRaw(true)}}>Gợi ý lại phạm vi</button><p className="ct-import-note">Gợi ý chỉ để tham khảo. Kiểm tra dòng tiêu đề, các hàng chú thích và vùng chọn trước khi nhập.</p></aside>
 <main><div className="ct-import-tabs"><button type="button" className={raw?'selected':''} onClick={()=>{setRaw(true);setPage(0)}}>Dữ liệu gốc</button><button type="button" className={!raw?'selected':''} onClick={()=>{setRaw(false);setPage(0)}}>Sau khi nhập</button></div>
 <p className="ct-import-note">{raw?'Kéo chuột qua các ô để chọn vùng. Nhấn số hàng hoặc chữ cột để chọn cả hàng/cột; dùng tọa độ hoặc bộ chọn bên trái nếu vùng trải qua nhiều trang.':'Kiểm tra tên biến và các dòng sẽ được nhập.'}</p>
 <div className={'ct-import-table '+(raw?'ct-selectable':'')} ref={tableRef}><table><thead><tr><th>{raw?<button type="button" title="Chọn toàn bộ bảng" onClick={()=>selectRect({row:1,col:1},{row:total,col:cols})}>↖</button>:'Hàng'}</th>{visibleCols.map(c=><th key={c}>{raw?<button type="button" title={'Chọn toàn bộ cột '+columnName(c+1)} onClick={()=>selectRect({row:1,col:c+1},{row:total,col:c+1})}>{columnName(c+1)}</button>:preview?.value?.headers[c]}</th>)}</tr></thead>
 <tbody>{rowset.slice(currentPage*20,currentPage*20+20).map((row,i)=>{const n=currentPage*20+i+1;return <tr key={n}><th>{raw?<button type="button" title={'Chọn toàn bộ hàng '+n} onClick={()=>selectRect({row:n,col:1},{row:n,col:cols})}>{n}</button>:n}</th>{visibleCols.map(c=>{const selected=!!(raw&&selection&&n>=selection.header&&n<=selection.lastRow&&c+1>=selection.firstCol&&c+1<=selection.lastCol);const header=selected&&range.hasHeader&&selection&&n<selection.header+range.headerRows;return <td key={c} className={raw?(selected?(header?'ct-selected-cell ct-header-cell':'ct-selected-cell'):'outside-row'):undefined} title={String(row[c]??'')} onPointerDown={e=>{if(raw&&e.button===0&&e.pointerType==='mouse'){e.preventDefault();begin(n,c+1)}}} onPointerEnter={()=>extend(n,c+1)}>{row[c]===null||row[c]===undefined?'':String(row[c])}</td>})}</tr>})}</tbody></table></div>
 <div className="ct-import-pagination"><button type="button" className="ct-import-btn" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Trước</button><span>{currentPage+1}/{Math.max(1,Math.ceil(rowset.length/20))} · {rowset.length} hàng · {visibleCols.length} cột</span><button type="button" className="ct-import-btn" disabled={(currentPage+1)*20>=rowset.length} onClick={()=>setPage(currentPage+1)}>Sau</button></div>{preview?.error&&<p className="ct-import-error">{preview.error}</p>}
 </main></div>
 <footer><span>{address(range)} · {preview?.value?preview.value.data.length+' dòng, '+preview.value.headers.length+' biến':'Kiểm tra phạm vi'}</span><div><button type="button" className="ct-import-btn" onClick={onCancel}>Hủy</button><button type="button" className="ct-import-btn primary" disabled={!preview?.value||rangeText.trim().toUpperCase()!==address(range).toUpperCase()} onClick={()=>{try{const f=toFrame(file.name,sheet,range);onImport(sourceLabel?{...f,source:sourceLabel}:f,{sheetIndex:idx,range})}catch(e){setError(e instanceof Error?e.message:'Không nhập được dữ liệu.')}}}>Nạp dữ liệu</button></div></footer></>:null}
 {error&&<p role="alert" className="ct-import-error">{error}</p>}</section></div>
}
