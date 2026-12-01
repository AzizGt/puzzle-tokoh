import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createDatabase} from './local-db.mjs';
import {handleApi} from '../worker/api.mjs';
import {serveAsset} from '../worker/static.mjs';
fs.mkdirSync('.local',{recursive:true});const DB=createDatabase('.local/taman.db');
if(!DB.sql.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='accounts'").get())DB.sql.exec(fs.readFileSync('drizzle/0000_groups.sql','utf8'));
const local=fs.existsSync('.dev-vars.json')?JSON.parse(fs.readFileSync('.dev-vars.json','utf8')):{};
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.json':'application/json','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg'};
const port=Number(process.env.PORT||4174),root=path.resolve('public');
http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,`http://127.0.0.1:${port}`);
  if(url.pathname.startsWith('/api/')){
   const chunks=[];let bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>8192){res.writeHead(413).end();return;}chunks.push(chunk);}
   const request=new Request(url,{method:req.method,headers:req.headers,body:['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks)});
   const response=await handleApi(request,{DB,...local});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
  }
  const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end();return;}const response=serveAsset(new Request(url,{method:req.method,headers:req.headers}),data,types[path.extname(file)]||'application/octet-stream');res.writeHead(response.status,Object.fromEntries(response.headers));if(req.method==='HEAD'){res.end();return;}response.arrayBuffer().then(bytes=>res.end(Buffer.from(bytes)));});
 }catch{res.writeHead(500).end('Server error');}
}).listen(port,'127.0.0.1',()=>console.log(`Taman Tokoh: http://127.0.0.1:${port}`));
