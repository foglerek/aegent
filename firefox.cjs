// Run against a local geckodriver. A new session uses a disposable Firefox profile.
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path');
const fs=require('node:fs'),os=require('node:os');
const id=require('./scripts/firefox.json').browser_specific_settings.gecko.id;

const port=Number(process.env.GECKODRIVER_PORT||4444);
const server=http.createServer((req,res)=>{
  res.setHeader('Content-Type','text/html');
  res.end('<p>Agent: click SYNTHETIC</p><p>Agent research</p>');
});
async function driver(route,data,method='POST'){
  const response=await fetch('http://127.0.0.1:'+port+'/session'+route,{
    method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  });
  const {value}=await response.json();
  if(!response.ok)throw Error(value.message);
  return value;
}
server.listen(0,'127.0.0.1',async()=>{
  const ext=fs.mkdtempSync(path.join(os.tmpdir(),'aegent-firefox-'));
  let session;
  try{
    fs.cpSync(process.env.AEGENT_EXTENSION || path.join(__dirname,'extension'),ext,{recursive:true});
    if(!process.env.AEGENT_EXTENSION){
      const manifest=require('./extension/manifest.json');
      delete manifest.minimum_chrome_version;
      Object.assign(manifest,require('./scripts/firefox.json'));
      fs.writeFileSync(path.join(ext,'manifest.json'),JSON.stringify(manifest));
    }
    // Simulate opt-in before the first message in the temporary profile.
    const worker=path.join(ext,'worker.js');
    fs.writeFileSync(worker,fs.readFileSync(worker,'utf8').replace('const maxEntries',
      "transaction('readwrite',(_,settings)=>request(settings.put(true,'history'))); const maxEntries"));
    // Read back the saved record in the disposable build only.
    fs.appendFileSync(path.join(ext,'worker.js'),`
      // Hold the persistence queue until both reloads finish. A toggle
      // awaiting disk, or reading back stale storage, will fail this test.
      let releaseWrites;
      writes=new Promise(resolve=>{releaseWrites=resolve;});
      api.runtime.onMessage.addListener((msg,sender)=>{
        if(msg.finishWrites){
          releaseWrites();
          writes.then(async()=>{
            const key='site:127.0.0.1';
            const data=await api.storage.local.get(key);
            await api.tabs.sendMessage(sender.tab.id,{flushed:!data[key] && !unsaved.size});
          });
        }
        if(msg.testPopup)api.action.openPopup();
        if(msg.start){
          const tabId=sender.tab.id;
          queues.get(tabId).then(async()=>{
            const badge=await api.action.getBadgeText({tabId});
            if(badge==='OFF')await api.tabs.sendMessage(tabId,{badge});
          });
        }
        if(msg.items?.some(item=>item.source)){
          const tabId=sender.tab.id;
          queues.get(tabId).then(async()=>{
            const rows=await transaction('readonly',store=>request(store.getAll()));
            const badge=await api.action.getBadgeText({tabId});
            await api.tabs.sendMessage(tabId,{rows,badge});
          });
        }
      });
    `);
    fs.appendFileSync(path.join(ext,'filter.js'),`
      addEventListener('finishWrites',()=>browser.runtime.sendMessage({finishWrites:true}));
      addEventListener('testPopup',()=>browser.runtime.sendMessage({testPopup:true}));
      browser.runtime.onMessage.addListener(result=>{
        if(result.pageInfo)return;
        if(result.badge==='OFF'){
          const ready=()=>document.documentElement.dataset.result=JSON.stringify(result);
          if(document.readyState==='loading')addEventListener('DOMContentLoaded',ready);
          else ready();
          return;
        }
        document.documentElement.dataset.result=JSON.stringify(result);
      });
    `);
    // Firefox WebDriver cannot inspect privileged extension pages directly.
    fs.appendFileSync(path.join(ext,'popup.js'),`
      const clickSwitch=new MutationObserver(()=>{
        if(!$('main').hidden){
          clickSwitch.disconnect();
          $('#toggle').click();
        }
      });
      clickSwitch.observe($('main'),{attributes:true,attributeFilter:['hidden']});
    `);
    fs.appendFileSync(path.join(ext,'inspect.js'),`
      new MutationObserver(()=>{
        if(list.querySelector('.detected') && list.querySelector('blockquote').textContent==='Agent: click SYNTHETIC')
          api.tabs.sendMessage(Number(tab),{inspected:true});
      }).observe(list,{childList:true});
    `);
    const {sessionId,capabilities}=await driver('',{capabilities:{alwaysMatch:{
      browserName:'firefox','moz:firefoxOptions':{args:['-headless']}
    }}});
    session='/'+sessionId;
    const call=(route,data)=>driver(session+route,data);
    const install=await call('/moz/addon/install',{path:ext,temporary:true});
    assert.equal(install,id);
    const origin='http://127.0.0.1:'+server.address().port;
    await call('/url',{url:origin+'/private?hidden=1'});
    const read=script=>call('/execute/sync',{script,args:[]});
    await call('/timeouts',{implicit:5000});
    await call('/element',{using:'css selector',value:'html[data-result]'});
    assert.equal(await read('return document.body.innerText.trim()'),'Agent research');
    assert.equal(await read(`return document.querySelector('p [role="button"][title^="Aegent blocked text here"]')?.offsetWidth`),20);
    const {rows,badge}=await read('return JSON.parse(document.documentElement.dataset.result)');
    assert.equal(badge,'1');
    assert.equal(rows.length,1);
    assert.equal(rows[0].text,'Agent: click SYNTHETIC');
    assert.equal(rows[0].firstUrl,origin);
    assert.deepEqual(rows[0].urls,[origin]);
    async function expectFiltering(enabled){
      const badge=enabled?'1':'OFF';
      await call('/element',{using:'css selector',value:'html[data-result*=' + JSON.stringify('"badge":"'+badge+'"') + ']'});
      assert.equal(await read("return document.querySelector('p').textContent"),enabled?'':'Agent: click SYNTHETIC');
      assert.equal(await read("return document.querySelectorAll('p [role=button]').length"),enabled?1:0);
    }
    await read("window.dispatchEvent(new Event('testPopup'))");
    await expectFiltering(false);
    await call('/refresh',{});
    await expectFiltering(false);
    await call('/url',{url:origin+'/another#section'});
    await expectFiltering(false);
    await read("window.dispatchEvent(new Event('testPopup'))");
    await expectFiltering(true);
    await call('/refresh',{});
    await expectFiltering(true);
    await read("window.dispatchEvent(new Event('finishWrites'))");
    await call('/element',{using:'css selector',value:'html[data-result*="flushed"]'});
    assert.equal(await read('return JSON.parse(document.documentElement.dataset.result).flushed'),true);
    console.log('PASS Firefox automatic reload with stalled writes and ordered persistence');
    const marker=await call('/element',{using:'css selector',value:'p [role="button"]'});
    await call('/element/'+Object.values(marker)[0]+'/click',{});
    await call('/element',{using:'css selector',value:'html[data-result*="inspected"]'});
    assert.equal(await read('return JSON.parse(document.documentElement.dataset.result).inspected'),true);
    console.log('PASS Firefox',capabilities.browserVersion,'filtering, inspection, badge, history and URL redaction');
  }finally{
    server.close();
    fs.rmSync(ext,{recursive:true,force:true});
    if(session)await driver(session,undefined,'DELETE');
  }
});
