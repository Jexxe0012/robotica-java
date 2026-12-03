const json = (value, status=200) => new Response(JSON.stringify(value), {status, headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
export async function progressAPI(request, env, allowedIds, user = null) {
  if (!user) return json({error:'Inicia sesión para guardar tu avance.'},401);
  if (!env.DB) return json({error:'El guardado no está disponible. Puedes continuar y reintentar.'},503);
  try {
    if (request.method === 'GET') {
      const [completion, current] = await Promise.all([env.DB.prepare('SELECT mission_id FROM completed_missions WHERE user_id = ?').bind(user).all(),env.DB.prepare('SELECT last_mission FROM learning_progress WHERE user_id = ?').bind(user).first()]);
      return json({completed:completion.results.map(row=>row.mission_id).filter(id=>allowedIds.has(id)),lastMission:allowedIds.has(current?.last_mission)?current.last_mission:null});
    }
    if (request.method !== 'POST') return json({error:'Método no permitido.'},405);
    const origin=request.headers.get('origin');
    if (origin && origin!==new URL(request.url).origin) return json({error:'Origen no permitido.'},403);
    if (request.headers.get('sec-fetch-site')==='cross-site') return json({error:'Origen no permitido.'},403);
    if (!request.headers.get('content-type')?.startsWith('application/json')) return json({error:'Se esperaba JSON.'},415);
    const raw=await request.text();if(raw.length>12000)return json({error:'Solicitud demasiado grande.'},413);
    let data;try{data=JSON.parse(raw);}catch{return json({error:'Solicitud no válida.'},400);}
    if(!data || !allowedIds.has(data.mission) || !Array.isArray(data.completed) || data.completed.length>90 || data.completed.some(id=>!allowedIds.has(id)))return json({error:'Misión o progreso no válido.'},400);
    const now=Date.now();
    const queries=[...new Set(data.completed)].map(id=>env.DB.prepare('INSERT INTO completed_missions (user_id, mission_id, completed_at) VALUES (?, ?, ?) ON CONFLICT (user_id, mission_id) DO NOTHING').bind(user,id,now));
    queries.push(env.DB.prepare('INSERT INTO learning_progress (user_id, last_mission, updated_at) VALUES (?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET last_mission = excluded.last_mission, updated_at = excluded.updated_at').bind(user,data.mission,now));
    await env.DB.batch(queries);return json({saved:true});
  } catch(error) {console.error('Progress storage unavailable:',error.message);return json({error:'No pudimos guardar el avance. Conservamos los cambios en esta sesión para reintentarlo.'},503);}
}

// Project files use optimistic concurrency: an old tab cannot overwrite a newer
// workspace saved from another device. Mission completions remain a set union.
export async function projectsAPI(request,env,user=null){
 if(!user)return json({error:'Inicia sesión para guardar tus proyectos.'},401);
 if(!env.DB)return json({error:'El guardado no está disponible.'},503);
 try{
  if(request.method==='GET'){
   const row=await env.DB.prepare('SELECT state, version FROM project_progress WHERE user_id = ?').bind(user).first();
   return json({state:row?JSON.parse(row.state):{version:1,projects:{}},version:row?.version??0});
  }
  if(request.method!=='POST')return json({error:'Método no permitido.'},405);
  if((request.headers.get('origin')&&request.headers.get('origin')!==new URL(request.url).origin)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Origen no permitido.'},403);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Se esperaba JSON.'},415);
  const raw=await request.text();if(new TextEncoder().encode(raw).length>500000)return json({error:'El proyecto supera el límite de guardado en línea.'},413);
  let data;try{data=JSON.parse(raw);}catch{return json({error:'Solicitud no válida.'},400);}
  if(!validProjects(data?.state)||!Number.isSafeInteger(data.version)||data.version<0)return json({error:'Proyecto no válido.'},400);
  const row=data.version===0
   ?await env.DB.prepare('INSERT INTO project_progress (user_id, state, version, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT (user_id) DO NOTHING RETURNING version').bind(user,JSON.stringify(data.state),Date.now()).first()
   :await env.DB.prepare('UPDATE project_progress SET state = ?, version = version + 1, updated_at = ? WHERE user_id = ? AND version = ? RETURNING version').bind(JSON.stringify(data.state),Date.now(),user,data.version).first();
  return row?json({saved:true,version:row.version}):json({error:'Hay una versión más reciente de tus proyectos. Conservamos tu copia local.'},409);
 }catch(error){console.error('Project storage unavailable:',error.message);return json({error:'No pudimos guardar los proyectos. Vuelve a intentarlo.'},503);}
}
function validProjects(state){
 const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
 if(!object(state)||state.version!==1||!object(state.projects)||Object.keys(state.projects).some(id=>!['control','cosecha','piloto'].includes(id)))return false;
 return Object.values(state.projects).every(entry=>{
  const ws=entry?.workspace;
  return object(entry)&&Number.isInteger(entry.level)&&entry.level>=0&&entry.level<5&&Array.isArray(entry.done)&&entry.done.length<=5&&entry.done.every(n=>Number.isInteger(n)&&n>=0&&n<5)
   &&object(ws)&&typeof ws.name==='string'&&ws.name.length<=30&&Array.isArray(ws.folders)&&ws.folders.length<=40&&ws.folders.every(f=>typeof f==='string'&&f.length<=250)
   &&object(ws.files)&&Object.keys(ws.files).length<=30&&Object.entries(ws.files).every(([path,text])=>/^([a-z][a-z0-9]{0,19}\/)*[A-Z][A-Za-z0-9]{0,29}\.java$/.test(path)&&path.length<=250&&typeof text==='string'&&text.length<=20000)
   &&(!ws.plan||(object(ws.plan)&&Object.keys(ws.plan).length<=16&&Object.values(ws.plan).every(v=>typeof v==='string'&&v.length<=24)));
 });
}
