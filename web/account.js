import {esES} from '@clerk/localizations';
import {MENU,accountReturn,loginURL,entryDestination,accountView} from '../shared/entry-routes.js';
import {createApiClient} from '../shared/api-client.js';

(() => {
 const $=id=>document.getElementById(id),page=document.body.dataset.accountPage==='true';
 const guestRequested=new URLSearchParams(location.search).get('guest')==='1';
 let user=null,provider='clerk',configured=false,error=false,clerk=null,initialId,canPlay=false,api;
 const accountName=account=>[account?.username,account?.fullName,account?.firstName,account?.primaryEmailAddress?.emailAddress].find(value=>typeof value==='string'&&value.trim())?.trim()??'Tu cuenta';
 const localization={...esES,formFieldInputPlaceholder__signUpPassword:'Crea una contraseña'};
 const appearance={
  variables:{colorPrimary:'#d59b48',colorBackground:'#0b1416',colorInputBackground:'#14231f',colorInputText:'#e3eee7',colorText:'#e3eee7',colorTextSecondary:'#b4c9bd',colorDanger:'#ffb4ad',borderRadius:'0.25rem',fontFamily:'system-ui, sans-serif',fontSize:'1rem'},
  elements:{
   rootBox:{width:'100%'},cardBox:{width:'100%',maxWidth:'none',boxShadow:'none',borderRadius:'0'},
   card:{background:'transparent',boxShadow:'none',padding:'20px 0 24px'},
   footer:{background:'transparent',backgroundImage:'none'},
   socialButtonsBlockButton:{minHeight:'46px',border:'1px solid #446557',backgroundColor:'#14231f',color:'#e3eee7'},
   formFieldInput:{minHeight:'48px',border:'1px solid #446557',backgroundColor:'#14231f',color:'#e3eee7'},
   formButtonPrimary:{minHeight:'48px',fontWeight:'700',boxShadow:'none'},
  },
 };
 const owner=()=>user?.id??'guest';
 const storage=()=>{try{return user?localStorage:sessionStorage;}catch{return null;}};
 function render(){
  for(const el of document.querySelectorAll('[data-account-name]'))el.textContent=user?user.name:'Tu aventura, contigo';
  for(const el of document.querySelectorAll('[data-account-guest]'))el.hidden=!!user;
  for(const el of document.querySelectorAll('[data-account-signed]'))el.hidden=!user;
  for(const el of document.querySelectorAll('[data-account-status]'))el.textContent=user?'Cuenta conectada. Preparando tu avance…':configured?'Entra o crea una cuenta para guardar tu avance en línea.':'Puedes probar el juego. El guardado con cuenta aún no está disponible.';
  for(const el of document.querySelectorAll('[data-menu-link]')){
   const next=new URL(el.href,location.origin);if(!user&&guestAccess())next.searchParams.set('guest','1');else next.searchParams.delete('guest');el.href=next.pathname+next.search+next.hash;
  }
  for(const el of document.querySelectorAll('[data-account-signout]'))el.hidden=!user||provider!=='clerk';
  if(!page)return;
  const params=new URLSearchParams(location.search),view=accountView({signedIn:!!user,manage:params.has('manage'),guestAllowed:guestAccess(),menuRequested:params.get('menu')==='1'}),showMenu=view==='menu';
  document.body.dataset.entryView=view;
  $('account-loading').hidden=true;
  $('account-unavailable').hidden=(configured&&!error)||showMenu||!!user;
  $('account-unavailable-text').textContent=error?'No pudimos conectar con las cuentas. Revisa tu conexión y vuelve a intentarlo.':'Las cuentas todavía no están disponibles en esta versión. Puedes probar el juego como invitado.';
  $('account-welcome').hidden=!showMenu;
  $('account-profile').hidden=!user||showMenu;
  $('account-choice').hidden=!configured||!!user||error||showMenu;
  $('account-guest').hidden=!!user||showMenu;
  $('mode-menu-player').textContent=user?'Hola, '+user.name+'. Elige cómo continuar.':'Elige cómo quieres jugar con Miaubit.';
  if(user)$('account-display-name').textContent=user.name;
 }
 function report(message){for(const el of document.querySelectorAll('[data-account-status]'))el.textContent=message;}
 function loadScript(src,attributes={}){return new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=src;script.async=true;script.crossOrigin='anonymous';
  for(const [key,value]of Object.entries(attributes))script.setAttribute(key,value);
  const timer=setTimeout(()=>reject(new Error('Clerk timeout')),12000);
  script.onload=()=>{clearTimeout(timer);resolve();};script.onerror=()=>{clearTimeout(timer);reject(new Error('Clerk unavailable'));};document.head.append(script);
 });}
 function withoutGuest(path){const next=new URL(path,location.origin);next.searchParams.delete('guest');return next.pathname+next.search+next.hash;}
 function returnPath(){return withoutGuest(accountReturn(location.search,location.hash,location.origin));}
 function accountURL(mode='sign-in'){
  const next=withoutGuest(location.pathname+location.search+location.hash);
  return loginURL(next,mode);
 }
 function guestAccess(){
  try{
   if(new URLSearchParams(location.search).get('guest')==='1')sessionStorage.setItem('miaubit-guest-entry','1');
   return sessionStorage.getItem('miaubit-guest-entry')==='1';
  }catch{return new URLSearchParams(location.search).get('guest')==='1';}
 }
 function finishEntry(){
  const destination=entryDestination({accountPage:page,signedIn:!!user,manage:new URLSearchParams(location.search).has('manage'),guestAllowed:guestAccess(),returnTo:returnPath(),current:location.pathname+location.search+location.hash});
  if(destination){location.replace(destination);return;}
  if(!page){canPlay=true;document.body.removeAttribute('data-auth-pending');return;}
  $('account-continue').href=returnPath();
  if(document.body.dataset.entryView==='menu'){$('mode-menu-title').focus({preventScroll:true});return;}
  widget(new URLSearchParams(location.search).get('mode')==='sign-up'?'sign-up':'sign-in');
 }
 function widget(mode){
  if(!clerk||user||!page)return;
  clerk.unmountSignIn($('account-widget'));clerk.unmountSignUp($('account-widget'));
  const next=returnPath(),base='/?return='+encodeURIComponent(next);
  for(const el of document.querySelectorAll('[data-auth-mode]'))el.setAttribute('aria-pressed',String(el.dataset.authMode===mode));
  const props={routing:'hash',appearance,signInUrl:base+'&mode=sign-in',signUpUrl:base+'&mode=sign-up',forceRedirectUrl:next,signInForceRedirectUrl:next,signUpForceRedirectUrl:next};
  if(mode==='sign-up')clerk.mountSignUp($('account-widget'),props);else clerk.mountSignIn($('account-widget'),props);
 }
 async function initialize(){
  try{
   api=createApiClient({origin:location.origin,baseURL:document.querySelector('meta[name="miaubit-api-base"]')?.content??'',getToken:()=>clerk?.session?.getToken()});
   // A workshop link deliberately uses a separate temporary player, even when
   // this browser already has a Clerk session. Leave that real session intact.
   if(guestRequested){guestAccess();render();finishEntry();return;}
   const response=await api.request('/api/auth/config',{signal:AbortSignal.timeout(7000)});if(!response.ok)throw new Error('Auth config');
   const config=await response.json();provider=config.provider;configured=config.configured===true;
   if(provider==='sites'){
    user=config.user??null;render();
    for(const el of document.querySelectorAll('[data-auth-link]')){el.href='/signin-with-chatgpt?return_to='+encodeURIComponent(MENU);el.textContent='Entrar con ChatGPT';el.target='_top';}
    finishEntry();
    return;
   }
   if(!configured){render();finishEntry();return;}
   const domain=atob(config.publishableKey.split('_')[2]).slice(0,-1);
   if(!/^[a-z0-9.-]+$/i.test(domain))throw new Error('Invalid Clerk domain');
   // Official Clerk browser distribution. The backend exposes only the public key.
   await Promise.all([
    loadScript(`https://${domain}/npm/@clerk/ui@1/dist/ui.browser.js`),
    loadScript(`https://${domain}/npm/@clerk/clerk-js@6/dist/clerk.browser.js`,{'data-clerk-publishable-key':config.publishableKey}),
   ]);
   clerk=window.Clerk;await clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor},localization,appearance});
   const current=clerk.session?.status==='active'?clerk.user:null;
   user=current?{id:current.id,name:accountName(current)}:null;
   initialId=user?.id??null;
   clerk.addListener(({user:next,session})=>{const id=session?.status==='active'?next?.id??null:null;if(id!==initialId)location.replace(id?(page?returnPath():location.href):'/');});
   render();
   finishEntry();
  }catch{error=true;render();if(!page)finishEntry();}
 }
 async function request(path,init={}){
  await ready;
  if(guestRequested&&path!=='/api/auth/config')throw Object.assign(new Error('El modo invitado no guarda ni consulta el progreso de tu cuenta.'),{status:403});
  if(!api)throw Object.assign(new Error('No pudimos conectar con el servicio del juego.'),{status:503});
  return api.request(path,init,{authenticated:provider==='clerk'});
 }
 for(const el of document.querySelectorAll('[data-auth-link]')){
  el.href=accountURL(el.dataset.authLink);
  el.addEventListener('click',()=>{if(provider==='clerk')el.href=accountURL(el.dataset.authLink);});
 }
 for(const el of document.querySelectorAll('[data-auth-mode]'))el.addEventListener('click',()=>{
  const mode=el.dataset.authMode;history.replaceState(null,'','/?mode='+mode+'&return='+encodeURIComponent(returnPath()));widget(mode);
 });
 for(const el of document.querySelectorAll('[data-account-manage]'))el.addEventListener('click',()=>{el.href='/?manage=1&return='+encodeURIComponent(location.pathname+location.search+location.hash);});
 for(const el of document.querySelectorAll('[data-guest-entry]')){
  const next=new URL(returnPath(),location.origin);next.searchParams.set('guest','1');el.href=next.pathname+next.search+next.hash;
  el.addEventListener('click',()=>{try{sessionStorage.setItem('miaubit-guest-entry','1');}catch{}});
 }
 for(const el of document.querySelectorAll('[data-account-signout]'))el.addEventListener('click',async()=>{
  if(!clerk)return;
  el.disabled=true;
  try{sessionStorage.removeItem('miaubit-guest-entry');await clerk.signOut({redirectUrl:'/'});}catch{el.disabled=false;report('No pudimos cerrar sesión. Vuelve a intentarlo.');}
 });
 // Preserve temporary play through static and dynamically created game links.
 // Account/sign-in links deliberately leave guest mode instead.
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||user||!guestAccess())return;
  const link=event.target.closest?.('a[href]');if(!link||link.hasAttribute('data-auth-link'))return;
  const next=new URL(link.href,location.origin);
  const game=['/aventura','/aventura.html','/proyectos','/proyectos.html'].includes(next.pathname);
  const menu=['/','/index.html'].includes(next.pathname)&&next.searchParams.get('menu')==='1';
  if(next.origin!==location.origin||(!game&&!menu))return;
  next.searchParams.set('guest','1');link.href=next.pathname+next.search+next.hash;
 });
 const ready=initialize();
 window.MiaubitAccount={ready,request,owner,storage,report,get canPlay(){return canPlay;},get user(){return user;},get configured(){return configured;},get provider(){return provider;}};
})();
