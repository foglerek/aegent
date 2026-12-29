// Firefox loads db.js first in its background page. Chromium uses a worker.
if(typeof importScripts==='function')importScripts('db.js');
const api=globalThis.browser??globalThis.chrome;

const maxEntries=1500;
const decisionRevision=4;
function pageAddress(raw){
  try{
    const url=new URL(raw);
    if (/^https?:$/.test(url.protocol)) return url.origin;
  }catch{}
  return 'Embedded frame';
}
function decision({source,rule,summary,score}){
  return {source,rule,summary,score};
}
function lookup(row,layout){
  if(row?.contextModel!==decisionRevision)return null;
  const match=row.layout===layout ? row : row.alternates?.find(x=>x.layout===layout);
  return match ? {id:row.id,...decision(match)} : null;
}
async function save(items,address,pendingIds){
  const ids=await Promise.all(items.map(x=>digest(x.text)));
  const layouts=items.some(x=>x.layoutText)
    ? await Promise.all(items.map(x=>x.layoutText && digest(x.layoutText))) : [];
  const readOnly=items.every(item=>!item.source);
  return transaction(readOnly?'readonly':'readwrite',async (store,settings)=>{
    if(!await request(settings.get('history'))){
      // Keep the badge independent of persistent history.
      return items.map(item=>item.source?{counted:true}:null);
    }
    if(readOnly){
      let present;
      if(ids.length>=256){
        const keys=await request(store.getAllKeys(null,maxEntries+1));
        if(keys.length<=maxEntries)present=new Set(keys);
      }
      return Promise.all(ids.map((id,i)=>{
        if(present && !present.has(id))return null;
        return request(store.get(id)).then(row=>lookup(row,layouts[i]));
      }));
    }
    // Repeated hits must see the previous write to the same entry.
    const results=[];
    for(const [i,item] of items.entries()){
      const id=ids[i],layout=layouts[i];
      let row=await request(store.get(id));
      if(!item.source){
        results.push(lookup(row,layout));
        continue;
      }
      const now=Date.now();
      row??={id,text:item.text,first:now,firstUrl:address,hits:0,urls:[],version:api.runtime.getManifest().version};
      if(row.contextModel!==decisionRevision){
        row.contextModel=decisionRevision;
        Object.assign(row,decision(item));
        delete row.alternates;
        if(layout)row.layout=layout;
        else delete row.layout;
      }else if(row.layout!==layout && !lookup(row,layout)){
        const alternates=row.alternates??=[];
        alternates.unshift({layout,...decision(item)});
        if(alternates.length>10)alternates.pop();
      }
      row.last=now;
      row.hits++;
      row.urls=[address,...row.urls.filter(u=>u!==address)].slice(0,10);
      store.put(row);
      results.push({saved:true});
    }
    let excess=await request(store.count())-maxEntries;
    if(excess>0){
      const pending=new Set(pendingIds?.slice(0,maxEntries));
      const keys=await request(store.index('recent').getAllKeys(null,excess+pending.size));
      for(const key of keys){
        if(pending.has(key))continue;
        store.delete(key);
        if(--excess===0)break;
      }
    }
    return results;
  });
}
// Serialize badge read-modify-write across frames in a tab.
const queues=new Map();
async function start(tabId, {disabled,restored}) {
  await api.action.setBadgeBackgroundColor({tabId,color:disabled?'#696477':'#6133bf'});
  await api.action.setBadgeText({tabId,text:disabled?'OFF':restored?String(restored):''});
  return {disabled};
}

