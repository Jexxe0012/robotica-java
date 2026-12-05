import http from 'node:http';
import {readFile,mkdir,readdir} from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {progressAPI,projectsAPI} from '../server/api.js';
import {clerkConfig,clerkIdentity} from '../server/clerk.js';
import {types,accountBrowser} from './static-assets.mjs';
try{process.loadEnvFile('.env');}catch(error){if(error.code!=='ENOENT')throw error;}
await mkdir('.sites-runtime',{recursive:true});
const database=new DatabaseSync('.sites-runtime/progress.sqlite');
for(const name of (await readdir('drizzle')).filter(n=>n.endsWith('.sql')).sort()){
 try{database.exec(await readFile(path.join('drizzle',name),'utf8'));}catch(error){if(!error.message.includes('already exists'))throw error;}
}
const binding={prepare(sql){let values=[];return{bind(...args){values=args;return this;},async all(){return{results:database.prepare(sql).all(...values)};},async first(){return database.prepare(sql).get(...values)??null;},run(){return database.prepare(sql).run(...values);}};},async batch(items){database.exec('BEGIN');try{const results=items.map(item=>item.run());database.exec('COMMIT');return results;}catch(error){database.exec('ROLLBACK');throw error;}}};
const env={...process.env,DB:binding};
const ids=new Set(Array.from({length:90},(_,i)=>'m'+String(i+1).padStart(2,'0')));
const files=new Set(['phaser.js']);
async function discover(directory,prefix=''){
  for(const entry of await readdir(directory,{withFileTypes:true})){const name=prefix+entry.name;if(entry.isDirectory())await discover(path.join(directory,entry.name),name+'/');else if(entry.isFile()&&/\.(html|css|js|json|svg|png|webp|ttf|woff2|txt)$/.test(name))files.add(name);}
}
await discover('web');
const account=await accountBrowser();
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1:4173');
  if(['/cuenta','/cuenta.html'].includes(url.pathname)){res.writeHead(302,{location:'/'+url.search,'cache-control':'no-store'});res.end();return;}
  if(url.pathname.startsWith('/api/')){
   const chunks=[];for await(const chunk of req)chunks.push(chunk);
   const request=new Request(url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})});
   let result;
   if(url.pathname==='/api/auth/config')result=clerkConfig(request,env);
   else if(['/api/progress','/api/projects'].includes(url.pathname)){
    const auth=await clerkIdentity(request,env);result=auth.error??await (url.pathname==='/api/projects'?projectsAPI(request,env,auth.user):progressAPI(request,env,ids,auth.user));
   }else result=new Response('Not found',{status:404});
   res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());return;
  }
  const name=url.pathname==='/'?'index.html':['/aventura','/proyectos'].includes(url.pathname)?url.pathname.slice(1)+'.html':url.pathname.slice(1);
  if(!files.has(name)){res.writeHead(404);res.end();return;}
  const data=name==='account.js'?account:name==='phaser.js'?await readFile('node_modules/phaser/dist/phaser.min.js'):await readFile(path.join('web',name));
  res.writeHead(200,{'content-type':types[path.extname(name)]??'application/octet-stream','cache-control':'no-store'});res.end(data);
 }catch(error){console.error(error);res.writeHead(500);res.end('Local preview error');}
});
server.listen(4173,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4173'));
process.on('SIGINT',()=>server.close(()=>{database.close();process.exit(0);}));
