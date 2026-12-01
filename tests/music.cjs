const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const elements=new Map(),events={},timers=new Map();let options,plays=0,pauses=0,volume=0,id=0,scripts=0;
function element(key){if(!elements.has(key))elements.set(key,{hidden:key==='#music-panel',value:'20',textContent:'',classList:{toggle(){}},setAttribute(){},scrollIntoView(){}});return elements.get(key);}
const toggles=[element('#header-music'),element('#game-music')];
const player={playVideo(){plays++;},pauseVideo(){pauses++;},setVolume(v){volume=v;},getIframe(){return{setAttribute(){}};}};
const document={hidden:false,querySelector:element,querySelectorAll:()=>toggles,addEventListener:(name,f)=>events[name]=f,createElement:()=>({}),head:{appendChild(){scripts++;}}};
const window={YT:{Player:class{constructor(_id,opts){options=opts;return player;}}}};
vm.runInNewContext(fs.readFileSync('public/music.js','utf8'),{window,document,location:{origin:'https://puzzle.test'},setTimeout:f=>{timers.set(++id,f);return id;},clearTimeout:i=>timers.delete(i)});
assert.equal(scripts,0);assert.equal(plays,0,'No autoplay on page load');
toggles[0].onclick();assert.equal(options.videoId,'Zo1nt_j0NBo');assert.equal(options.playerVars.playsinline,1);assert.equal(options.height,200);assert.equal(element('#music-panel').hidden,false);
options.events.onReady({target:player});assert.equal(volume,20);assert.equal(plays,1);
options.events.onStateChange({data:1});assert.equal(element('#music-play').textContent,'Jeda musik');
element('#music-play').onclick();assert.equal(pauses,1);element('#music-play').onclick();assert.equal(plays,2);
element('#music-volume').value='35';element('#music-volume').oninput();assert.equal(volume,35);
options.events.onStateChange({data:1});document.hidden=true;events.visibilitychange();assert.ok(pauses>=2,'Pause when tab is hidden');
document.hidden=false;element('#music-close').onclick();assert.equal(element('#music-panel').hidden,true);
toggles[1].onclick();options.events.onAutoplayBlocked();assert.match(element('#music-status').textContent,/tombol putar/);
options.events.onError();assert.match(element('#music-status').textContent,/YouTube/);
console.log('PASS: requested video, no initial autoplay, play/pause, volume, close, hidden-tab pause, mobile autoplay fallback and playback errors.');
