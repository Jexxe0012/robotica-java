import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {MENU,accountReturn,loginURL,entryDestination,accountView} from '../shared/entry-routes.js';
import {createApiClient} from '../shared/api-client.js';

export async function testGuestSessions({origin,fetchWorker,auth:accountToken,cache}){
 // Exercise the real browser entry code and API client against the real Worker.
 // The Clerk stub represents an already active account; JWT verification is real.
 const accountCode=(await readFile('web/account.js','utf8')).replace(/^import .*;\r?\n/gm,'');
 function memoryStorage(){const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};}
 async function accountBrowser(path,{signedIn=true,accountPage=false,session=memoryStorage(),local=memoryStorage(),unavailableStorage=false}={}){
  const calls=[],redirects=[],documentListeners=new Map(),elements=new Map(),stats={clerkLoads:0,tokens:0,signOuts:0};
  function element(id=''){
   const listeners=new Map(),attrs=new Map();return {id,hidden:false,disabled:false,textContent:'',href:'',dataset:{},listeners,
    addEventListener:(name,fn)=>listeners.set(name,fn),setAttribute:(name,value)=>attrs.set(name,value),hasAttribute:name=>attrs.has(name),focus(){},
    closest(){return this;},click(){listeners.get('click')?.({target:this,defaultPrevented:false});}};
  }
  const auth=element('signin');auth.dataset.authLink='sign-in';auth.setAttribute('data-auth-link','');
  const menu=element('menu');menu.href='/?menu=1';const signout=element('signout');
  const groups={'[data-auth-link]':[auth],'[data-menu-link]':[menu],'[data-account-signout]':[signout]};
  const location=new URL(path,origin);location.replace=value=>redirects.push(value);
  const clerk={user:signedIn?{id:'user_a',username:'josue'}:null,session:signedIn?{status:'active',getToken:async()=>{stats.tokens++;return accountToken;}}:null,
   load:async()=>{stats.clerkLoads++;},addListener(){},unmountSignIn(){},unmountSignUp(){},mountSignIn(){},mountSignUp(){},signOut:async()=>{stats.signOuts++;}};
  const document={body:{dataset:{accountPage:String(accountPage)},removeAttribute(){}},
   getElementById:id=>{if(!elements.has(id))elements.set(id,element(id));return elements.get(id);},
   querySelector:()=>null,querySelectorAll:selector=>groups[selector]??[],createElement:()=>element(),
   addEventListener:(name,fn)=>documentListeners.set(name,fn),head:{append:script=>queueMicrotask(()=>script.onload())}};
  const browser={document,location,URL,URLSearchParams,AbortSignal,setTimeout,clearTimeout,atob,queueMicrotask,
   esES:{},MENU,accountReturn,loginURL,entryDestination,accountView,
   createApiClient:options=>createApiClient({...options,fetchImpl:async(url,init)=>{calls.push({url,...init});return fetchWorker(new Request(url,init));}}),Clerk:clerk};
  Object.defineProperties(browser,{sessionStorage:{get(){if(unavailableStorage)throw new Error('Storage disabled');return session;}},localStorage:{get(){if(unavailableStorage)throw new Error('Storage disabled');return local;}}});
  browser.window=browser;vm.runInContext(accountCode,vm.createContext(browser));await browser.MiaubitAccount.ready;
  return {account:browser.MiaubitAccount,auth,menu,signout,calls,redirects,stats,session,local,clerk,
   clickLink(href){const link=element();link.href=href;documentListeners.get('click')?.({target:link,defaultPrevented:false});return link.href;}};
 }
 const qrSession=memoryStorage(),accountLocal=memoryStorage();
 cache.write(accountLocal,'user_a',{completed:['m01'],lastMission:'m02'});
 const accountBefore=accountLocal.getItem('miaubit-adventure-v1:user_a');
 for(const mission of ['m03','m11','m23']){
  const guest=await accountBrowser('/aventura.html?guest=1#'+mission,{session:qrSession,local:accountLocal});
  assert.equal(guest.account.user,null,'An active Clerk account is ignored by an explicit guest QR');
  assert.equal(guest.account.owner(),'guest');assert.equal(guest.account.storage(),qrSession);assert.equal(guest.account.canPlay,true);
  assert.equal(guest.stats.clerkLoads,0,'Guest play does not initialize or sign out the existing Clerk session');
  assert.equal(guest.clerk.user.id,'user_a');assert.equal(guest.stats.signOuts,0);assert.equal(guest.signout.hidden,true);
  cache.write(guest.account.storage(),guest.account.owner(),{completed:['m03','m11','m23'],lastMission:mission,pending:true});
  for(const path of ['/api/progress','/api/projects']){
   await assert.rejects(guest.account.request(path),error=>error.status===403);
   await assert.rejects(guest.account.request(path,{method:'POST',body:'{}'}),error=>error.status===403);
  }
  assert.equal(guest.calls.length,0,'A guest QR sends no account API calls');assert.equal(guest.stats.tokens,0);
  assert.equal(accountLocal.getItem('miaubit-adventure-v1:user_a'),accountBefore,'Guest play cannot change the account backup');
  assert.equal(new URL(guest.auth.href,origin).searchParams.get('return'),'/aventura.html#'+mission,'Sign-in returns to account play without guest=1');
  assert.equal(guest.menu.href,'/?menu=1&guest=1');
  assert.equal(guest.clickLink('/proyectos.html#control'),'/proyectos.html?guest=1#control','Dynamic project links preserve temporary play');
  assert.equal(guest.clickLink('/aventura.html#m01'),'/aventura.html?guest=1#m01');
  assert.equal(guest.clickLink('/?mode=sign-up&evento=ixdf-2026'),'/?mode=sign-up&evento=ixdf-2026','Event registration intentionally exits temporary play');
  assert.equal(guest.clickLink('https://other.example/aventura.html'),'https://other.example/aventura.html');
 }
 const readCloud=async()=>fetchWorker(new Request(origin+'/api/progress',{headers:{authorization:'Bearer '+accountToken}}));
 assert.deepEqual((await (await readCloud()).json()).completed.sort(),['m01','m02'],'Workshop guests never wrote to the signed-in account');
 const returned=await accountBrowser('/?mode=sign-in&return='+encodeURIComponent('/aventura.html?guest=1#m23'),{accountPage:true,session:qrSession,local:accountLocal});
 assert.equal(returned.account.user.id,'user_a');assert.equal(returned.account.owner(),'user_a');assert.equal(returned.account.storage(),accountLocal);
 assert.equal(returned.redirects.at(-1),'/aventura.html#m23','Even an old sign-in return strips guest mode');
 assert.deepEqual(Array.from(cache.read(returned.account.storage(),returned.account.owner()).completed),['m01'],'Temporary completions are not imported into the account');
 assert.deepEqual((await (await returned.account.request('/api/progress')).json()).completed.sort(),['m01','m02'],'Normal account access still authenticates to the real API');
 assert.equal(returned.stats.tokens,1);assert.equal(cache.read(qrSession,'guest').completed.length,3,'Guest data remains in its separate tab cache');
 const eventAccount=await accountBrowser('/?mode=sign-up&evento=ixdf-2026',{accountPage:true,session:qrSession,local:accountLocal});
 assert.equal(eventAccount.account.user.id,'user_a','The event account/card page is not forced into guest mode by the tab access flag');
 assert.equal(eventAccount.menu.href,'/?menu=1');
 const noStorage=await accountBrowser('/aventura.html?guest=1#m03',{unavailableStorage:true});
 assert.equal(noStorage.account.canPlay,true);assert.equal(noStorage.account.user,null);assert.equal(noStorage.account.storage(),null);
 await assert.rejects(noStorage.account.request('/api/progress',{method:'POST'}),error=>error.status===403);
 assert.equal(noStorage.calls.length,0,'Disabled storage never falls back to account saving');
 console.log('PASS: explicit workshop guest QR isolation, existing-session preservation, separate temporary storage and clean account/event returns without guest progress imports.');
}
