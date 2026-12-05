import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {generateKeyPairSync,sign} from 'node:crypto';
import {cloudflareWorker} from '../server/cloudflare.js';
import {testGuestSessions} from './account-guest-session.mjs';

// Exercise real Clerk signature verification, not an authentication mock.
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const origin='https://miaubit.example',now=Math.floor(Date.now()/1000);
const env={APP_ORIGIN:origin,CLERK_PUBLISHABLE_KEY:'pk_test_'+Buffer.from('unit-test.clerk.accounts.dev$').toString('base64'),CLERK_SECRET_KEY:'sk_test_unit_tests_only',CLERK_JWT_KEY:publicKey.export({type:'spki',format:'pem'}),ASSETS:{fetch:()=>new Response('Game assets')}};
function token(user='user_a',changes={}){
 const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
 const body=encode({alg:'RS256',typ:'JWT',cat:'cl_B7d4PD111AAA',kid:'test-key'})+'.'+encode({sub:user,sid:'sess_'+user,iss:'https://unit-test.clerk.accounts.dev',azp:origin,iat:now-1,nbf:now-1,exp:now+60,...changes});
 return body+'.'+sign('RSA-SHA256',Buffer.from(body),privateKey).toString('base64url');
}
const db=new DatabaseSync(':memory:');
for(const file of (await readdir('drizzle')).filter(name=>name.endsWith('.sql')).sort())db.exec(await readFile('drizzle/'+file,'utf8'));
env.DB={prepare(sql){let values=[];return{bind(...args){values=args;return this;},async all(){return{results:db.prepare(sql).all(...values)};},async first(){return db.prepare(sql).get(...values)??null;},run(){return db.prepare(sql).run(...values);}};},async batch(queries){db.exec('BEGIN');try{const rows=queries.map(q=>q.run());db.exec('COMMIT');return rows;}catch(error){db.exec('ROLLBACK');throw error;}}};
const worker=cloudflareWorker();
function request(path,auth,data,extra={}){return new Request(origin+path,{method:data?'POST':'GET',headers:{...(auth?{authorization:'Bearer '+auth}:{}),...(data?{'content-type':'application/json'}:{}),...extra},...(data?{body:JSON.stringify(data)}:{})});}
const fetch=req=>worker.fetch(req,env);
const health=await fetch(request('/api/health'));
assert.equal(health.status,200);assert.deepEqual(await health.json(),{status:'ok'});
assert.equal(health.headers.get('cache-control'),'no-store');
assert.equal((await fetch(new Request(origin+'/api/health',{method:'HEAD'}))).status,200);
assert.equal(await (await fetch(new Request(origin+'/api/health',{method:'HEAD'}))).text(),'');
const healthPost=await fetch(request('/api/health',null,{anything:true}));
assert.equal(healthPost.status,405);assert.equal(healthPost.headers.get('allow'),'GET, HEAD');
for(const unavailable of [{...env,DB:undefined},{...env,CLERK_SECRET_KEY:undefined},{...env,DB:{prepare(){throw new Error('Private database detail');}}}]){
  const response=await worker.fetch(request('/api/health'),unavailable);
  assert.equal(response.status,503);assert.deepEqual(await response.json(),{status:'unavailable'});
}
db.exec('ALTER TABLE project_progress RENAME COLUMN version TO old_version');
assert.equal((await fetch(request('/api/health'))).status,503,'A schema missing a required column is not ready');
db.exec('ALTER TABLE project_progress RENAME COLUMN old_version TO version');
const configuration=await (await fetch(request('/api/auth/config'))).json();
assert.equal(configuration.configured,true);assert.deepEqual(Object.keys(configuration).sort(),['configured','provider','publishableKey']);
assert.equal((await worker.fetch(request('/api/progress'),{})).status,503);
assert.equal((await fetch(request('/api/progress',null,null,{'oai-authenticated-user-id':'user_a'}))).status,401,'Public headers cannot impersonate a player');
assert.equal((await fetch(request('/api/progress','forged'))).status,401);
assert.equal((await fetch(request('/api/progress',token('user_a',{exp:now-600})))).status,401);
assert.equal((await fetch(request('/api/progress',token('user_a',{azp:'https://other.example'})))).status,401);
const a=token(),b=token('user_b');
assert.equal((await fetch(request('/api/progress',a,{mission:'m02',completed:['m01']}))).status,200,'A real signed Clerk token saves progress');
assert.equal((await fetch(request('/api/progress',a,{mission:'m03',completed:['m02']}))).status,200);
assert.deepEqual((await (await fetch(request('/api/progress',a))).json()).completed.sort(),['m01','m02'],'Completions accumulate');
assert.deepEqual((await (await fetch(request('/api/progress',b))).json()).completed,[],'Players are isolated');
assert.equal((await fetch(request('/api/progress',a,{mission:'m04',completed:[]},{origin:'https://other.example'}))).status,403);
const state={version:1,projects:{control:{level:0,done:[],workspace:{name:'Mi control',folders:['src'],files:{'src/Boton.java':'class Boton {}'}}}}};
assert.equal((await fetch(request('/api/projects',a,{state,version:0}))).status,200);
assert.equal((await fetch(request('/api/projects',a,{state,version:0}))).status,409,'Stale devices cannot overwrite code');
assert.deepEqual((await (await fetch(request('/api/projects',b))).json()),{state:{version:1,projects:{}},version:0});
assert.equal((await fetch(request('/api/projects',a,{state,version:1}))).status,200);
assert.equal((await (await fetch(request('/api/projects',a))).json()).version,2);
assert.equal((await fetch(request('/api/projects',a,{state:{version:1,projects:{unknown:{}}},version:2}))).status,400);
assert.equal((await fetch(request('/api/projects',a,{state,version:2},{'sec-fetch-site':'cross-site'}))).status,403);
assert.equal((await fetch(request('/api/progress',null))).headers.get('cache-control'),'no-store');
assert.equal((await fetch(request('/'))).status,200,'Guest visitors can open the game');

const context=vm.createContext({});vm.runInContext(await readFile('web/player-progress.js','utf8'),context);
const cache=context.MiaubitProgressCache,store=new Map(),storage={getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)};
cache.write(storage,'user_a',{completed:['m01','m01','bogus'],lastMission:'m02',pending:true});
assert.equal(cache.read(storage,'user_a').completed.length,1);assert.equal(cache.read(storage,'user_b').completed.length,0);
const merged=cache.merge({completed:['m03'],lastMission:'m04'},cache.read(storage,'user_a'));
assert.equal(merged.completed.length,2);assert.equal(merged.lastMission,'m02');assert.equal(merged.pending,true);
assert.equal(cache.write(null,'guest',merged),false,'Unavailable browser storage is handled');
await testGuestSessions({origin,fetchWorker:fetch,auth:a,cache});
db.close();
console.log('PASS: deployment readiness, real Clerk JWT verification, expiration/origin/impersonation rejection, isolated cloud progress, project conflict protection and per-account offline backups.');
