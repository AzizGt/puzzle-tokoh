// Logic checks without requiring a browser or third-party dependencies.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes=new Map();
function node(key){if(!nodes.has(key))nodes.set(key,{innerHTML:'',textContent:'',dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},querySelectorAll(){return[]},showModal(){this.open=true},close(){this.open=false}});return nodes.get(key)}
const saved=new Map(),timers=[];
const context=vm.createContext({document:{querySelector:node,querySelectorAll:()=>[]},window:{scrollTo(){}},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},setTimeout:f=>{timers.push(f);return timers.length},clearTimeout(){},matchMedia:()=>({matches:true}),console,Math});
vm.runInContext(fs.readFileSync('dist/app.js','utf8'),context);
const run=s=>vm.runInContext(s,context);
assert.match(node('#main').innerHTML,/Susun kepingnya/);
assert.equal(run('unlocked(0)'),true);assert.equal(run('unlocked(1)'),false);
for(const n of [2,3]){
 run(`size=${n}; startGame(0)`);
 assert.equal(run('order.length'),n*n);assert.equal(run('new Set(order).size'),n*n);
 run('selected=1;place(0)');assert.equal(run('placed.length'),0,'Wrong slot must not accept piece');
 run('selected=null;place(0)');assert.equal(run('placed.length'),0,'No selection must not place a piece');
 for(let i=0;i<n*n;i++)run(`selected=${i};place(${i})`);
 assert.equal(run('placed.length'),n*n);assert.equal(run('quizPending'),true);
 run('selected=0;place(0)');assert.equal(run('placed.length'),n*n,'Placed pieces cannot count twice');
 run('showQuiz()');assert.match(node('#modal-content').innerHTML,/Siapa nama tokoh ini/);
 assert.equal((node('#modal-content').innerHTML.match(/data-answer=/g)||[]).length,3);
}
run('completed=[0];save();renderHome()');assert.equal(run('unlocked(1)'),true);assert.equal(run('unlocked(2)'),false);assert.equal(saved.get('taman-tokoh-v1'),'[0]');
run('completed=[0,1,2,3];save();renderCollection()');assert.match(node('#main').innerHTML,/12 dari 12/);
run('startGame(3)');assert.equal(run('current'),3);assert.equal(run('placed.length'),0);
for(let i=0;i<4;i++){const bytes=fs.readFileSync(`dist/assets/hero-${i}.jpg`);assert.equal(bytes[0],255);assert.equal(bytes[1],216);assert.ok(bytes.length>5000)}
console.log('PASS: 4/9 pieces, shuffle, wrong placement, selection, duplicate prevention, quiz gating, unlocks, persistence, collection, restart, and 4 JPEG assets.');
