'use strict';
const api=globalThis.browser??globalThis.chrome;
const $=selector=>document.querySelector(selector);
$('small').textContent=api.runtime.getManifest().version;
$('#corpus').onclick=()=>api.runtime.openOptionsPage();

async function init(){
  const [tab]=await api.tabs.query({active:true,currentWindow:true});
  const pageInfo=()=>api.tabs.sendMessage(tab.id,{pageInfo:true},{frameId:0});
  const page=await pageInfo().catch(()=>null);
  if(!/^https?:/.test(page?.url)){
    $('#status').textContent='Open a regular web page to manage filtering.';
    return;
  }
  const host=new URL(page.url).hostname;
  const key='pause:'+tab.id, site='site:'+host;
  const state=(await api.storage.session.get(key))[key];
  const disabled=!!(await api.storage.local.get(site))[site];
  const badge=await api.action.getBadgeText({tabId:tab.id});
  const mode=page.paused?(state?.active||'page'):null;
  $('#host').textContent=host;
  $('#count').textContent=mode?'Filtering off':badge==='!'?'Filter error':(badge||'0')+' blocked';
  $('#toggle').setAttribute('aria-checked',String(!mode));
  $('#toggle strong').textContent=mode?'Resume filtering':'Filtering on';
  $('#hint').textContent=({tab:'Paused for this tab',page:'Paused until the next page load',site:'Disabled for this host'})[mode]||'Switch off until the next page load.';
  $('#tab').hidden=!!mode;
  $('#site').hidden=mode==='site' && disabled;
  $('#site').textContent=(disabled?'Enable for ':'Disable for ')+host;
  $('#inspect').disabled=!!mode || !!tab.incognito;
  $('#inspect').onclick=()=>api.tabs.create({url:api.runtime.getURL('inspect.html')+'#'+tab.id});
  $('#status').textContent=tab.incognito?'Inspection is unavailable in private tabs.':'';
  $('main').hidden=false;

  function confirmChange(action,message){
    $('section').hidden=true;
    $('#confirm').hidden=false;
    $('#warning').textContent=message+' This reloads the tab. Save any edits first.';
    $('#cancel').focus();
    $('#apply').onclick=async()=>{
      $('#apply').disabled=true;
      try{
        const current=await pageInfo();
        if(current.session!==page.session || current.url!==page.url)throw Error('Page changed');
        if(action==='site')await api.storage.local.set({[site]:true});
        if(action==='enable'||action==='resume')await api.storage.local.remove(site);
        if(action==='page'){
          const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(page.url));
          const next=Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
          await api.storage.session.set({[key]:{next}});
        }else if(action==='tab')await api.storage.session.set({[key]:{tab:true}});
        else await api.storage.session.remove(key);
        await api.tabs.reload(tab.id);
        window.close();
      }catch{
        $('#status').textContent='Could not finish. Reopen Aegent to check the current page.';
      }
    };
  }
  $('#toggle').onclick=()=>mode?
    confirmChange('resume',disabled?'Re-enable filtering for '+host+' and this tab?':'Resume filtering in this tab?'):
    confirmChange('page','Show unfiltered content for one page load?');
  $('#tab').onclick=()=>confirmChange('tab','Pause across sites until this tab closes?');
  $('#site').onclick=()=>confirmChange(disabled?'enable':'site',disabled?'Re-enable filtering on '+host+'?':'Disable filtering for '+host+' across visits until you enable it again?');
  $('#cancel').onclick=()=>{
    $('#confirm').hidden=true;
    $('section').hidden=false;
    $('#toggle').focus();
  };
}
init().catch(()=>{$('#status').textContent='Could not read this tab. Reload the page and try again.';});
