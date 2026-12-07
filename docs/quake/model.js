export const LEVELS=[
 {name:'نزدیک‌شدن',type:'مرز همگرا',fault:'گسل معکوس',hint:'ورقه‌ها را آرام از هم دور کن.',caption:'دو ورقه به هم نزدیک شدند؛ لبه‌ها گیر کردند و سپس لغزیدند.',fact:'در این مدل، ورقهٔ اقیانوسی زیر ورقهٔ دیگر می‌رود. این حرکت را فرورانش می‌نامیم.',question:'در این مرز، حرکت کلی ورقه‌ها چگونه بود؟',options:['نزدیک‌شدن به هم','دورشدن از هم','لغزش کنار هم'],answer:0},
 {name:'دورشدن',type:'مرز واگرا',fault:'گسل عادی',hint:'این بار آرام به سمت هم هدایتشان کن.',caption:'کشش، دو طرف را از هم دور کرد؛ یکی از بلوک‌ها روی گسل پایین رفت.',fact:'در گسل عادی، بلوک بالای سطح گسل نسبت به بلوک دیگر پایین می‌رود. این گسل با کشش ارتباط دارد.',question:'در گسل عادی این مدل، چه تغییری دیدی؟',options:['هیچ لغزشی رخ نداد','یک بلوک پایین رفت','هر دو ناپدید شدند'],answer:1},
 {name:'لغزش کنار هم',type:'مرز امتدادلغز',fault:'گسل امتدادلغز',hint:'ورقه‌ها را آرام در امتداد نشان‌ها هدایت کن.',caption:'دو طرف در امتداد مرز کنار هم حرکت کردند؛ گیرکردن و رهاشدن، لرزش ساخت.',fact:'در گسل امتدادلغز، جابه‌جایی اصلی افقی و در امتداد گسل است.',question:'در گسل امتدادلغز، حرکت اصلی چگونه است؟',options:['فقط بالا و پایین','فقط چرخیدن','افقی و کنار هم'],answer:2}
];
export function createSim(level=0){return {level:Math.max(0,Math.min(2,level)),phase:'ready',pLeft:0,pRight:0,vLeft:0,vRight:0,stress:0,elapsed:0,quakeTime:0,slip:0,leftParked:false,rightParked:false,settled:0,demo:false,training:false,running:false}}
export function resetSim(sim,demo=false,level=sim.level??0,training=false){Object.assign(sim,createSim(level),{phase:'playing',demo,training});return sim}
export function stepSim(s,dt,running=s.running){
 dt=Math.min(.05,Math.max(0,dt));
 if(s.phase==='quake'){s.quakeTime+=dt;s.stress=Math.max(0,1-s.quakeTime/1.5);s.slip=Math.min(1,s.quakeTime/1.5);if(s.quakeTime>=4)s.phase='review';return}
 if(s.phase!=='playing')return;s.elapsed+=dt;
 if(s.demo){s.stress=Math.max(0,Math.min(1,(s.elapsed-2)/4));if(s.elapsed>=6){s.phase='quake';s.quakeTime=0}return}
 // Forgiving, one-button control: each plate stops at its target automatically.
 // Training has no opposing drift or accumulating stress.
 const desired=running?.32:(s.training?0:-.012),ease=1-Math.exp(-dt*3);
 s.vLeft+=(desired-s.vLeft)*ease;s.vRight+=(desired-s.vRight)*ease;
 if(!s.leftParked)s.pLeft=Math.max(-.55,s.pLeft+s.vLeft*dt);
 if(!s.rightParked)s.pRight=Math.max(-.55,s.pRight+s.vRight*dt);
 if(s.pLeft>=1){s.pLeft=1;s.leftParked=true;s.vLeft=0}
 if(s.pRight>=1){s.pRight=1;s.rightParked=true;s.vRight=0}
 if(!s.training){s.stress=Math.min(1,Math.max(0,s.stress+((s.pLeft+s.pRight)/2<-.45?.04:-.1)*dt));if(s.stress>=1){s.phase='quake';s.quakeTime=0;return}}
 if(s.leftParked&&s.rightParked){s.settled+=dt;if(s.settled>.35)s.phase='won'}
}
export function poses(s){
 const l={x:-3.35,y:0,z:0,tilt:0},r={x:3.35,y:0,z:0,tilt:0};
 const natural=s.demo||['quake','review'].includes(s.phase);
 if(natural){const a=Math.min(1,s.elapsed/2),e=s.slip,slip=1-Math.pow(1-e,3);
  if(s.level===0){l.x=-3.35+a*.91;l.y=slip*.1;r.x=3.35-a*.91-slip*.7;r.y=-slip*.8;r.tilt=slip*.16}
  if(s.level===1){l.x=-2.44-a*.18-slip*.22;r.x=2.44+a*.18+slip*.22;r.y=-slip*.7}
  if(s.level===2){l.x=-2.44;r.x=2.44;l.z=-a*.1-slip*1.1;r.z=a*.1+slip*1.1}
 }else{
  if(s.level===0){l.x=-3.35-s.pLeft*1.3;r.x=3.35+s.pRight*1.3}
  if(s.level===1){l.x=-3.35+s.pLeft*.85;r.x=3.35-s.pRight*.85}
  if(s.level===2){l.x=-2.5;r.x=2.5;l.z=s.pLeft*1.5;r.z=-s.pRight*1.5}
 }
 return {left:l,right:r}
}
