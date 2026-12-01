// Frontend tap flow with a stubbed authenticated API. Browser layout is not covered.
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
 let run;const serverProgress=[];const correct=[0,0,1,2,1,1];const Accounts={user:{id:'group-1',role:'group',name:'Test'},init(){},bar(){return ''},bind(){},renderLogin(){},renderAdmin(){},updateProgress(rows){run('completed='+JSON.stringify(rows.map(r=>r.level-1)));},async api(path,options){const input=options.body;if(path.endsWith('/start'))return{challenge:'test-token',progress:serverProgress};if(input.answer!==correct[input.level-1])return{correct:false};if(!serverProgress.some(p=>p.level===input.level))serverProgress.push({level:input.level});return{correct:true,progress:serverProgress};}};
 const context=vm.createContext({Accounts,document:{body:new Element(),querySelector:query,querySelectorAll:s=>[...main.querySelectorAll(s),...content.querySelectorAll(s)]},window:{scrollTo(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},setTimeout:f=>{timers.set(++timerId,f);return timerId;},clearTimeout:id=>timers.delete(id),matchMedia:()=>({matches:true}),console,Math});
 for(const file of ['public/heroes.js','public/app.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
 run=s=>vm.runInContext(s,context);run('renderHome()');
 return{run,main,content,query,storage,timers,flush(id){const f=timers.get(id);assert.ok(f,'Expected timer');timers.delete(id);f();}};
}

(async()=>{
 const h=harness();assert.match(h.main.innerHTML,/0 dari 6 tokoh/);assert.equal(h.main.innerHTML.includes('data-size='),false,'Player cannot choose piece count');
 assert.equal((h.main.innerHTML.match(/class="character is-locked"/g)||[]).length,5,'Only first hero is initially open');
 const correct=[0,0,1,2,1,1];
 for(let level=0;level<6;level++){
  await h.run(`startGame(${level})`);const count=level<2?4:9;
  assert.equal(h.run('size*size'),count);assert.equal(h.run('order.length'),count);assert.match(h.main.innerHTML,/data-account-logout>Logout/,'Logout available while playing');
  h.run('selected=1;place(0)');assert.equal(h.run('placed.length'),0);
  for(let piece=0;piece<count;piece++){
   h.main.querySelectorAll('[data-piece]').find(b=>Number(b.dataset.piece)===piece).onclick();
   h.main.querySelectorAll('[data-slot]').find(b=>Number(b.dataset.slot)===piece).onclick();
  }
  assert.equal(h.run('completed.length'),level);h.flush(h.run('finishTimer'));
  assert.match(h.content.innerHTML,/data-account-logout>Logout/,'Logout available in quiz');const answers=h.content.querySelectorAll('[data-answer]');assert.equal(answers.length,3);
  await answers[(correct[level]+1)%3].onclick();assert.equal(h.run('completed.length'),level);
  await answers[correct[level]].onclick();assert.equal(h.run('completed.length'),level+1);assert.ok(answers.every(b=>b.disabled));
  h.flush(h.run('successTimer'));assert.match(h.content.innerHTML,/Progres|Kamu sudah mengenal/);
 }
 h.run('renderHome()');assert.equal(h.main.innerHTML.includes('character is-locked'),false,'Unlocked heroes return to color');
 h.run('renderCollection()');assert.match(h.main.innerHTML,/18 dari 18 bintang/);
 for(let i=1;i<=6;i++){const bytes=fs.readFileSync(`public/assets/level${i}.png`);assert.equal(bytes.readUInt32BE(16),400);assert.equal(bytes.readUInt32BE(20),400);}
 const stale=harness();stale.run('Accounts.api=()=>new Promise(resolve=>globalThis.finishStart=resolve)');const pending=stale.run('startGame(0)');stale.run("Accounts.user={id:'group-2',role:'group'};finishStart({challenge:'old',progress:[{level:1}]})");await pending;assert.equal(stale.run('view'),'explore');assert.equal(stale.run('completed.length'),0,'Do not apply stale progress after account switch');
 console.log('PASS: frontend fixed piece counts, no difficulty selector, six tap-and-place puzzles, async server quiz checks, retries, completion, and collection.');
})().catch(error=>{console.error(error);process.exitCode=1;});
