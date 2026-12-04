// Readiness for the Cloudflare deployment. These queries validate the required
// columns without reading a player's rows or contacting Clerk's external API.
const schemaQueries=[
  'SELECT user_id, last_mission, updated_at FROM learning_progress LIMIT 0',
  'SELECT user_id, mission_id, completed_at FROM completed_missions LIMIT 0',
  'SELECT user_id, state, version, updated_at FROM project_progress LIMIT 0',
];

export async function healthAPI(request,env) {
  const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};
  if(!['GET','HEAD'].includes(request.method))return Response.json({error:'Método no permitido.'},{status:405,headers:{...headers,allow:'GET, HEAD'}});
  let ready=false;
  if(env.DB&&env.CLERK_PUBLISHABLE_KEY&&env.CLERK_SECRET_KEY&&env.APP_ORIGIN){
    try{
      await Promise.all(schemaQueries.map(sql=>env.DB.prepare(sql).all()));
      ready=true;
    }catch{/* Never disclose database errors or configuration to public clients. */}
  }
  return new Response(request.method==='HEAD'?null:JSON.stringify({status:ready?'ok':'unavailable'}),{status:ready?200:503,headers});
}
