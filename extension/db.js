const database=new Promise((resolve,reject)=>{
  const req=indexedDB.open('passages',2);
  req.onupgradeneeded=()=>{
    req.result.createObjectStore('settings');
    if(req.result.objectStoreNames.contains('entries'))return;
    const store=req.result.createObjectStore('entries',{keyPath:'id'});
    store.createIndex('recent','last');
  };
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
});
function request(req){
  return new Promise((resolve,reject)=>{
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
async function transaction(mode,fn){
  const db=await database, tx=db.transaction(['entries','settings'],mode);
  const done=new Promise((resolve,reject)=>{
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error);
  });
  const [value]=await Promise.all([fn(tx.objectStore('entries'),tx.objectStore('settings')),done]);
  return value;
}
async function digest(s){
  const data=new TextEncoder().encode(s.trim().replace(/\s+/gu,' '));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');
}
