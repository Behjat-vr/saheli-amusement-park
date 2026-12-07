import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import worker from '../dist/server/index.js';
import {OPEN_AT,CLOSE_AT,availability} from '../worker/schedule.js';
const cases=[[OPEN_AT-1,'upcoming'],[OPEN_AT,'open'],[OPEN_AT+1,'open'],[CLOSE_AT-1,'open'],[CLOSE_AT,'closed'],[CLOSE_AT+1,'closed']];
assert.equal(new Date(OPEN_AT).toISOString(),'2026-12-07T06:30:00.000Z');assert.equal(new Date(CLOSE_AT).toISOString(),'2026-12-07T18:30:00.000Z');
assert.equal(new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',dateStyle:'full'}).format(OPEN_AT),'۱۴۰۵ آذر ۱۶, دوشنبه');
const realNow=Date.now;let count=0;
try{for(const [time,status] of cases){
 Date.now=()=>time;assert.equal(availability().status,status);
 let r=await worker.fetch(new Request('https://game.test/'),{});assert.equal(r.status,200);assert.ok(r.headers.get('cache-control').includes('no-store'));const html=await r.text();
 if(status==='open'){assert.ok(html.includes('question-bank'));assert.ok(html.includes('clockServer=Number(\''+time+'\')'));assert.ok(!html.includes('__SERVER_NOW__'))}else{assert.ok(!html.includes('question-bank'));assert.ok(!html.includes('startForm'));assert.ok(html.includes(status==='upcoming'?'هنوز زمان بازی نرسیده':'زمان بازی به پایان رسید'))}
 r=await worker.fetch(new Request('https://game.test/api/availability'),{});assert.equal(r.status,200);assert.equal((await r.json()).status,status);
 const DB={prepare(){count++;return {bind(){return this},async run(){return {}},async all(){return {results:[]}}}}};
 r=await worker.fetch(new Request('https://game.test/api/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:'run-test-001',name:'کاپیتان',score:55})}),{DB});assert.equal(r.status,status==='open'?201:403);
 r=await worker.fetch(new Request('https://game.test/api/records'),{DB});assert.equal(r.status,status==='open'?200:403);
}assert.equal(count,6)}finally{Date.now=realNow}
// Already-open browser tab: reaching 22:00 locks immediately without relying on the device's wall clock.
const raw=readFileSync('index.html','utf8'),js=[...raw.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].at(-1)[1].replace('__SERVER_NOW__',String(CLOSE_AT-1000));
const bank=JSON.parse(raw.match(/<script id="question-bank" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const nodes=new Map(),node=()=>({textContent:'',value:'کاپیتان',style:{},classList:{add(){},remove(){},toggle(){},contains(){return true}},append(){},replaceChildren(){},setAttribute(){},addEventListener(){},focus(){}});let mono=0;let coverCount=0;
const canvas=node();canvas.getContext=()=>({setTransform(){}});canvas.getBoundingClientRect=()=>({width:800,height:270});nodes.set('arena',canvas);nodes.set('question-bank',{textContent:JSON.stringify(bank)});
const c=vm.createContext({document:{body:{append(){coverCount++}},getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},createElement:node,addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},performance:{now:()=>mono},crypto:globalThis.crypto,fetch:async()=>new Response('{}'),AbortSignal,window:{},matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame(){},setInterval(){}});
vm.runInContext(js,c);assert.equal(vm.runInContext('checkGameWindow()',c),true);vm.runInContext('start();state.score=55',c);mono=1000;assert.equal(vm.runInContext('checkGameWindow()',c),false);assert.equal(vm.runInContext('state.mode',c),'locked');assert.equal(coverCount,1);vm.runInContext('resolveAnswer(Number(state.q.answer));start()',c);assert.equal(vm.runInContext('state.score',c),55);assert.equal(coverCount,1);
console.log('PASS: Tehran schedule, exact opening/closing boundaries, HTML/API server locks, no-store, server-anchored closing of an active game, and no new scoring after close.');
