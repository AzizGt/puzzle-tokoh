import assert from 'node:assert/strict';
import fs from 'node:fs';
import {serveAsset} from '../worker/static.mjs';
import {pathToFileURL} from 'node:url';
const bytes=new Uint8Array([0,1,2,3,4,5,6,7,8,9]);
for(const [range,expected] of [['bytes=2-5',[2,3,4,5]],['bytes=8-',[8,9]],['bytes=-3',[7,8,9]],['bytes=7-99',[7,8,9]]]){
 const response=serveAsset(new Request('https://game.test/bgm.mp3',{headers:{Range:range}}),bytes,'audio/mpeg');assert.equal(response.status,206);assert.deepEqual([...new Uint8Array(await response.arrayBuffer())],expected);assert.equal(response.headers.get('Content-Length'),String(expected.length));
}
for(const range of ['bytes=99-','bytes=5-2','bytes=-','bytes=-0','bytes=1-2,4-5'])assert.equal(serveAsset(new Request('https://game.test/bgm.mp3',{headers:{Range:range}}),bytes,'audio/mpeg').status,416);
const head=serveAsset(new Request('https://game.test/bgm.mp3',{method:'HEAD'}),bytes,'audio/mpeg');assert.equal(head.status,200);assert.equal((await head.arrayBuffer()).byteLength,0);assert.equal(head.headers.get('Content-Length'),'10');
const {default:worker}=await import(pathToFileURL(process.cwd()+'/dist/server/index.js'));
const audio=await worker.fetch(new Request('https://game.test/assets/bgm.mp3',{headers:{Range:'bytes=0-1023'}}),{});
assert.equal(audio.status,206);assert.equal(audio.headers.get('Content-Type'),'audio/mpeg');assert.deepEqual(Buffer.from(await audio.arrayBuffer()),fs.readFileSync('public/assets/bgm.mp3').subarray(0,1024));
console.log('PASS: audio byte ranges, suffix ranges, invalid ranges, HEAD, deployed Worker asset and audio MIME type.');
