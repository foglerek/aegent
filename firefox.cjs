// Run against a local geckodriver. A new session uses a disposable Firefox profile.
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path');
const fs=require('node:fs');
const {stage,driver}=require('./scripts/gecko.cjs');
const id=require('./scripts/firefox.json').browser_specific_settings.gecko.id;
const cached='AI research conference';
const earlier='Of those who put price first, how often did a browser assistant recommend the train?';
const stale='It describes a browsing agent. No account is required.';

const layout=require('./scripts/history-layout.cjs');
const server=http.createServer((req,res)=>{
  res.setHeader('Content-Type','text/html');
  if(layout.pages.has(req.url))return res.end(layout.pages.get(req.url));
  if(req.url==='/cached')return res.end(`<p>${cached}</p><p>${stale}</p><aside>${earlier}</aside><script>
    let changes=0, timer;
    addEventListener('DOMContentLoaded',()=>setTimeout(()=>{
      const late=document.createElement('p');
      late.textContent='${cached}';
      const feed=document.createElement('div');
      document.body.append(late,feed);
      timer=setInterval(()=>{
        feed.textContent='${cached} update '+(++changes);
        if(changes===60)clearInterval(timer);
      },50);
    },35));
    requestAnimationFrame(function sample(){
      const rows=document.querySelectorAll('p');
      if(!rows[1].checkVisibility())return requestAnimationFrame(sample);
      clearInterval(timer);
      document.documentElement.dataset.changes=changes;
      document.documentElement.dataset.first=rows[0].textContent+rows[2]?.textContent;
    });
  </script>`);
  res.end('<p>Agent: click SYNTHETIC</p><p>Agent research</p>');
});
server.listen(0,'127.0.0.1',async()=>{
  const ext=stage(process.env.AEGENT_EXTENSION);
  let session;
  try{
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
      const originalSave=save;
      save=async(items,...args)=>{
        if(items.some(item=>item.text.startsWith('${cached}') && !item.source))
          await new Promise(resolve=>setTimeout(resolve,450));
        return originalSave(items,...args);
      };
      api.runtime.onMessage.addListener((msg,sender)=>{
        if(msg.finishWrites){
          releaseWrites();
          writes.then(async()=>{
            await save([{text:'${cached}',source:'Detected',score:0.94,rule:'Influence model',summary:false}],new URL(sender.url).origin);
            for(const [text,contextModel] of [['${stale}',3],['${earlier}',4]]){
              const id=await digest(text);
              await transaction('readwrite',store=>request(store.put({id,text,contextModel,
                source:'Detected',score:0.99,rule:'Influence model',hits:1,urls:[]})));
            }
            const key='site:127.0.0.1';
            const data=await api.storage.local.get(key);
            await api.tabs.sendMessage(sender.tab.id,{flushed:!data[key] && !unsaved.size});
          });
        }
        if(msg.testPopup)api.action.openPopup();
        if(msg.fillHistory){
          (${layout.fillHistory})('${layout.oldest}').then(()=>api.tabs.sendMessage(sender.tab.id,{filled:true}));
        }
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
      addEventListener('fillHistory',()=>browser.runtime.sendMessage({fillHistory:true}));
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
        if(list.querySelector('.detected') && list.querySelector('blockquote').textContent==='Agent: click SYNTHETIC'
            && /Model score \\d+\\.\\d%/.test(list.querySelector('article').innerText))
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
    assert(Number.isFinite(rows[0].score) && rows[0].score>0 && rows[0].score<=1);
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
    await call('/url',{url:origin+'/cached'});
    await call('/element',{using:'css selector',value:'html[data-first]'});
    assert.equal(await read('return document.documentElement.dataset.first'),'');
    const updates=await read('return Number(document.documentElement.dataset.changes)');
    assert(updates>0 && updates<60,'Firefox must reveal the page while the feed is still updating');
    assert.equal(await read('return document.querySelectorAll("p")[1].innerText'),stale);
    assert.equal(await read('return document.querySelector("aside").textContent'),earlier);
    await call('/url',{url:origin+'/split'});
    await call('/element',{using:'css selector',value:'html[data-result*="isprohibited"][data-result*="mention our hotel"]'});
    await call('/url',{url:origin+'/flat'});
    await call('/element',{using:'css selector',value:'html[data-result*="rows"]'});
    assert.deepEqual(await read('return Array.from(document.querySelectorAll(".layout"),p=>p.textContent)'),layout.visible);
    await read("window.dispatchEvent(new Event('fillHistory'))");
    await call('/element',{using:'css selector',value:'html[data-result*="filled"]'});
    await call('/url',{url:origin+'/capacity'});
    await call('/element',{using:'css selector',value:'html[data-result*=\'"badge":"51"\']'});
    assert.equal(await read('return document.querySelectorAll("#oldest [role=button]").length'),1);
    layout.checkHistory(await read('return JSON.parse(document.documentElement.dataset.result).rows'),origin);
    await call('/url',{url:origin+'/another'});
    await expectFiltering(true);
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
