import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import '../web/worlds.js';
import '../web/campaign.js';
import worker,{ASSET_VERSION} from '../dist/server/index.js';
import {loadStaticAssets} from '../scripts/static-assets.mjs';
const {assets:expectedAssets,version:expectedVersion}=await loadStaticAssets();
assert.equal(ASSET_VERSION,expectedVersion,'Build matches the current source');

const regions=globalThis.AtlasWorlds;
const campaign=globalThis.ExpeditionCampaign.regions;
assert.equal(regions.length,9,'Nine chapter regions');
assert.equal(campaign.length,regions.length,'Each chapter has an adventure map');
assert.equal(new Set(regions.map(r=>JSON.stringify(r.points))).size,9,'Each chapter has its own route');
const hashes=new Set();
for(const [i,region] of regions.entries()){
 const adventure=campaign[i];
 assert.equal(adventure.id,region.id,'Adventure and atlas use the same chapter order');
 assert.equal(region.points.length,10,region.id+' has ten mission nodes');
 assert.equal(new Set(region.points.map(p=>p.join(','))).size,10,region.id+' nodes are distinct');
 for(const [x,y] of region.points)assert(x>=10&&x<=90&&y>=28&&y<=86,region.id+' route fits the map');
 for(const image of [region.image,adventure.terrain]){
  const bytes=await readFile('web/'+image);
  assert.equal(bytes.toString('ascii',0,4),'RIFF',image+' WebP container');
  assert.equal(bytes.toString('ascii',8,12),'WEBP',image+' WebP format');
  const hash=createHash('sha256').update(bytes).digest('hex');
  assert(!hashes.has(hash),image+' is distinct artwork');
  hashes.add(hash);
 }
}
// Test the packaged Worker, including binary bytes and HTTP semantics.
for(const [url,file,type] of [
 ['/', 'web/index.html', 'text/html'],
 ['/assets.js','web/assets.js','text/javascript'],
 ['/landscapes.js','web/landscapes.js','text/javascript'],
 ['/journey.js', 'web/journey.js', 'text/javascript'],
 ['/worlds.js', 'web/worlds.js', 'text/javascript'],
 ['/worlds.css', 'web/worlds.css', 'text/css'],
 ['/retro.css', 'web/retro.css', 'text/css'],
 ['/typography.css', 'web/typography.css', 'text/css'],
 ['/adventure-scene.js', 'web/adventure-scene.js', 'text/javascript'],
 ['/campaign.js', 'web/campaign.js', 'text/javascript'],
 ['/achievements.js','web/achievements.js','text/javascript'],
 ['/game-hub.js','web/game-hub.js','text/javascript'],
 ['/game-hub.css','web/game-hub.css','text/css'],
 ['/adventure-ui.js', 'web/adventure-ui.js', 'text/javascript'],
 ['/adventure-audio.js', 'web/adventure-audio.js', 'text/javascript'],
 ['/adventure.css', 'web/adventure.css', 'text/css'],
 ...campaign.flatMap(r=>[
  ['/'+r.map,'web/'+r.map,'application/json'],
  ['/'+r.tiles,'web/'+r.tiles,'image/svg+xml'],
  ['/'+r.terrain,'web/'+r.terrain,'image/webp']
 ]),
 ['/assets/fonts/pixelify-sans.ttf', 'web/assets/fonts/pixelify-sans.ttf', 'font/ttf'],
 ['/assets/fonts/miaubit-pixel-digits.woff2', 'web/assets/fonts/miaubit-pixel-digits.woff2', 'font/woff2'],
 ['/assets/fonts/OFL.txt', 'web/assets/fonts/OFL.txt', 'text/plain'],
 ['/assets/atlas-crt.png', 'web/assets/atlas-crt.png', 'image/png'],
 ['/assets/atlas-directions.png', 'web/assets/atlas-directions.png', 'image/png'],
 ['/assets/miaubit-social-v1.png', 'web/assets/miaubit-social-v1.png', 'image/png'],
 ...regions.map(r=>['/'+r.image,'web/'+r.image,'image/webp'])
]){
 const response=await worker.fetch(new Request('https://example.test'+url),{});
 assert.equal(response.status,200,url);
 assert(response.headers.get('content-type').startsWith(type),url+' MIME');
 const source=expectedAssets[url==='/'?'/index.html':url];
 const expected=source.binary?await readFile(file):Buffer.from(source.body);
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),expected,url+' bytes');
 const head=await worker.fetch(new Request('https://example.test'+url,{method:'HEAD'}),{});
 assert.equal(head.status,200);assert.equal((await head.arrayBuffer()).byteLength,0);
 assert.equal(head.headers.get('content-type'),response.headers.get('content-type'));
}
for(const path of ['/missing.png','/assets/../../package.json','/constructor','/__proto__']){
 assert.equal((await worker.fetch(new Request('https://example.test'+path),{})).status,404,path);
}
assert.equal((await worker.fetch(new Request('https://example.test/assets/atlas-crt.png',{method:'POST'}),{})).status,405);
assert.equal((await worker.fetch(new Request('https://example.test/api/progress'),{})).status,401);

