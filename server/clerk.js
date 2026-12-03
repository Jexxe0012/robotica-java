import {createClerkClient} from '@clerk/backend';

const response = (data, status=200) => Response.json(data, {status, headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});

export function clerkConfig(request, env) {
  if (request.method !== 'GET') return response({error:'Método no permitido.'},405);
  const configured = !!(env.CLERK_PUBLISHABLE_KEY && env.CLERK_SECRET_KEY && env.APP_ORIGIN);
  return response({provider:'clerk',configured,publishableKey:configured?env.CLERK_PUBLISHABLE_KEY:null});
}

// Identity comes exclusively from Clerk's verified session. Public request headers
// such as oai-authenticated-user-id must never identify a Cloudflare player.
export async function clerkIdentity(request, env) {
  if (!env.CLERK_PUBLISHABLE_KEY || !env.CLERK_SECRET_KEY || !env.APP_ORIGIN) {
    return {error:response({error:'Las cuentas todavía no están configuradas.'},503)};
  }
  try {
    const client=createClerkClient({publishableKey:env.CLERK_PUBLISHABLE_KEY,secretKey:env.CLERK_SECRET_KEY,telemetry:{disabled:true}});
    const state=await client.authenticateRequest(request,{
      jwtKey:env.CLERK_JWT_KEY,
      authorizedParties:[new URL(env.APP_ORIGIN).origin],
      acceptsToken:'session_token',
    });
    if(!state.isAuthenticated)return {user:null};
    const auth=state.toAuth();
    return {user:auth?.userId??null};
  } catch {
    return {user:null};
  }
}
