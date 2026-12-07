import {readFileSync,writeFileSync,mkdirSync,cpSync} from 'node:fs';
const html=readFileSync('index.html','utf8');
const schedule=readFileSync('worker/schedule.js','utf8').replaceAll('export ','');
const api=readFileSync('worker/api.js','utf8').replace(/^import .*\n/,'').replace('export async function api','async function api');
mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});
const quakeAssets={ '/quake/software-renderer.js':{type:'text/javascript; charset=utf-8',body:readFileSync('quake/software-renderer.js','utf8')}, '/earthquake':{type:'text/html; charset=utf-8',body:readFileSync('quake/index.html','utf8')}, '/quake/app.js':{type:'text/javascript; charset=utf-8',body:readFileSync('quake/app.js','utf8')}, '/quake/model.js':{type:'text/javascript; charset=utf-8',body:readFileSync('quake/model.js','utf8')}, '/quake/three.js':{type:'text/javascript; charset=utf-8',body:readFileSync('node_modules/three/build/three.module.min.js','utf8')}, '/quake/three-license.txt':{type:'text/plain; charset=utf-8',body:readFileSync('node_modules/three/LICENSE','utf8')}};
const handler=`export default {async fetch(request,env){try{
 const url=new URL(request.url),now=Date.now(),window=availability(now);
 const asset=QUAKE[url.pathname==='/earthquake/'?'/earthquake':url.pathname];
 if(asset){if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});return new Response(request.method==='HEAD'?null:asset.body,{headers:{'Content-Type':asset.type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
 if(url.pathname.startsWith('/api/'))return await api(request,env);
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
 if(url.pathname!=='/'&&url.pathname!=='/index.html')return new Response('Not found',{status:404});
 const page=window.status==='open'?HTML.replace('__SERVER_NOW__',String(now)):lockedPage(now);
 return new Response(request.method==='HEAD'?null:page,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'}});
}catch{return new Response(JSON.stringify({error:'temporary_error'}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})}}};`;
writeFileSync('dist/server/index.js',schedule+'\n'+api+'\nconst HTML='+JSON.stringify(html)+';\nconst QUAKE='+JSON.stringify(quakeAssets)+';\n'+handler);
cpSync('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Built game Worker with Tehran server-time schedule.');
