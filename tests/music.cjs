const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const nodes=new Map(),events={},audioEvents={},saved=new Map();let plays=0,pauses=0,blocked=false;
function node(key){if(!nodes.has(key))nodes.set(key,{hidden:key==='#music-panel',value:'20',textContent:'',classList:{toggle(){}},setAttribute(){}});return nodes.get(key);}
const toggles=[node('#header-music'),node('#game-music')];
const audio=node('#background-music');audio.paused=true;audio.currentTime=12;
audio.addEventListener=(name,f)=>audioEvents[name]=f;
audio.play=async()=>{plays++;if(blocked){const e=new Error();e.name='NotAllowedError';throw e;}audio.paused=false;audioEvents.play?.();};
audio.pause=()=>{pauses++;audio.paused=true;audioEvents.pause?.();};
const document={hidden:false,querySelector:node,querySelectorAll:()=>toggles,addEventListener:(name,f)=>events[name]=f};
const window={};
vm.runInNewContext(fs.readFileSync('public/music.js','utf8'),{window,document,localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}});
(async()=>{
 assert.equal(plays,0,'Do not autoplay before an interaction');assert.equal(audio.loop,true);assert.equal(audio.volume,.2);
 assert.equal(await window.gameMusic.startIfEnabled(),true);assert.equal(plays,1);assert.equal(audio.paused,false);
 toggles[0].onclick();assert.equal(node('#music-panel').hidden,false);
 node('#music-close').onclick();assert.equal(node('#music-panel').hidden,true);assert.equal(audio.paused,false,'Closing settings must not stop background music');
 window.gameMusic.bindButtons();assert.equal(audio.paused,false,'Rerendering puzzle must not interrupt music');
 node('#music-volume').value='40';node('#music-volume').oninput();assert.equal(audio.volume,.4);
 window.gameMusic.duck();assert.equal(audio.volume,.12);window.gameMusic.restoreVolume();assert.equal(audio.volume,.4);
 node('#music-play').onclick();assert.equal(audio.paused,true);const count=plays;await window.gameMusic.startIfEnabled();assert.equal(plays,count,'Respect manually paused music');
 node('#music-play').onclick();await Promise.resolve();assert.equal(audio.paused,false);
 document.hidden=true;events.visibilitychange();assert.equal(audio.paused,true);document.hidden=false;events.visibilitychange();await Promise.resolve();assert.equal(audio.paused,false);
 window.gameMusic.stop();assert.equal(audio.paused,true);assert.equal(audio.currentTime,0);assert.equal(node('#music-panel').hidden,true);
 blocked=true;assert.equal(await window.gameMusic.startIfEnabled(),false);assert.match(node('#music-status').textContent,/Ketuk Putar/);
 audioEvents.error();assert.match(node('#music-status').textContent,/belum bisa dimuat/);
 const html=fs.readFileSync('public/index.html','utf8');assert.match(html,/<audio[^>]+src="assets\/bgm\.mp3/);assert.equal(/youtube|iframe/i.test(html),false);
 assert.deepEqual(fs.readFileSync('public/assets/bgm.mp3'),fs.readFileSync('musik/bgm.mp3'));
 console.log('PASS: native background MP3, first gesture, loop, continuous playback with settings closed, volume, narration ducking, pause/resume, logout stop, autoplay fallback and exact supplied audio.');
})().catch(error=>{console.error(error);process.exitCode=1;});
