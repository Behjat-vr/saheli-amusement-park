import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS,createSim,resetSim,stepSim,poses} from '../quake/model.js';
import worker from '../dist/server/index.js';
const advance=(s,seconds)=>{for(let i=0;i<seconds*60;i++){stepSim(s,1/60);assert.ok(s.stress>=0&&s.stress<=1);assert.ok(s.pLeft<=1&&s.pRight<=1)}};
assert.equal(LEVELS.length,3);assert.equal(new Set(LEVELS.map(l=>l.fault)).size,3);
for(let level=0;level<3;level++){
 let s=resetSim(createSim(level),false,level);advance(s,30);assert.equal(s.phase,'playing','No need to rush or hold two controls');assert.equal(s.stress,0);
 s=resetSim(s,false,level);s.running=true;advance(s,5);assert.equal(s.phase,'won','One toggle completes each easy stage');assert.ok(s.leftParked&&s.rightParked);assert.equal(s.stress,0);
 s=resetSim(s,false,level);s.running=true;advance(s,1);s.running=false;advance(s,1);const stopped=s.pLeft;advance(s,2);assert.ok(Math.abs(s.pLeft-stopped)<.04,'Stopping should settle gently');
 s=resetSim(s,true,level);advance(s,5);assert.equal(s.phase,'playing');assert.ok(s.stress>.7);advance(s,2);assert.equal(s.phase,'quake');advance(s,5);assert.equal(s.phase,'review');assert.equal(s.stress,0);
 const p=poses(s);if(level===0){assert.ok(p.right.y<-.7);assert.ok(p.right.tilt>0)}if(level===1){assert.ok(p.right.y<-.6);assert.ok(p.right.x-p.left.x>5)}if(level===2){assert.equal(p.right.y,0);assert.equal(p.left.y,0);assert.ok(p.right.z-p.left.z>2)}
}
let training=resetSim(createSim(),false,0,true);advance(training,180);assert.equal(training.phase,'playing');assert.equal(training.pLeft,0);assert.equal(training.stress,0);training.running=true;advance(training,1);assert.ok(training.pLeft>0);training.running=false;advance(training,10);assert.equal(training.stress,0);assert.equal(training.phase,'playing');
for(const path of ['/earthquake','/earthquake/','/quake/app.js','/quake/model.js','/quake/software-renderer.js','/quake/three.js']){const r=await worker.fetch(new Request('https://game.test'+path),{});assert.equal(r.status,200,path);assert.ok(r.headers.get('Content-Type').includes(path.includes('.js')?'javascript':'html'));assert.ok((await r.text()).length>100)}
const html=readFileSync('quake/index.html','utf8'),app=readFileSync('quake/app.js','utf8');for(const m of app.matchAll(/\$\('([^']+)'\)/g))assert.ok(html.includes('id="'+m[1]+'"'),'Missing UI '+m[1]);
assert.ok(html.includes('لازم نیست دکمه را نگه داری'));assert.ok(!html.includes('id="leftPad"'));assert.ok(html.includes('id="moveBtn"'));
console.log('PASS: one-button motion, all 3 stages, gentle stop, no early pressure, unlimited safe practice, three distinct earthquake animations, stress release, every asset and UI reference.');
