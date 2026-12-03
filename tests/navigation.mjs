import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ADVENTURE,accountReturn,entryDestination,loginURL} from '../shared/entry-routes.js';
import {cloudflareWorker} from '../server/cloudflare.js';

const origin='https://miaubit.example';
assert.equal(accountReturn('','',origin),ADVENTURE);
assert.equal(accountReturn('','#m13',origin),'/aventura.html#m13');
assert.equal(accountReturn('?return='+encodeURIComponent('/proyectos#taller-control'),'#ignored',origin),'/proyectos#taller-control');
assert.equal(accountReturn('?return='+encodeURIComponent('/#map-6'),'',origin),'/aventura.html#map-6');
for(const value of ['https://evil.example/','//evil.example/','javascript:alert(1)','/','/index.html','/cuenta','/cuenta.html','/api/progress'])assert.equal(accountReturn('?return='+encodeURIComponent(value),'',origin),ADVENTURE);
const signed={accountPage:true,signedIn:true,manage:false,returnTo:ADVENTURE};
assert.equal(entryDestination(signed),ADVENTURE,'Active players go straight to chapters');
assert.equal(entryDestination({...signed,manage:true}),null,'Account settings remain accessible');
assert.equal(entryDestination({...signed,signedIn:false}),null,'Signed-out visitors see the login');
const game={accountPage:false,signedIn:false,guestAllowed:false,current:'/aventura#m51'};
assert.equal(entryDestination(game),loginURL('/aventura#m51'),'Direct mission links first ask for sign-in');
assert.equal(entryDestination({...game,guestAllowed:true}),null,'Explicit guest access is preserved');
assert.equal(entryDestination({...game,signedIn:true}),null);
const worker=cloudflareWorker();
for(const pathname of ['/cuenta','/cuenta.html']){
 const response=await worker.fetch(new Request(origin+pathname+'?mode=sign-up'),{});
 assert.equal(response.status,302);assert.equal(response.headers.get('location'),'/?mode=sign-up');
}
const login=await readFile('web/index.html','utf8'),adventure=await readFile('web/aventura.html','utf8');
assert(login.includes('data-account-page="true"'));assert(!login.includes('phaser.js'),'The login does not load the game engine');
assert(adventure.includes('data-game-page="true" data-auth-pending'));
assert(!adventure.includes('home-view')&&!adventure.includes('home-play'),'The previous title screen is removed');
assert(adventure.includes('id="projects-nav"')&&adventure.includes('id="achievements-nav"'),'Project mode and achievements are still reachable');
console.log('PASS: login-first entry, signed-in/guest/account routing, safe return URLs, deep links, legacy account redirects and removal of the old title screen.');
