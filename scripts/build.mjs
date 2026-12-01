import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd(), assets={};
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.json':'application/json','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg'};
function collect(directory){for(const entry of fs.readdirSync(directory,{withFileTypes:true})){const file=path.join(directory,entry.name);if(entry.isDirectory())collect(file);else{const url='/'+path.relative(path.join(root,'public'),file).split(path.sep).join('/');assets[url]={type:types[path.extname(file)]||'application/octet-stream',data:fs.readFileSync(file).toString('base64')};}}}
collect(path.join(root,'public'));
const api=fs.readFileSync('worker/api.mjs','utf8').replaceAll('export async function','async function');
const staticHandler=fs.readFileSync('worker/static.mjs','utf8').replace('export function','function');
const source=`const STATIC_ASSETS=${JSON.stringify(assets)};\n${api}\n${staticHandler}\nexport default {async fetch(request,env){const url=new URL(request.url);if(url.pathname.startsWith('/api/'))return handleApi(request,env);if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});const file=STATIC_ASSETS[url.pathname==='/'?'/index.html':url.pathname];if(!file)return new Response('Not found',{status:404});let bytes;if(Uint8Array.fromBase64){bytes=Uint8Array.fromBase64(file.data);}else{const binary=atob(file.data);bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);}return serveAsset(request,bytes,file.type);}};\n`;
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
fs.writeFileSync('dist/server/index.js',source);fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
console.log(`Built Worker with ${Object.keys(assets).length} assets (${Buffer.byteLength(source)} bytes).`);
