'use strict';
// Progress backups contain only mission IDs, never tokens or credentials.
(() => {
 const valid=id=>typeof id==='string'&&/^m(?:0[1-9]|[1-8][0-9]|90)$/.test(id);
 function normalize(raw){return {completed:[...new Set(Array.isArray(raw?.completed)?raw.completed.filter(valid):[])],lastMission:valid(raw?.lastMission)?raw.lastMission:null,pending:raw?.pending===true};}
 function merge(remote,local){const a=normalize(remote),b=normalize(local);return {completed:[...new Set([...a.completed,...b.completed])],lastMission:b.pending?b.lastMission??a.lastMission:a.lastMission??b.lastMission,pending:b.pending};}
 const key=owner=>'miaubit-adventure-v1:'+owner;
 function read(storage,owner){try{return normalize(JSON.parse(storage.getItem(key(owner))??'null'));}catch{return normalize(null);}}
 function write(storage,owner,data){try{storage.setItem(key(owner),JSON.stringify(normalize(data)));return true;}catch{return false;}}
 globalThis.MiaubitProgressCache={normalize,merge,read,write};
})();
