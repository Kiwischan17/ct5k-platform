// Public Google Sheets only. No credentials, no persistence, and no arbitrary URL proxy.
const MAX_BYTES=4*1024*1024;
const fail=(status,error)=>new Response(JSON.stringify({error}),{status,headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store'}});
const validHost=host=>host==='docs.google.com'||host.endsWith('.googleusercontent.com');
export async function handleSheets(request,{fetcher=fetch}={}){
 if(request.method!=='GET')return fail(405,'Phương thức không được hỗ trợ.');
 const q=new URL(request.url).searchParams,format=q.get('format')??'xlsx',gid=q.get('gid')??'0',raw=q.get('url')??'';
 if(raw.length>2048||!/^\d{1,20}$/.test(gid)||!['xlsx','csv'].includes(format))return fail(400,'Liên kết hoặc GID không hợp lệ.');
 let source;try{source=new URL(raw)}catch{return fail(400,'Nhập liên kết Google Sheets hợp lệ.')}
 if(source.protocol!=='https:'||source.hostname!=='docs.google.com'||source.username||source.password)return fail(400,'Chỉ hỗ trợ liên kết Google Sheets.');
 const regular=source.pathname.match(/^\/spreadsheets\/d\/([A-Za-z0-9_-]{15,150})(?:\/|$)/);
 const published=source.pathname.match(/^\/spreadsheets\/d\/e\/([A-Za-z0-9_-]{15,200})(?:\/|$)/);
 if(!regular&&!published)return fail(400,'Không nhận diện được mã Google Sheets.');
 if(published&&format==='xlsx')return fail(422,'Liên kết đã xuất bản chỉ hỗ trợ CSV.');
 let target=new URL(published?'https://docs.google.com/spreadsheets/d/e/'+published[1]+'/pub':'https://docs.google.com/spreadsheets/d/'+regular[1]+'/export');
 target.searchParams.set(published?'output':'format',format);
 if(format==='csv'){target.searchParams.set('gid',gid);if(published)target.searchParams.set('single','true')}
 const signal=AbortSignal.timeout(18000);
 try{
   for(let i=0;i<6;i++){
     const r=await fetcher(target,{redirect:'manual',signal,headers:{Accept:format==='xlsx'?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/octet-stream':'text/csv,*/*;q=0.1'}});
     if([301,302,303,307,308].includes(r.status)){
       const location=r.headers.get('location');await r.body?.cancel();if(!location)return fail(502,'Google trả về chuyển hướng không hợp lệ.');
       const next=new URL(location,target);
       if(next.protocol!=='https:'||!validHost(next.hostname)||next.username||next.password||next.port)return fail(403,'Tệp yêu cầu đăng nhập hoặc chưa có quyền xem công khai.');
       target=next;continue;
     }
     if(!r.ok){await r.body?.cancel();return fail(r.status===429?429:403,'Không truy cập được trang tính. Kiểm tra quyền chia sẻ và GID.')}
     if(/text\/html|application\/json/i.test(r.headers.get('content-type')??'')){await r.body?.cancel();return fail(403,'Google trả về trang đăng nhập hoặc thông báo thay vì bảng dữ liệu.')}
     if(!r.body)return fail(422,'Trang tính không có dữ liệu.');
     if(Number(r.headers.get('content-length'))>MAX_BYTES){await r.body.cancel();return fail(413,'Tệp vượt 4 MB. Hãy nhập từng trang CSV hoặc tải Excel trực tiếp.')}
     const reader=r.body.getReader(),chunks=[];let size=0;
     while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BYTES){await reader.cancel();return fail(413,'Tệp vượt 4 MB. Hãy nhập từng trang CSV hoặc tải Excel trực tiếp.')}chunks.push(value)}
     const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
     if(!size)return fail(422,'Trang tính không có dữ liệu.');
     if(format==='xlsx'&&!(bytes[0]===80&&bytes[1]===75&&bytes[2]===3&&bytes[3]===4))return fail(422,'Google không trả về tệp XLSX hợp lệ.');
     if(format==='csv'){
       let csv;try{csv=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{return fail(422,'Không đọc được CSV UTF-8.')}
       if(/^\s*</.test(csv)||csv.includes('\u0000'))return fail(422,'Google không trả về CSV hợp lệ.');
     }
     return new Response(bytes,{headers:{'Content-Type':format==='xlsx'?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'text/csv;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
   }
   return fail(502,'Google chuyển hướng quá nhiều lần.');
 }catch{return fail(502,'Không kết nối được Google Sheets hoặc quá thời gian phản hồi.')}
}
