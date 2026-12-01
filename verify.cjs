// Logic and interaction checks with a minimal DOM; browser layout is not covered.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function harness(initial={}){
 const storage=new Map(Object.entries(initial)),timers=new Map(),nodes=new Map();let timerId=0;
 class Element{
  constructor(attrs='',text=''){
   this.attrs=Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
   this.dataset=Object.fromEntries(Object.entries(this.attrs).filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5),v]));
   const classes=new Set((this.attrs.class||'').split(' '));
   this.classList={add:v=>classes.add(v),remove:v=>classes.delete(v),contains:v=>classes.has(v),toggle:(v,state)=>state?classes.add(v):classes.delete(v)};
   this.textContent=text.replace(/<[^>]*>/g,'');this.disabled=/\sdisabled(?:\s|$|=)/.test(attrs);this.style={};this.children=[];
  }
  set innerHTML(html){this.html=html;this.children=[...html.matchAll(/<(button|a|p)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map(m=>new Element(m[2],m[3]));}
  get innerHTML(){return this.html||'';}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(){}
  showModal(){this.open=true;}
  close(){this.open=false;}
  querySelectorAll(s){return this.children.filter(c=>s.startsWith('[data-')&&s.slice(1,-1)in c.attrs);}
 }
 const main=new Element(),content=new Element();nodes.set('#main',main);nodes.set('#modal-content',content);
 const query=s=>{
  if(nodes.has(s))return nodes.get(s);
  const found=[...main.children,...content.children].find(n=>'#'+n.attrs.id===s);if(found)return found;
  const n=new Element();nodes.set(s,n);return n;
 };
 const context=vm.createContext({document:{body:new Element(),querySelector:query,querySelectorAll:s=>[...main.querySelectorAll(s),...content.querySelectorAll(s)]},window:{scrollTo(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},setTimeout:f=>{timers.set(++timerId,f);return timerId;},clearTimeout:id=>timers.delete(id),matchMedia:()=>({matches:true}),console,Math});
 for(const file of ['dist/heroes.js','dist/app.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
 return{run:s=>vm.runInContext(s,context),main,content,query,storage,timers,flush(id){const f=timers.get(id);assert.ok(f,'Expected timer');timers.delete(id);f();}};
}
const expected=[
 ['KH Ahmad Dahlan',['KH Ahmad Dahlan','Nyai Ahmad Dahlan','Ki Bagus Hadikusumo'],0],
 ['Siti Walidah',['Siti Walidah','Fatmawati','Siti Bariyah'],0],
 ['Ki Bagus Hadikusumo',['Hadji Abdul Rahman','Ki Bagus Hadikusumo','Hadji Anis'],1],
 ['AR Fachruddin',['Fakhruddin','Buya Hamka','AR Fachruddin'],2],
 ['Kasman Singodimedjo',['Fakhruddin','Kasman Singodimedjo','Abdul Kahar Muzakkir'],1],
 ['Fakhruddin',['Agus Salim','Fakhruddin','Gatot Mangkupraja'],1]
];
for(const size of [2,3]){
 const h=harness();assert.match(h.main.innerHTML,/0 dari 6 tokoh/);assert.equal(h.run('unlocked(1)'),false);h.run(`size=${size}`);
 for(let level=0;level<6;level++){
  const[name,options,correct]=expected[level];
  assert.equal(h.run(`heroes[${level}].name`),name);
  assert.deepEqual(JSON.parse(h.run(`JSON.stringify(heroes[${level}].options)`)),options);
  assert.equal(h.run(`heroes[${level}].correct`),correct);
  h.run(`startGame(${level})`);assert.match(h.main.innerHTML,new RegExp(`Tantangan ${level+1} / 6`));
  assert.equal(h.run('order.length'),size*size);assert.equal(h.run('new Set(order).size'),size*size);
  h.run('selected=1;place(0)');assert.equal(h.run('placed.length'),0,'Reject wrong slot');
  h.run('selected=null;place(0)');assert.equal(h.run('placed.length'),0,'Require selection');
  for(let piece=0;piece<size*size;piece++){
   h.main.querySelectorAll('[data-piece]').find(b=>Number(b.dataset.piece)===piece).onclick();
   assert.equal(h.run('selected'),piece);
   h.main.querySelectorAll('[data-slot]').find(b=>Number(b.dataset.slot)===piece).onclick();
  }
  assert.equal(h.run('quizPending'),true);assert.equal(h.run('completed.length'),level,'Require quiz before completion');
  h.run('selected=0;place(0)');assert.equal(h.run('placed.length'),size*size,'No duplicate pieces');
  h.flush(h.run('finishTimer'));assert.match(h.content.innerHTML,/Siapakah tokoh Muhammadiyah pada gambar ini/);
  const answers=h.content.querySelectorAll('[data-answer]');assert.equal(answers.length,3);
  answers.forEach((b,i)=>{assert.ok(b.textContent.includes(options[i]));assert.ok(b.textContent.startsWith('ABC'[i]));});
  answers[(correct+1)%3].onclick();assert.equal(h.run('completed.length'),level);assert.equal(answers[correct].disabled,false);
  answers[correct].onclick();assert.equal(h.run('completed.length'),level+1);assert.ok(answers.every(b=>b.disabled));assert.equal(h.run('quizPending'),false);
  assert.equal(JSON.parse(h.storage.get('taman-tokoh-v2')).length,level+1);
  h.flush(h.run('successTimer'));assert.ok(h.content.innerHTML.includes(name));
  h.query('#next-hero').onclick();
  if(level<5){assert.equal(h.run(`unlocked(${level+1})`),true);assert.equal(h.run('current'),level+1);}
  else{assert.match(h.main.innerHTML,/18 dari 18 bintang/);assert.equal(h.run('view'),'collection');}
 }
 assert.equal(harness(Object.fromEntries(h.storage)).run('completed.length'),6);
}
const legacy=harness({'taman-tokoh-v1':'[0,1,2,3,3,99]'});
assert.equal(legacy.run('JSON.stringify(completed)'),'[0,1,2]','Keep same heroes; do not transfer Mas Mansur completion to AR Fachruddin');
legacy.run('save()');assert.deepEqual(JSON.parse(legacy.storage.get('taman-tokoh-v2')),['ahmad-dahlan','siti-walidah','ki-bagus']);
assert.equal(harness({'taman-tokoh-v2':'broken'}).run('completed.length'),0);
assert.equal(harness({'taman-tokoh-v2':'["kasman","kasman",null,"invalid"]'}).run('JSON.stringify(completed)'),'[4]');
const pending=harness();pending.run('startGame(0);selected=0;place(0);selected=1;place(1);selected=2;place(2);selected=3;place(3)');
const timer=pending.run('finishTimer');pending.run('renderHome()');assert.equal(pending.timers.has(timer),false,'Cancel quiz on exit');
for(let i=1;i<=6;i++){
 const b=fs.readFileSync(`dist/assets/level${i}.png`);
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(b.readUInt32BE(16),400);assert.equal(b.readUInt32BE(20),400);
 if(fs.existsSync(`img/level${i}.png`))assert.deepEqual(b,fs.readFileSync(`img/level${i}.png`),'Use the provided portrait unchanged');
}
console.log('PASS: six exact A/B/C quizzes (A,A,B,C,B,B), 4/9-piece tap flow, retries, unlocks, 18 stars, save/restore, migration, timer cancellation, six original PNG portraits.');
