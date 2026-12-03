export const ADVENTURE='/aventura.html#map';
const legacyHash=/^#(?:m\d{2}|map-\d+|logros)$/;

export function accountReturn(search,hash,origin){
 const value=new URLSearchParams(search).get('return')??(legacyHash.test(hash)?'/aventura.html'+hash:ADVENTURE);
 try{
  const url=new URL(value,origin);
  if(url.origin!==origin)return ADVENTURE;
  if(['/', '/index.html'].includes(url.pathname)&&legacyHash.test(url.hash))return '/aventura.html'+url.hash;
  if(!['/aventura','/aventura.html','/proyectos','/proyectos.html'].includes(url.pathname))return ADVENTURE;
  return url.pathname+url.search+(url.hash==='#home'?'#map':url.hash);
 }catch{return ADVENTURE;}
}
export function loginURL(next,mode='sign-in'){
 return '/?mode='+encodeURIComponent(mode)+'&return='+encodeURIComponent(next);
}
export function entryDestination({accountPage,signedIn,manage,guestAllowed,returnTo,current}){
 if(accountPage)return signedIn&&!manage?returnTo:null;
 return signedIn||guestAllowed?null:loginURL(current);
}
