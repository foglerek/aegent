'use strict';
const api=globalThis.browser??globalThis.chrome;
const input=document.querySelector('#host');
const sites=document.querySelector('#sites');
const feedback=document.querySelector('#status');

async function change(host,off){
  const result=await api.runtime.sendMessage({change:'site',host,off}).catch(()=>null);
  feedback.textContent=result?.ok?
    (off?'Added ':'Removed ')+host+'. Reload open tabs to apply the change.':
    result?.error||'Could not update the allowlist.';
  if(result?.ok && off)input.value='';
}

document.querySelector('form').onsubmit=event=>{
  event.preventDefault();
  const value=input.value.trim();
  try{
    const url=new URL(/^https?:\/\//i.test(value)?value:'https://'+value);
    if(/[\s*@\\]/u.test(value) || !url.hostname || url.hostname.includes('*') ||
       url.username || url.password || url.pathname!=='/' || url.search || url.hash ||
       !/^[a-z0-9.-]+$/i.test(url.hostname) || url.hostname.split('.').some(label=>
         !label || label.length>63 || label.startsWith('-') || label.endsWith('-')))throw Error();
    change(url.hostname,true);
  }catch{
    feedback.textContent='Enter an exact hostname such as example.com without a path or wildcard.';
  }
};
async function render(){
  const {hosts,unsaved}=await api.runtime.sendMessage({listSites:true});
  if(unsaved.length)feedback.textContent='Some changes could not be saved for future sessions.';
  sites.replaceChildren();
  if(!hosts.length)sites.textContent='No sites on the allowlist.';
  for(const host of hosts.sort()){
    const row=document.createElement('article');
    row.className='bar';
    const name=document.createElement('strong');
    name.textContent=host;
    name.style.overflowWrap='anywhere';
    const remove=document.createElement('button');
    remove.textContent='Remove';
    remove.setAttribute('aria-label','Remove '+host);
    remove.onclick=()=>change(host,false);
    row.append(name,remove);
    sites.append(row);
  }
}
api.runtime.onMessage.addListener(msg=>{
  if(msg.sitesChanged)render();
});
render().catch(()=>{feedback.textContent='Could not read the allowlist.';});
