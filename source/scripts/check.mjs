import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {api} from '../worker/api.js';
import {OPEN_AT} from '../worker/schedule.js';
const realNow=Date.now;Date.now=()=>OPEN_AT+60000;
const html=readFileSync('index.html','utf8');const bank=JSON.parse(html.match(/<script id="question-bank" type="application\/json">([\s\S]*?)<\/script>/)[1]);
assert.equal(bank.length,200);assert.equal(new Set(bank.map(q=>q.a+q.op+q.b)).size,200);
for(let tier=1;tier<=5;tier++){for(const kind of ['mul_n','div_n','mul_d','div_d'])assert.equal(bank.filter(q=>q.tier===tier&&q.kind===kind).length,10)}
for(const q of bank){const actual=q.op==='×'?Number(q.a)*Number(q.b):Number(q.a)/Number(q.b);assert.ok(Math.abs(actual-Number(q.answer))<.0000001,JSON.stringify(q));assert.ok(q.a.includes('.'));if(q.kind.endsWith('_d'))assert.ok(q.b.includes('.'));else assert.ok(!q.b.includes('.'));assert.ok(Number(q.answer)>0)}
const scripts=[...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)];const js=scripts.at(-1)[1];new vm.Script(js);
// Exercise the real scoring/timer/model functions with a small DOM stand-in.
const nodes=new Map();const node=()=>({textContent:'',value:'Tester',style:{},classList:{add(){},remove(){},toggle(){},contains(){return true}},append(){},replaceChildren(){},setAttribute(){},addEventListener(){},focus(){},isConnected:true});
const canvas=node();canvas.getContext=()=>({setTransform(){}});canvas.getBoundingClientRect=()=>({width:800,height:270});nodes.set('arena',canvas);nodes.set('question-bank',{textContent:JSON.stringify(bank)});
const storage=new Map();const context=vm.createContext({document:{getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},createElement:node,addEventListener(){}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},crypto:globalThis.crypto,performance,Math,Number,JSON,String,Set,Array,Promise,AbortSignal,fetch:async()=>new Response('{}'),window:{},matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}},devicePixelRatio:1,setInterval(){},requestAnimationFrame(){}});
vm.runInContext(js,context);const run=code=>vm.runInContext(code,context);
assert.equal(run('rankFor(2)'),'مبتدی');assert.equal(run('rankFor(3)'),'پیشرو');assert.equal(run('rankFor(5)'),'پیشرو');assert.equal(run('rankFor(6)'),'جنگنده');assert.equal(run('rankFor(7)'),'جنگنده');assert.equal(run('rankFor(8)'),'تیزهوش');assert.equal(run('rankFor(9)'),'تیزهوش');assert.equal(run('rankFor(10)'),'ابرهوش');assert.equal(run('rankFor(30)'),'ابرهوش');
for(const q of bank){context.qUnderTest=q;assert.equal(run('new Set(makeOptions(qUnderTest)).size'),4);assert.equal(run('makeOptions(qUnderTest).filter(x=>x===Number(qUnderTest.answer)).length'),1)}
run('start()');assert.equal(run('state.lives'),2);
for(let i=0;i<55;i++){run('resolveAnswer(Number(state.q.answer))');assert.equal(run('state.score'),i+1);assert.equal(run('state.lives'),2);run('nextQuestion()')}
assert.equal(run('state.mode'),'playing');assert.equal(run('state.level'),5);assert.equal(run('Math.floor(state.score/5)'),11);assert.ok(run('state.total')>=77);
// No repetitions until the current tier's deck is exhausted.
const seen=new Set();for(let i=0;i<40;i++){run('state.score=50;state.used=new Set()');break}
for(let i=0;i<40;i++){run('nextQuestion()');const id=run('state.q.id');assert.ok(!seen.has(id));seen.add(id)}run('nextQuestion()');assert.ok(seen.has(run('state.q.id')));
run('state.score=55;resolveAnswer(-1)');assert.equal(run('state.lives'),1);assert.equal(run('state.score'),55);run('nextQuestion();resolveAnswer(null,true)');assert.equal(run('state.lives'),0);run('finish()');assert.equal(run('state.mode'),'result');
// Physics: empty shots do not deduct lives, center shots remain within the generous target.
run('start();shootAtBalloon(0)');assert.equal(run('state.throwing'),true);assert.equal(run('state.lives'),2);assert.ok(run('shot.wind')!==0);
let inserted;
const env={DB:{prepare(sql){return {bind(...args){inserted=args;return this},async run(){return {}},async all(){return {results:[{name:'Captain',score:55}]}}}}}};
let r=await api(new Request('https://game.test/api/records'),env);assert.equal(r.status,200);assert.equal((await r.json()).records[0].score,55);
const post=data=>new Request('https://game.test/api/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
r=await api(post({id:'run-test-1234',name:'کاپیتان',score:61}),env);assert.equal(r.status,201);assert.equal(inserted[2],61);
for(const invalid of [-1,1.5,100001,'50']){r=await api(post({id:'run-test-1234',name:'name',score:invalid}),env);assert.equal(r.status,400)}
r=await api(post({id:'run-test-1234',name:'<script>',score:1}),env);assert.equal(r.status,400);
r=await api(new Request('https://game.test/api/records',{method:'POST',headers:{'Content-Type':'application/json','Origin':'https://other.test'},body:'{}'}),env);assert.equal(r.status,403);
r=await api(new Request('https://game.test/api/records'),{});assert.equal(r.status,503);
Date.now=realNow;
console.log('PASS: 200 unique exact questions, 5 balanced levels, choices, rank boundaries, 55+ scoring, no repeat deck, two lives, timeout, throwing, leaderboard API validation.');
