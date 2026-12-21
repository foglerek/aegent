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
const tabKey=id=>'pause:'+id;
api.tabs.onRemoved.addListener(id=>api.storage.session.remove(tabKey(id)));

async function start(tabId, sender, restored) {
  const key=tabKey(tabId);
  const state=(await api.storage.session.get(key))[key];
  if(sender.frameId!==0) return {paused:!!state?.active};

  const host=new URL(sender.url).hostname;
  const site='site:'+host;
  const disabled=(await api.storage.local.get(site))[site];
  // A page pause is consumed by the requested reload. Never carry it to
  // a different URL or persist the original path in extension settings.
  const once=state?.next && state.next===await digest(sender.url);
  const active=disabled?'site':state?.tab?'tab':once?'page':null;
  if(active)await api.storage.session.set({[key]:{active,tab:!!state?.tab}});
  else if(state)await api.storage.session.remove(key);
  await api.action.setBadgeBackgroundColor({tabId,color:active?'#97432e':'#115c54'});
  await api.action.setBadgeText({tabId,text:active?'OFF':restored?String(restored):''});
  return {paused:!!active};
}

async function handle(tabId,msg,sender){
  if(msg.start)return start(tabId,sender,msg.restored);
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
api.runtime.onMessage.addListener((msg,sender,reply)=>{
  const id=sender.tab?.id;
  if(id==null || (!msg.start && !msg.inspect && !Array.isArray(msg.items)))return;
  const job=(queues.get(id)||Promise.resolve()).then(()=>handle(id,msg,sender));
  const end=job.then(x=>reply(x??true),async()=>{
    reply(null);
    try{await api.action.setBadgeText({tabId:id,text:'!'});}catch{}
  }).finally(()=>{if(queues.get(id)===end)queues.delete(id);});
  queues.set(id,end);
  return true;
});
