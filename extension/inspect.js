'use strict';
const api=globalThis.browser??globalThis.chrome;
const [tab,selected]=location.hash.slice(1).split('/');
const list=document.querySelector('#rows');
const statusLine=document.querySelector('#status');
document.querySelector('#refresh').onclick=()=>location.reload();

function field(parent,tag,style,text){
  const el=document.createElement(tag);
  el.className=style;
  el.textContent=text;
  parent.append(el);
  return el;
}
function show({origin,rows}){
  for(const row of rows){
    const card=document.createElement('article');
    const chosen=row.id===selected;
    const tags=field(card,'div','tags','');
    if(chosen)field(tags,'strong','tag detected','Selected passage');
    field(tags,'span','tag',row.rule);
    if(row.score!=null)field(tags,'span','meta','Model score '+(row.score*100).toFixed(1)+'%');
    const quote=field(card,'blockquote','snippet',row.text);
    quote.dir='auto';
    if(row.truncated)field(card,'small','','Excerpt limited to 32,000 characters.');
    field(card,'div','meta',origin+' · '+row.source);
    if(chosen){
      list.prepend(card);
      card.tabIndex=-1;
      card.focus({preventScroll:true});
    }else list.append(card);
  }
  const missing=selected && !list.querySelector('.detected');
  statusLine.textContent=(missing?'The selected passage is no longer available. ':'')+
    (list.children.length? 'Showing up to 100 recent blocks per frame.':'No passages available on this page.');
}
statusLine.textContent='No passages available. The source tab may have closed or changed.';
if(/^\d+$/.test(tab)){
  const port=api.tabs.connect(Number(tab),{name:'inspect'});
  port.onMessage.addListener(show);
  port.onDisconnect.addListener(()=>{void api.runtime.lastError;});
}
