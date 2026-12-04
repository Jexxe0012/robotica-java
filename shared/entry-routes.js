export const ADVENTURE='/aventura.html#map';
export const MENU='/?menu=1';
const legacyHash=/^#(?:m\d{2}|map-\d+|logros)$/;

export function accountReturn(search,hash,origin){
 const value=new URLSearchParams(search).get('return')??(legacyHash.test(hash)?'/aventura.html'+hash:MENU);
 try{
  const url=new URL(value,origin);
  if(url.origin!==origin)return MENU;
  if(['/', '/index.html'].includes(url.pathname)&&url.searchParams.get('menu')==='1')return MENU;
  if(['/', '/index.html'].includes(url.pathname)&&legacyHash.test(url.hash))return '/aventura.html'+url.hash;
  if(!['/aventura','/aventura.html','/proyectos','/proyectos.html'].includes(url.pathname))return MENU;
  return url.pathname+url.search+(url.hash==='#home'?'#map':url.hash);
 }catch{return MENU;}
}
export function loginURL(next,mode='sign-in'){
 return '/?mode='+encodeURIComponent(mode)+'&return='+encodeURIComponent(next);
}
export function accountView({signedIn,manage,guestAllowed,menuRequested}){
 if(signedIn)return manage?'profile':'menu';
 return guestAllowed&&menuRequested&&!manage?'menu':'login';
}
export function entryDestination({accountPage,signedIn,manage,guestAllowed,returnTo,current}){
 if(accountPage)return signedIn&&!manage&&returnTo!==MENU?returnTo:null;
 return signedIn||guestAllowed?null:loginURL(current);
}