async function handle(tabId,msg,sender){
  if(msg.start)return start(tabId,msg);
  if(msg.inspect){
    const url=api.runtime.getURL('inspect.html')+'#'+tabId+'/'+encodeURIComponent(msg.inspect);
    await api.tabs.create({url});
    return;
  }
  const results=msg.items.length?await save(msg.items,pageAddress(sender.url),msg.pendingIds):[];
  const count=results.filter(r=>r?.saved||r?.counted).length+(msg.extra||0);
  if(count){
    const n=Number(await api.action.getBadgeText({tabId}))||0;
    await api.action.setBadgeText({tabId,text:String(n+count)});
  }
  return results;
}
// Keep the active list in memory. Firefox can queue storage.local reads
// behind a slow write, including reads by the freshly reloaded document.
const sites=new Set();
const ready=api.storage.local.get(null).then(data=>{
  for(const key of Object.keys(data))if(key.startsWith('site:') && data[key])sites.add(key.slice(5));
});
async function syncSites(){
  // Firefox uses the background page's in-memory decision. Re-registering
  // scripts there can stall a reload independently of the storage write.
  if(!api.runtime.getManifest().permissions.includes('scripting'))return;
  const script={id:'early',matches:['http://*/*','https://*/*'],runAt:'document_start',
    js:['early.js'],excludeMatches:[...sites].map(host=>'*://'+host+'/*')};
  const installed=await api.scripting.getRegisteredContentScripts({ids:[script.id]});
  if(installed.length)await api.scripting.updateContentScripts([script]);
  else await api.scripting.registerContentScripts([script]);
}
let changes=ready.then(syncSites).catch(()=>{});
let writes=Promise.resolve();
const unsaved=new Set();
function persist(host,off,tabId){
  const key='site:'+host;
  // Order disk writes independently of UI changes, including rapid reversals.
  writes=writes.then(async()=>{
    if(off)await api.storage.local.set({[key]:true});
    else await api.storage.local.remove(key);
    unsaved.delete(host);
  }).catch(()=>{
    unsaved.add(host);
    if(tabId!=null)api.action.setBadgeText({tabId,text:'!'}).catch(()=>{});
  });
  return writes;
}

async function changeFiltering({tabId,host,off}){
  if(tabId!=null){
    const page=await api.tabs.sendMessage(tabId,{pageInfo:true},{frameId:0}).catch(()=>null);
    if(!host || page?.host!==host)return {error:'Page changed. Reopen Aegent on the current site.'};
  }
  await ready;
  const previous=sites.has(host);
  if(off)sites.add(host);
  else sites.delete(host);
  try{
    await syncSites();
  }catch{
    if(previous)sites.add(host);
    else sites.delete(host);
    return {error:'Could not update the site setting. Check site access and try again.'};
  }
  const reload=tabId==null?null:api.tabs.reload(tabId);
  persist(host,off,tabId);
  api.runtime.sendMessage({sitesChanged:true}).catch(()=>{});
  try{
    await reload;
    return {ok:true};
  }catch{
    return {error:'Setting changed. Reload the tab to apply it.',changed:true};
  }
}

api.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(msg.historyEnabled && sender.tab){
    transaction('readonly',(_,settings)=>request(settings.get('history')))
      .then(enabled=>reply(!!enabled),()=>reply(null));
    return true;
  }
  if(msg.siteStatus){
    const host=sender.tab && sender.url!==api.runtime.getURL('popup.html')?
      new URL(sender.url).hostname:msg.host;
    ready.then(()=>reply({disabled:sites.has(host),unsaved:unsaved.has(host)}),()=>reply(null));
    return true;
  }
  if(msg.listSites && sender.url===api.runtime.getURL('allowlist.html')){
    ready.then(()=>reply({hosts:[...sites],unsaved:[...unsaved]}),()=>reply(null));
    return true;
  }
  if(msg.change==='site'){
    if(!['popup.html','allowlist.html'].some(file=>sender.url===api.runtime.getURL(file)))return;
    changes=changes.then(()=>changeFiltering(msg)).catch(()=>({error:'Could not update the allowlist.'}));
    changes.then(reply);
    return true;
  }
  const id=sender.tab?.id;
  if(id==null || (!msg.start && !msg.inspect && !Array.isArray(msg.items)))return;
  // Frames inherit the top document's decision, even across worker restarts.
  // Keep this outside the queue so a frame cannot block top-level startup.
  if(msg.start && sender.frameId!==0){
    api.tabs.sendMessage(id,{pageInfo:true},{frameId:0})
      .then(page=>reply({disabled:!!page?.disabled}),()=>reply({disabled:false}));
    return true;
  }
  const job=(queues.get(id)||Promise.resolve()).then(()=>handle(id,msg,sender));
  const end=job.then(x=>reply(x??true),async()=>{
    reply(null);
    try{await api.action.setBadgeText({tabId:id,text:'!'});}catch{}
  }).finally(()=>{if(queues.get(id)===end)queues.delete(id);});
  queues.set(id,end);
  return true;
});
