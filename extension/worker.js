// Firefox loads db.js first in its background page. Chromium uses a worker.
if(typeof importScripts==='function')importScripts('db.js');
const api=globalThis.browser??globalThis.chrome;

const maxEntries=1500;
function pageAddress(raw){
  try{
    const url=new URL(raw);
    if (/^https?:$/.test(url.protocol)) return url.origin;
  }catch{}
  return 'Embedded frame';
}
async function save(items,address){
  const ids=await Promise.all(items.map(x=>digest(x.text)));
  return transaction('readwrite',async (store,settings)=>{
    if(!await request(settings.get('history'))){
      // Keep the badge independent of persistent history.
      return items.map(item=>item.source?{counted:true}:null);
    }
    const results=[];
    for(const [i,item] of items.entries()){
      const id=ids[i];
      let row=await request(store.get(id));
      if(!item.source){
        // Lookups are not hits until the content script confirms removal.
        const outdated=item.recheck && row?.source==='Detected' && !row.contextModel;
        results.push(row && !outdated?{source:row.source,rule:row.rule,summary:row.summary,score:row.score}:null);
        continue;
      }
      const now=Date.now();
      if(!row){
        row={id,text:item.text,source:item.source,rule:item.rule,score:item.score,
          contextModel:1,first:now,firstUrl:address,hits:0,urls:[],summary:item.summary,version:api.runtime.getManifest().version};
      }
      row.last=now;
      row.hits++;
      row.urls=[address,...row.urls.filter(u=>u!==address)].slice(0,10);
      store.put(row);
      results.push({saved:true});
    }
    const excess=await request(store.count())-maxEntries;
    if(excess>0)for(const key of await request(store.index('recent').getAllKeys(null,excess)))store.delete(key);
    return results;
  });
}
// Serialize badge read-modify-write across frames in a tab.
const queues=new Map();
async function start(tabId, {disabled,restored}) {
  await api.action.setBadgeBackgroundColor({tabId,color:disabled?'#97432e':'#115c54'});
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
  const results=await save(msg.items,pageAddress(sender.url));
  const count=results.filter(r=>r?.saved||r?.counted).length+(msg.extra||0);
  if(count){
    const n=Number(await api.action.getBadgeText({tabId}))||0;
    await api.action.setBadgeText({tabId,text:String(n+count)});
  }
  return results;
}
// Register a synchronous start signal on filtered sites only. The manifest
// script can still check storage if registration is pending or unavailable.
async function syncSites(){
  const data=await api.storage.local.get(null);
  const hosts=Object.keys(data).filter(key=>key.startsWith('site:') && data[key]);
  const script={id:'early',matches:['http://*/*','https://*/*'],runAt:'document_start',
    js:['early.js'],excludeMatches:hosts.map(key=>'*://'+key.slice(5)+'/*')};
  const installed=await api.scripting.getRegisteredContentScripts({ids:[script.id]});
  if(installed.length)await api.scripting.updateContentScripts([script]);
  else await api.scripting.registerContentScripts([script]);
}
let changes=syncSites().catch(()=>{});

async function changeFiltering({tabId,host,off}){
  if(tabId!=null){
    const page=await api.tabs.sendMessage(tabId,{pageInfo:true},{frameId:0}).catch(()=>null);
    if(!host || page?.host!==host)return {error:'Page changed. Reopen Aegent on the current site.'};
  }
  const key='site:'+host;
  const previous=(await api.storage.local.get(key))[key];
  try{
    if(off)await api.storage.local.set({[key]:true});
    else await api.storage.local.remove(key);
    await syncSites();
  }catch{
    if(previous)await api.storage.local.set({[key]:true});
    else await api.storage.local.remove(key);
    return {error:'Could not save this hostname. Check site access and try again.'};
  }
  if(tabId==null)return {ok:true};
  try{
    await api.tabs.reload(tabId);
    return {ok:true};
  }catch{
    return {error:'Setting saved. Reload the tab to apply it.'};
  }
}

api.runtime.onMessage.addListener((msg,sender,reply)=>{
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
