import * as THREE from '/quake/three.js';
import {LEVELS,createSim,resetSim,stepSim,poses} from '/quake/model.js';
import {SoftwareRenderer} from '/quake/software-renderer.js';
const $=id=>document.getElementById(id),fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const canvas=$('world'),sim=createSim();let paused=false,resultShown=false,training=false,practiceStarted=false,practiceDone=false,menuWasPaused=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})}catch{try{renderer=new SoftwareRenderer({canvas})}catch{$('errorPanel').classList.remove('hidden');throw Error('3D rendering unavailable')}}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
const scene=new THREE.Scene();scene.background=new THREE.Color('#102b38');scene.fog=new THREE.FogExp2('#102b38',.014);
const camera=new THREE.PerspectiveCamera(43,1,.1,180);
scene.add(new THREE.HemisphereLight('#d5f7f0','#523e37',2));
const sun=new THREE.DirectionalLight('#fff0c8',3.3);sun.position.set(-7,15,9);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-14,right:14,top:11,bottom:-11,near:1,far:45});sun.shadow.normalBias=.035;sun.shadow.bias=-.0002;scene.add(sun);
const rim=new THREE.DirectionalLight('#7ebce8',2.2);rim.position.set(6,5,-10);scene.add(rim);
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.88,metalness:0,...extra});
const materials={base:mat('#1d3b46'),trim:mat('#426b70',{metalness:.4,roughness:.45}),gold:mat('#ceaa6f',{metalness:.25,roughness:.5}),goal:mat('#83e1bd',{emissive:'#5ed5a3',emissiveIntensity:.35}),dark:mat('#142f3c')};
function mesh(geometry,material,parent=scene){const m=new THREE.Mesh(geometry,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function box(w,h,d,x,y,z,material,parent=scene){const m=mesh(new THREE.BoxGeometry(w,h,d),material,parent);m.position.set(x,y,z);return m}
function cylinder(r1,r2,h,x,y,z,material,parent=scene){const m=mesh(new THREE.CylinderGeometry(r1,r2,h,20),material,parent);m.position.set(x,y,z);return m}
const stage=new THREE.Group();scene.add(stage);
box(19.2,.8,7.4,0,-1.55,0,materials.base,stage);box(19.5,.1,7.7,0,-1.11,0,materials.trim,stage);box(19.6,.12,7.8,0,-1.96,0,materials.dark,stage);
for(const x of [-8.5,8.5])for(const z of [-2.7,2.7])cylinder(.24,.35,.8,x,-2.36,z,materials.dark,stage);
// A clear stage: plates, layers and destination outlines.
function seed(n){return Math.sin(n*127.1+311.7)*43758.5453%1}
function noise(n){return Math.abs(seed(n))}
const plateMeshes=[];
function makeLayer(y,h,color,offset,parent){
 const g=new THREE.BoxGeometry(4.8,h,4.45,5,1,4),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),base=p.getY(i);const wiggle=Math.sin(x*2.7+offset)*Math.cos(z*2.2-offset)*.035;p.setXYZ(i,x+Math.sin(z*4.2+offset)*.022,base+y+wiggle,z+Math.sin(x*4.6+offset)*.022)}g.computeVertexNormals();
 const colors=[];for(let i=0;i<p.count;i++){const c=new THREE.Color(color);const n=.87+noise(p.getX(i)*3.1+p.getY(i)*5.7+p.getZ(i)*9.1)*.26;c.multiplyScalar(n);colors.push(c.r,c.g,c.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return mesh(g,mat('#ffffff',{vertexColors:true,flatShading:true}),parent)
}
function terrain(isLand,parent){const g=new THREE.PlaneGeometry(4.8,4.45,18,16);g.rotateX(-Math.PI/2);const p=g.attributes.position,colors=[];for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);const h=.13*Math.sin(x*1.6)*Math.cos(z*1.4)+.04*Math.sin(x*6+z*4);p.setY(i,.87+h);const c=new THREE.Color(isLand?'#8a9b67':'#677d7a');c.multiplyScalar(.84+noise(x*5.2+z*3.1)*.28);colors.push(c.r,c.g,c.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();const top=mesh(g,mat('#ffffff',{vertexColors:true,flatShading:true}),parent);return top}
function makePlate(isLand){const root=new THREE.Group();stage.add(root);const pieces=[];pieces.push(makeLayer(-.65,.5,'#4e4b45',1,root),makeLayer(-.19,.42,'#987456',2,root),makeLayer(.18,.31,isLand?'#bd9b73':'#586970',3,root),makeLayer(.49,.3,isLand?'#c3aa82':'#708183',4,root),makeLayer(.76,.22,isLand?'#9b986f':'#70807e',5,root));terrain(isLand,root);
 if(isLand){for(let i=0;i<7;i++){const m=mesh(new THREE.DodecahedronGeometry(.65+noise(i)*.45,0),mat(i%2?'#a3aa8b':'#b8b39a',{flatShading:true}),root);m.position.set(-.7+noise(i+2)*1.6,1.0+noise(i+8)*.3,-1.15+noise(i+14)*.9);m.scale.set(1,1+noise(i+19)*.8,.85);m.rotation.y=i;}
 const trunkMat=mat('#665444'),leafMat=mat('#537c60');for(let i=0;i<15;i++){const x=-2+noise(i+22)*4,z=.1+noise(i+37)*1.8;cylinder(.035,.05,.3,x,1.07,z,trunkMat,root);const tree=mesh(new THREE.ConeGeometry(.17,.55,6),leafMat,root);tree.position.set(x,1.4,z)}
 const hut=new THREE.Group();root.add(hut);hut.position.set(-1.5,1.02,1);box(.35,.25,.32,0,.1,0,mat('#d7ba88'),hut);const r=mesh(new THREE.ConeGeometry(.3,.18,4),mat('#8a5e48'),hut);r.rotation.y=Math.PI/4;r.position.y=.32;
 }else{const water=mesh(new THREE.PlaneGeometry(4.55,4.15,10,10),mat('#318393',{transparent:true,opacity:.6,roughness:.25,metalness:.25,side:THREE.DoubleSide}),root);water.rotation.x=-Math.PI/2;water.position.y=1.02;water.castShadow=false;for(let i=0;i<5;i++){const rock=mesh(new THREE.DodecahedronGeometry(.3+noise(i)*.2,0),mat('#6a7673'),root);rock.position.set(-1.5+noise(i+16)*3,1.01,-1.5+noise(i+10)*3)}}
 root.userData.isLand=isLand;plateMeshes.push(root);return root}
const land=makePlate(true),ocean=makePlate(false);
const goalGroups=[];
for(const x of [-5.3,5.3]){const group=new THREE.Group();group.position.set(x,-.97,0);stage.add(group);for(const z of [-2.48,2.48])box(5.15,.035,.07,0,0,z,materials.goal,group);for(const px of [-2.58,2.58])box(.07,.035,4.96,px,0,0,materials.goal,group);goalGroups.push(group)}
// The fault's focus and surface point appear only during an earthquake.
const focusGroup=new THREE.Group();stage.add(focusGroup);focusGroup.visible=false;const focus=mesh(new THREE.SphereGeometry(.12,16,12),mat('#ffbd76',{emissive:'#f49d50',emissiveIntensity:2}),focusGroup);focus.position.set(0,.1,0);const epi=mesh(new THREE.SphereGeometry(.07,12,8),materials.goal,focusGroup);epi.position.set(0,1.48,0);const vertical=mesh(new THREE.CylinderGeometry(.009,.009,1.35,6),mat('#f3d09a'),focusGroup);vertical.position.set(0,.8,0);
const waves=[];for(let i=0;i<5;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,14),new THREE.MeshBasicMaterial({color:i%2?'#a1e6e0':'#ffce87',wireframe:true,transparent:true,opacity:0,depthWrite:false}));m.position.set(0,.1,0);m.visible=false;stage.add(m);waves.push(m)}
const dustGeom=new THREE.BufferGeometry(),dustPos=new Float32Array(90*3);for(let i=0;i<90;i++){dustPos[i*3]=(noise(i+40)-.5)*.8;dustPos[i*3+1]=1+noise(i+50)*.5;dustPos[i*3+2]=(noise(i+60)-.5)*3}dustGeom.setAttribute('position',new THREE.BufferAttribute(dustPos,3));const dust=new THREE.Points(dustGeom,new THREE.PointsMaterial({color:'#e4c4a0',size:.07,transparent:true,opacity:0,depthWrite:false}));stage.add(dust);
// A single toggle guides both plates. Camera movement never moves a plate.
let azimuth=.32,phi=.56,targetAz=.32,targetPhi=.56,radius=23,targetRadius=23,zoom=1,drag=null,alternateView=false;
canvas.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;targetAz-=(e.clientX-drag.x)*.006;targetPhi=THREE.MathUtils.clamp(targetPhi+(e.clientY-drag.y)*.004,.15,1.15);drag.x=e.clientX;drag.y=e.clientY});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>drag=null);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=THREE.MathUtils.clamp(zoom+e.deltaY*.0008,.8,1.35)},{passive:false});
let completed=new Set;try{const saved=JSON.parse(localStorage.getItem('saheli-quake-completed-v2')||'[]');if(Array.isArray(saved))completed=new Set(saved.filter(n=>Number.isInteger(n)&&n>=0&&n<3))}catch{}
function remember(){try{localStorage.setItem('saheli-quake-completed-v2',JSON.stringify([...completed]))}catch{}}
function hideOverlays(){for(const id of ['introOverlay','lessonOverlay','resultOverlay','menuOverlay','learnOverlay','stagesOverlay'])$(id).classList.add('hidden')}
function levelCamera(){targetAz=sim.level===2?.18:.32;targetPhi=sim.level===2?.93:.56;zoom=1;alternateView=false}
function updateStageHeader(){const level=LEVELS[sim.level];$('levelCount').textContent=training?'آموزش کوتاه':`مرحلهٔ ${fa(sim.level+1)} از ۳`;$('levelTitle').textContent=training?'یک دکمه، دو ورقه':level.name;$('levelDots').replaceChildren();for(let i=0;i<3;i++){const dot=document.createElement('i');dot.className=i===sim.level?'on':completed.has(i)?'done':'';$('levelDots').append(dot)}$('stageFact').textContent=level.fact}
function showLesson(tag,title,text,button,action){paused=true;$('lessonTag').textContent=tag;$('lessonTitle').textContent=title;$('lessonText').textContent=text;$('lessonBtn').textContent=button;$('lessonBtn').onclick=()=>{$('lessonOverlay').classList.add('hidden');action()};$('lessonOverlay').classList.remove('hidden')}
function tutorial(){hideOverlays();resetSim(sim,false,0,true);training=true;practiceStarted=false;practiceDone=false;paused=false;resultShown=false;sim.running=false;levelCamera();updateStageHeader();syncHUD()}
function finishPractice(){if(practiceDone)return;practiceDone=true;sim.running=false;showLesson('آموزش تمام شد','آفرین؛ کنترل را یاد گرفتی!','یک بار برای حرکت و یک بار برای توقف. در هر مرحله، ورقه‌ها خودشان در مقصد می‌ایستند.','رفتن به مرحلهٔ ۱',()=>prepareLevel(0))}
function prepareLevel(index){hideOverlays();training=false;resetSim(sim,false,index);sim.phase='ready';sim.running=false;resultShown=false;updateStageHeader();levelCamera();const level=LEVELS[index];showLesson(`مرحلهٔ ${fa(index+1)} از ۳ · ${level.type}`,level.name,level.hint+' فقط «حرکت آرام» را یک بار بزن. بعد از رسیدن، حرکت طبیعی این مرز را می‌بینیم.','شروع مرحله',()=>startLevel(index));syncHUD()}
function startLevel(index){hideOverlays();training=false;resetSim(sim,false,index);paused=false;resultShown=false;levelCamera();updateStageHeader();syncHUD()}
function startDemo(){hideOverlays();training=false;resetSim(sim,true,sim.level);paused=false;resultShown=false;sim.running=false;targetAz=sim.level===2?.05:.07;targetPhi=sim.level===2?1.04:.2;zoom=1;updateStageHeader();syncHUD()}
function toggleMove(){if(paused||sim.phase!=='playing'||sim.demo)return;sim.running=!sim.running;if(training){if(sim.running)practiceStarted=true;else if(practiceStarted)finishPractice()}syncHUD()}
$('moveBtn').onclick=toggleMove;$('tutorialBtn').onclick=tutorial;$('skipBtn').onclick=()=>prepareLevel(0);
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&e.target===document.body){e.preventDefault();toggleMove()}});
document.addEventListener('visibilitychange',()=>{drag=null;if(document.hidden&&!paused&&['playing','quake'].includes(sim.phase)){menuWasPaused=false;paused=true;$('menuOverlay').classList.remove('hidden');syncHUD()}});
$('menuBtn').onclick=()=>{menuWasPaused=paused;paused=true;$('menuOverlay').classList.remove('hidden')};
function closeMenu(){$('menuOverlay').classList.add('hidden');paused=menuWasPaused;syncHUD()}
$('closeMenu').onclick=closeMenu;$('resumeBtn').onclick=closeMenu;$('trainAgainBtn').onclick=tutorial;
function stageMenu(){hideOverlays();paused=true;$('stagesList').replaceChildren();LEVELS.forEach((level,i)=>{const b=document.createElement('button');b.textContent=`${fa(i+1)}. ${level.name}${completed.has(i)?' ✓':''}`;b.onclick=()=>prepareLevel(i);$('stagesList').append(b)});$('stagesOverlay').classList.remove('hidden')}
$('stagesBtn').onclick=stageMenu;$('closeStages').onclick=()=>{$('stagesOverlay').classList.add('hidden');$('menuOverlay').classList.remove('hidden')};
$('learnBtn').onclick=()=>{$('menuOverlay').classList.add('hidden');$('stageFact').textContent=LEVELS[sim.level].fact;$('learnOverlay').classList.remove('hidden')};$('closeLearn').onclick=()=>{$('learnOverlay').classList.add('hidden');$('menuOverlay').classList.remove('hidden')};
$('viewBtn').onclick=()=>{alternateView=!alternateView;targetAz=.12;targetPhi=alternateView?.2:(sim.level===2?.93:.56);closeMenu()};
function showResult(won){
 if(resultShown)return;resultShown=true;sim.running=false;
 if(training){finishPractice();return}
 const level=LEVELS[sim.level];$('resultTag').textContent=`مرحلهٔ ${fa(sim.level+1)} · ${level.type}`;$('resultIcon').textContent=won?'✦':'◉';$('resultTitle').textContent=won?'رسیدی! به همین راحتی.':'حالا چه اتفاقی افتاد؟';$('resultText').textContent=won?'کنترل مرحله را انجام دادی. حالا با هم می‌بینیم این نوع مرز چگونه می‌تواند بلرزد.':level.caption;
 $('quizWrap').classList.toggle('hidden',won);$('replayDemoBtn').classList.toggle('hidden',won);$('replayDemoBtn').onclick=startDemo;
 const action=$('resultAction');action.disabled=false;
 if(won){action.textContent='ببینم چه می‌شود';action.onclick=startDemo}
 else{
  $('quizQuestion').textContent=level.question;$('quizFeedback').textContent='';$('quizOptions').replaceChildren();action.textContent=sim.level<2?'مرحلهٔ بعد':'پایان سه مرحله';action.disabled=true;
  level.options.forEach((text,i)=>{const b=document.createElement('button');b.textContent=text;b.onclick=()=>{if(i===level.answer){b.classList.add('correct');$('quizFeedback').textContent='درست گفتی! آمادهٔ ادامه‌ای.';completed.add(sim.level);remember();updateStageHeader();action.disabled=false}else{b.classList.add('wrong');$('quizFeedback').textContent='اشکالی ندارد؛ یک گزینهٔ دیگر را امتحان کن.'}};$('quizOptions').append(b)});
  action.onclick=()=>{if(action.disabled)return;if(sim.level<2)prepareLevel(sim.level+1);else{hideOverlays();showLesson('سه تجربه را شناختی','آفرین، کاوشگر زمین!','نزدیک‌شدن، دورشدن و لغزش کنار هم را دیدی. در هر سه، لغزش ناگهانی گسل می‌تواند انرژی آزاد کند.','انتخاب مرحله',stageMenu)}};
 }
 $('resultOverlay').classList.remove('hidden');
}
function syncHUD(){
 const progress=sim.demo||['quake','review'].includes(sim.phase)?Math.round(sim.stress*100):Math.round(Math.max(0,Math.min(1,(sim.pLeft+sim.pRight)/2))*100);
 $('meterLabel').textContent=sim.demo||sim.phase==='quake'||sim.phase==='review'?'تنش در مدل':'رسیدن به مقصد';$('meterValue').textContent=fa(progress)+'٪';$('progressFill').style.width=progress+'%';$('progressFill').style.background=sim.stress>.65?'#ecc08b':'#9ce7cb';$('progressBar').setAttribute('aria-valuenow',progress);
 $('trainingBadge').classList.toggle('hidden',!training);const b=$('moveBtn');b.classList.toggle('running',sim.running);b.disabled=paused||sim.demo||sim.phase!=='playing';b.textContent=sim.demo||sim.phase==='quake'||sim.phase==='review'?'تماشا می‌کنیم…':sim.running?'ایستادن':'حرکت آرام';
 let hint=LEVELS[sim.level].hint;
 if(training)hint=sim.running?'حالا دوباره بزن تا بایستند.':'«حرکت آرام» را یک بار بزن.';
 else if(sim.running)hint='خوب پیش می‌روی؛ ورقه‌ها در مقصد می‌ایستند.';
 else if(sim.demo&&sim.phase==='playing')hint=sim.elapsed<2?LEVELS[sim.level].name+' ورقه‌ها را ببین.':'گسل گیر کرده؛ تنش بیشتر می‌شود.';
 if(sim.phase==='quake')hint='گسل ناگهان لغزید؛ موج‌ها پخش شدند.';
 if(sim.phase==='review')hint='با لغزش، بخشی از تنش آزاد شد.';
 if(sim.phase==='won')hint='هر دو ورقه رسیدند!';
 $('hint').textContent=hint;
}
function positionLabel(id,root){const point=new THREE.Vector3(0,2.4,0).applyMatrix4(root.matrixWorld).project(camera);const el=$(id);el.style.left=(point.x*.5+.5)*innerWidth+'px';el.style.top=(-point.y*.5+.5)*innerHeight+'px';el.style.display=point.z>1||['quake','review'].includes(sim.phase)?'none':''}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);targetRadius=Math.max(22,22/camera.aspect)*zoom}
addEventListener('resize',resize);resize();updateStageHeader();syncHUD();let previous=performance.now(),sceneTime=0,hudClock=0;
function tick(now){const dt=Math.min(.3,(now-previous)/1000);previous=now;sceneTime+=dt;
 if(!paused){let remaining=dt;while(remaining>0){const sub=Math.min(.025,remaining);stepSim(sim,sub,sim.running);remaining-=sub}}
 const pose=poses(sim);land.position.set(pose.left.x,pose.left.y,pose.left.z);land.rotation.z=pose.left.tilt;ocean.position.set(pose.right.x,pose.right.y,pose.right.z);ocean.rotation.z=pose.right.tilt;
 const shake=sim.phase==='quake'?Math.exp(-sim.quakeTime*.6)*(reduced?.006:.045):0;stage.position.y=shake*Math.sin(sceneTime*39);stage.position.x=shake*Math.sin(sceneTime*31);stage.rotation.z=shake*.06*Math.sin(sceneTime*45);
 if(sim.phase==='quake'){focusGroup.visible=true;for(let i=0;i<waves.length;i++){const age=sim.quakeTime-i*.4;const w=waves[i];w.visible=age>0&&age<3.6;if(w.visible){w.scale.setScalar(.3+age*1.7);w.material.opacity=Math.max(0,.1*(1-age/3.6))}}dust.material.opacity=Math.max(0,.3-sim.quakeTime*.1);dust.position.y=sim.quakeTime*.15}else{focusGroup.visible=false;waves.forEach(w=>w.visible=false);dust.material.opacity=0}
 const goal=poses({...sim,phase:'playing',demo:false,pLeft:1,pRight:1});goalGroups[0].position.set(goal.left.x,-.97,goal.left.z);goalGroups[1].position.set(goal.right.x,-.97,goal.right.z);goalGroups.forEach(g=>g.visible=!sim.demo&&!['quake','review'].includes(sim.phase));
 if(sim.phase==='won')showResult(true);if(sim.phase==='review')showResult(false);
 const easing=1-Math.exp(-dt*4);azimuth+=(targetAz-azimuth)*easing;phi+=(targetPhi-phi)*easing;targetRadius=Math.max(22,22/camera.aspect)*zoom;radius+=(targetRadius-radius)*easing;camera.position.set(Math.sin(azimuth)*Math.cos(phi)*radius,Math.sin(phi)*radius,Math.cos(azimuth)*Math.cos(phi)*radius);camera.lookAt(0,.25,0);
 renderer.render(scene,camera);positionLabel('labelLeft',land);positionLabel('labelRight',ocean);hudClock+=dt;if(hudClock>.1){syncHUD();hudClock=0}requestAnimationFrame(tick)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;$('errorPanel').classList.remove('hidden')});canvas.addEventListener('webglcontextrestored',()=>location.reload());requestAnimationFrame(tick);
