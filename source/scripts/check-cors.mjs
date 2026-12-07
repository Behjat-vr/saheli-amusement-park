import assert from 'node:assert/strict';
import {api} from '../worker/api.js';
import {OPEN_AT,CLOSE_AT} from '../worker/schedule.js';
const realNow=Date.now;
const origin='https://behjat-vr.github.io';
const env={DB:{prepare(){return {bind(){return this},async run(){return {}},async all(){return {results:[]}}}}}};
try{
 Date.now=()=>OPEN_AT+60000;
 let r=await api(new Request('https://game.test/api/records',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}}),env);assert.equal(r.status,204);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
 r=await api(new Request('https://game.test/api/records',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({id:'pages-record-test',name:'آزمون',score:55})}),env);assert.equal(r.status,201);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
 r=await api(new Request('https://game.test/api/records',{headers:{Origin:origin}}),env);assert.equal(r.status,200);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
 r=await api(new Request('https://game.test/api/records',{method:'OPTIONS',headers:{Origin:'https://other.example'}}),env);assert.equal(r.status,403);assert.equal(r.headers.get('Access-Control-Allow-Origin'),null);
 Date.now=()=>CLOSE_AT;
 r=await api(new Request('https://game.test/api/records',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'}),env);assert.equal(r.status,403);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
 r=await api(new Request('https://game.test/api/availability',{headers:{Origin:origin}}),env);assert.equal((await r.json()).status,'closed');
}finally{Date.now=realNow}
console.log('PASS: Pages preflight, shared leaderboard GET/POST, explicit allowed origin, denial of unrelated origins, and server-side closing-time enforcement.');
