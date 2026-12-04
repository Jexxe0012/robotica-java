const paths=new Set(['/api/auth/config','/api/progress','/api/projects']);

export function createApiClient({origin,baseURL='',fetchImpl=fetch,getToken=async()=>null}){
 const target=new URL(baseURL||origin,origin);
 const local=['localhost','127.0.0.1','[::1]'].includes(target.hostname);
 if((target.protocol!=='https:'&&!(target.protocol==='http:'&&local))||target.username||target.password||target.pathname!=='/'||target.search||target.hash)throw new Error('La dirección de la API debe ser un origen HTTPS, sin rutas ni credenciales.');
 return {async request(path,init={}, {authenticated=false}={}){
  if(!paths.has(path))throw new Error('Ruta de API no admitida.');
  const headers=new Headers(init.headers);
  if(authenticated){
   const token=await getToken();
   if(!token)throw Object.assign(new Error('Inicia sesión para guardar tu avance.'),{status:401});
   headers.set('authorization','Bearer '+token);
  }
  return fetchImpl(new URL(path,target).href,{...init,headers,credentials:'same-origin',redirect:'error',cache:'no-store'});
 }};
}
