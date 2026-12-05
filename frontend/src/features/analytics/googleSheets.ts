export async function fetchGoogleSheet(url:string,gid:string,format:'xlsx'|'csv'):Promise<File>{
 const query=new URLSearchParams({url:url.trim(),gid,format});
 let response:Response;
 try{response=await fetch('/api/sheets?'+query,{signal:AbortSignal.timeout(28000),cache:'no-store'})}
 catch{throw Error('Không kết nối được dịch vụ Google Sheets. Kiểm tra kết nối mạng.')}
 if(!response.ok){const error=await response.json().catch(()=>null);throw Error(typeof error?.error==='string'?error.error:'Dịch vụ nhập Google Sheets không phản hồi ('+response.status+').')}
 const blob=await response.blob();
 if(!blob.size||blob.type.includes('text/html')||blob.type.includes('application/json'))throw Error('Google Sheets không trả về dữ liệu bảng.');
 return new File([blob],format==='xlsx'?'Google Sheets.xlsx':'Google Sheets (GID '+gid+').csv',{type:format==='xlsx'?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'text/csv;charset=utf-8'});
}
