import {availability} from './schedule.js';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
async function handleAPI(request,env){
 const url=new URL(request.url);
 const window=availability();
 if(url.pathname==='/api/availability'&&request.method==='GET')return json(window);
 if(window.status!=='open')return json({error:'game_locked',...window},403);
 if(url.pathname!=='/api/records')return json({error:'not_found'},404);
 if(!env.DB)return json({error:'database_unavailable'},503);
 if(request.method==='GET'){
  const {results}=await env.DB.prepare('SELECT name, MAX(score) AS score, MIN(created_at) AS created_at FROM records GROUP BY name ORDER BY score DESC, created_at ASC LIMIT 20').all();
  return json({records:results});
 }
 if(request.method!=='POST')return json({error:'method_not_allowed'},405);
 if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json({error:'json_required'},415);
 const origin=request.headers.get('Origin');if(origin&&origin!==url.origin&&origin!==PAGES_ORIGIN)return json({error:'origin_mismatch'},403);
 const text=await request.text();if(text.length>1000)return json({error:'body_too_large'},413);
 let data;try{data=JSON.parse(text)}catch{return json({error:'invalid_json'},400)}
 if(!data||typeof data!=='object')return json({error:'invalid_record'},400);
 const {id,name,score}=data;
 if(typeof id!=='string'||!/^[a-zA-Z0-9.\-]{8,80}$/.test(id)||typeof name!=='string'||!name.trim()||name.trim().length>20||/[\u0000-\u001f\u007f<>]/.test(name)||!Number.isInteger(score)||score<0||score>100000)return json({error:'invalid_record'},400);
 if(availability().status!=='open')return json({error:'game_locked'},403);
 await env.DB.prepare('INSERT INTO records (id, name, score, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET score = MAX(records.score, excluded.score)').bind(id,name.trim(),score,Date.now()).run();
 return json({saved:true},201);
}

const PAGES_ORIGIN='https://behjat-vr.github.io';
export async function api(request,env){
 const origin=request.headers.get('Origin');
 const isPages=origin===PAGES_ORIGIN;
 if(request.method==='OPTIONS'){
  if(!isPages)return json({error:'origin_mismatch'},403);
  return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':PAGES_ORIGIN,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600','Vary':'Origin'}});
 }
 const response=await handleAPI(request,env);
 if(!isPages)return response;
 const headers=new Headers(response.headers);headers.set('Access-Control-Allow-Origin',PAGES_ORIGIN);headers.set('Vary','Origin');
 return new Response(response.body,{status:response.status,headers});
}
