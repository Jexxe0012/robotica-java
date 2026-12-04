import {progressAPI,projectsAPI} from './api.js';
import {clerkConfig,clerkIdentity} from './clerk.js';
import {healthAPI} from './health.js';

const IDS=new Set(Array.from({length:90},(_,i)=>'m'+String(i+1).padStart(2,'0')));

export function cloudflareWorker({identity=clerkIdentity}={}) {
  return {async fetch(request,env) {
    const url=new URL(request.url);
    if(['/cuenta','/cuenta.html'].includes(url.pathname))return new Response(null,{status:302,headers:{location:'/'+url.search,'cache-control':'no-store'}});
    if(url.pathname==='/api/health')return healthAPI(request,env);
    if(url.pathname==='/api/auth/config')return clerkConfig(request,env);
    if(url.pathname==='/api/progress'||url.pathname==='/api/projects') {
      const auth=await identity(request,env);
      if(auth.error)return auth.error;
      if(url.pathname==='/api/projects')return projectsAPI(request,env,auth.user);
      return progressAPI(request,env,IDS,auth.user);
    }
    if(url.pathname.startsWith('/api/'))return new Response('Not found',{status:404});
    return env.ASSETS.fetch(request);
  }};
}

export default cloudflareWorker();