const imagePath='/'+regions[1].image,versioned='https://example.test'+imagePath+'?v='+ASSET_VERSION;
const cached=await worker.fetch(new Request(versioned),{}),etag=cached.headers.get('etag');
assert.equal(cached.headers.get('cache-control'),'private, max-age=31536000, immutable');assert(etag);
assert.deepEqual(Buffer.from(await cached.arrayBuffer()),await readFile('web'+imagePath));
const repeated=await worker.fetch(new Request(versioned),{});assert.deepEqual(Buffer.from(await repeated.arrayBuffer()),await readFile('web'+imagePath),'Repeated binary response stays intact');
for(const method of ['GET','HEAD']){
 const unchanged=await worker.fetch(new Request(versioned,{method,headers:{'if-none-match':'"another", W/'+etag}}),{});
 assert.equal(unchanged.status,304);assert.equal((await unchanged.arrayBuffer()).byteLength,0);
}
assert.equal((await worker.fetch(new Request('https://example.test'+imagePath+'?v=older'),{})).headers.get('cache-control'),'no-cache','Old URLs cannot cache a new deployment forever');
assert.equal((await worker.fetch(new Request('https://example.test/?v='+ASSET_VERSION),{})).headers.get('cache-control'),'no-cache','HTML always revalidates');
assert.equal((await worker.fetch(new Request('https://example.test/api/progress'),{})).headers.get('cache-control'),'no-store','Progress is never cached');
const builtHTML=await (await worker.fetch(new Request('https://example.test/'),{})).text();
// Sharing crawlers read the original HTML and image without a player session.
const shareOrigin='https://miaubit.aventuras-miaubit.workers.dev';
const shareImage=new URL('/assets/miaubit-social-v1.png',shareOrigin);
const preview=await worker.fetch(new Request(shareImage,{headers:{'user-agent':'WhatsApp/2.22.20.72 A'}}),{});
assert.equal(preview.status,200,'The sharing image is public');
const previewBytes=Buffer.from(await preview.arrayBuffer());
assert(previewBytes.length<600000,'Sharing image meets the WhatsApp size limit');
assert.equal(previewBytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a','Preview is an actual PNG');
assert.equal(previewBytes.readUInt32BE(16),960);
assert.equal(previewBytes.readUInt32BE(20),540);
for(const route of ['/', '/aventura.html', '/proyectos.html']){
 const response=await worker.fetch(new Request(shareOrigin+route+'?guest=1',{headers:{'user-agent':'WhatsApp/2.22.20.72 A'}}),{});
 assert.equal(response.status,200,route+' does not require signing in to read the preview');
 const head=(await response.text()).split('</head>')[0];
 assert(Buffer.byteLength(head)<300000,'Preview metadata is in the first 300 KB of HTML');
 const meta=key=>{
  const match=[...head.matchAll(/<meta\s+([^>]+)>/g)].find(([,attrs])=>attrs.includes('property="'+key+'"')||attrs.includes('name="'+key+'"'));
  return match?.[1].match(/content="([^"]*)"/)?.[1];
 };
 assert.equal(meta('og:url'),shareOrigin+route,'Share URLs omit session and campaign parameters');
 assert.equal(meta('og:image'),shareImage.href);
 assert.equal(meta('og:image:secure_url'),shareImage.href);
 assert.equal(meta('og:image:type'),'image/png');
 assert.equal(meta('og:image:width'),'960');
 assert.equal(meta('og:image:height'),'540');
 assert(meta('og:title')?.includes('Miaubit'));
 assert(meta('og:description')?.includes('Java'));
 assert(meta('og:image:alt')?.includes('Miaubit'));
 assert.equal(meta('twitter:card'),'summary_large_image');
 assert.equal(meta('twitter:image'),shareImage.href);
 assert(head.includes('<link rel="canonical" href="'+shareOrigin+route+'">'));
}
assert(builtHTML.includes(`data-asset-version="${ASSET_VERSION}"`));
for(const match of builtHTML.matchAll(/(?:src|href)="([^"#]+)"/g))if(/\.(?:js|css|png|webp|ttf|svg)(?:\?|$)/.test(match[1])&&!match[1].startsWith('data:'))assert.equal(new URL(match[1],'https://example.test/').searchParams.get('v'),ASSET_VERSION,match[1]+' versioned in HTML');

// Runtime files must have an actual entry point, not just exist in web/.
const html=(await readFile('web/index.html','utf8'))+(await readFile('web/aventura.html','utf8')),runtime=await readdir('web');
for(const file of runtime.filter(name=>/\.(css|js)$/.test(name)))assert(html.includes(`"${file}"`),file+' is referenced by the page');
for(const removed of ['chapter-one.js','phaser-world.js','robot.css']){
 assert(!runtime.includes(removed),removed+' stays removed');
 assert.equal((await worker.fetch(new Request('https://example.test/'+removed),{})).status,404);
}
const usedAssets=new Set(['assets/PHASER-LICENSE.txt','assets/fonts/OFL.txt',...regions.map(r=>r.image),...campaign.flatMap(r=>[r.map,r.tiles,r.terrain])]);
const texts=[html,...await Promise.all(runtime.filter(name=>/\.(css|js)$/.test(name)).map(name=>readFile('web/'+name,'utf8')))];
for(const text of texts)for(const match of text.matchAll(/assets\/[\w./-]+\.(?:png|webp|ttf|woff2|txt|svg)/g))usedAssets.add(match[0]);
async function inspect(directory,prefix='assets'){
 for(const entry of await readdir(directory,{withFileTypes:true})){const name=prefix+'/'+entry.name;if(entry.isDirectory())await inspect(directory+'/'+entry.name,name);else assert(usedAssets.has(name),name+' is used by the game or required attribution');}
}
await inspect('web/assets');
console.log('PASS: unique landscapes for nine chapters; packaged bytes/MIME/HEAD; cache/ETag; API isolation; public sharing image and static Open Graph/Twitter metadata on all three pages; no orphan runtime files.');
