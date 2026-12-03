import {readFile,writeFile,mkdir,rm,copyFile} from 'node:fs/promises';
import path from 'node:path';
import {loadStaticAssets} from './static-assets.mjs';
const root=path.resolve('.'), output=path.resolve(root,'dist');
if(path.relative(root,output)!=='dist')throw new Error('Unexpected build directory');
await rm(output,{recursive:true,force:true});await mkdir(path.join(output,'server'),{recursive:true});await mkdir(path.join(output,'.openai'),{recursive:true});
const {assets,version}=await loadStaticAssets();
if(process.argv.includes('--cloudflare')){
 await mkdir(path.join(output,'public'),{recursive:true});
 for(const [key,asset]of Object.entries(assets)){
  const target=path.join(output,'public',key.slice(1));await mkdir(path.dirname(target),{recursive:true});
  await writeFile(target,asset.binary?Buffer.from(asset.body,'base64'):asset.body);
 }
 console.log('Built Miaubit: Cloudflare static assets. API entry point: server/cloudflare.js.');
 process.exit(0);
}
const api=await readFile('server/api.js','utf8');
const serving=await readFile('server/static.js','utf8');
const worker=`${api}\n${serving}\nconst ASSETS=${JSON.stringify(assets)};\nexport const ASSET_VERSION=${JSON.stringify(version)};\nconst IDS=new Set(Array.from({length:90},(_,i)=>'m'+String(i+1).padStart(2,'0')));\nexport default {async fetch(request,env){const url=new URL(request.url);const user=request.headers.get('oai-authenticated-user-id');if(url.pathname==='/api/auth/config')return new Response(JSON.stringify({provider:'sites',configured:true,user:user?{id:user,name:request.headers.get('oai-authenticated-user-email')??'Tu cuenta'}:null}),{headers:{'content-type':'application/json','cache-control':'no-store'}});if(url.pathname==='/api/projects')return projectsAPI(request,env,user);if(url.pathname==='/api/progress')return progressAPI(request,env,IDS,user);return staticAsset(request,url,ASSETS,ASSET_VERSION);}};\n`;
await writeFile(path.join(output,'server/index.js'),worker);await copyFile('.openai/hosting.json',path.join(output,'.openai/hosting.json'));
console.log('Built Robótica Java: Worker, assets and progress API.');
