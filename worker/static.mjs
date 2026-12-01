export function serveAsset(request,bytes,type){
 const headers=new Headers({'Content-Type':type,'Cache-Control':type.startsWith('audio/')?'public, max-age=86400':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Accept-Ranges':'bytes'});
 let body=bytes,status=200;
 const range=request.headers.get('Range');
 if(range){
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':`bytes */${bytes.length}`}});
  let start=match[1]?Number(match[1]):Math.max(0,bytes.length-Number(match[2]));
  let end=match[1]&&match[2]?Math.min(Number(match[2]),bytes.length-1):bytes.length-1;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=bytes.length||end<start)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${bytes.length}`}});
  body=bytes.subarray(start,end+1);status=206;headers.set('Content-Range',`bytes ${start}-${end}/${bytes.length}`);
 }
 headers.set('Content-Length',String(body.length));
 return new Response(request.method==='HEAD'?null:body,{status,headers});
}
