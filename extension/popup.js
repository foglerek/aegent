'use strict';
const api=globalThis.browser??globalThis.chrome;
const $=selector=>document.querySelector(selector);
$('small').textContent=api.runtime.getManifest().version;
$('#allowlist').onclick=()=>api.tabs.create({url:api.runtime.getURL('allowlist.html')});
$('#corpus').onclick=()=>api.runtime.openOptionsPage();

async function init(){
  const [tab]=await api.tabs.query({active:true,currentWindow:true});
  const page=await api.tabs.sendMessage(tab.id,{pageInfo:true},{frameId:0}).catch(()=>null);
  if(!page?.host){
    $('#status').textContent='Open a regular web page or reload the tab to manage filtering.';
    return;
  }
  let {disabled,unsaved}=await api.runtime.sendMessage({siteStatus:true,host:page.host});
  const badge=await api.action.getBadgeText({tabId:tab.id});
  $('#host').textContent=page.host;
  $('#count').textContent=page.disabled?'Filtering off':
    badge==='!'?'Filter error':(badge||'0')+' blocked';
  function showSwitch(off){
    $('#toggle').setAttribute('aria-checked',String(!off));
    $('#toggle strong').textContent=off?'Off for this site':'On for this site';
  }
  showSwitch(disabled);
  $('#inspect').disabled=page.disabled || !!tab.incognito;
  $('#inspect').onclick=()=>api.tabs.create({url:api.runtime.getURL('inspect.html')+'#'+tab.id});
  $('#status').textContent=tab.incognito?'Inspection is unavailable in private tabs.':'';

  $('#toggle').onclick=async()=>{
    if($('#toggle').ariaBusy==='true')return;
    $('#toggle').ariaBusy='true';
    showSwitch(!disabled);
    $('#hint').textContent='Reloading this tab…';
    const result=await api.runtime.sendMessage({change:'site',off:!disabled,tabId:tab.id,host:page.host})
      .catch(()=>null);
    if(result?.ok){
      window.close();
      return;
    }
    $('#status').textContent=result?.error||'Could not reach Aegent. Reopen the controls and try again.';
    if(result?.changed)disabled=!disabled;
    $('#toggle').ariaBusy='false';
    showSwitch(disabled);
    $('#hint').textContent='Switching reloads this tab immediately.';
  };
  if(disabled!==page.disabled)$('#status').textContent='The allowlist changed. Reload this tab to apply the setting.';
  if(unsaved)$('#status').textContent='The change is active but could not be saved for future sessions.';
  $('main').hidden=false;
}
init().catch(()=>{$('#status').textContent='Could not read this tab. Reload the page and try again.';});
