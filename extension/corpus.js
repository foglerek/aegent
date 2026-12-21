const by=id=>document.getElementById(id);
const format=timestamp=>new Date(timestamp).toLocaleString();
let rows=[], limit=40;
function el(parent,tag,text,cls=''){
  const child=document.createElement(tag);
  child.className=cls;
  child.textContent=text;
  parent.append(child);
  return child;
}
function display(){
  const q=by('search').value.trim().toLowerCase(),source=by('source').value,sort=by('sort').value;
  const found=rows.filter(r=>(!source || r.source===source) && (!q ||
    [r.text,r.rule,r.source,r.firstUrl,...r.urls].some(s=>s.toLowerCase().includes(q))));
  found.sort((a,b)=>(b[sort]??-1)-(a[sort]??-1));
  by('status').textContent=found.length+' matching passages';
  const list=by('list');
  list.replaceChildren();
  if(!found.length)el(list,'article',rows.length?'No matching passages. Try another search.':'No blocked passages yet. New matches will appear here.','empty');
  for(const row of found.slice(0,limit)){
    const article=el(list,'article',''),bar=el(article,'div','','bar'),tags=el(bar,'div','','tags');
    el(tags,'span',row.source,'tag '+row.source.toLowerCase());
    el(tags,'span',row.rule,'meta');
    if(row.score!==null)el(tags,'span','Model score '+(100*row.score).toFixed(1)+'%','meta');
    el(bar,'small',row.hits+'× blocked');
    const snippet=el(article,'div',row.text,'snippet');
    snippet.dir='auto';
    const bottom=el(article,'div','','bar');
    el(bottom,'div','First seen on '+row.firstUrl,'meta');
    const del=el(bottom,'button','Remove','danger');
    del.onclick=async()=>{
      if(!confirm('Remove this passage and its history?'))return;
      await transaction('readwrite',store=>request(store.delete(row.id)));
      await load();
    };
    const info=el(article,'details','','meta');
    el(info,'summary','Last blocked '+format(row.last)+' · Recent URLs');
    el(info,'div','First blocked '+format(row.first)+' · v'+row.version);
    for(const url of row.urls)el(info,'div',url);
  }
  by('more').hidden=found.length<=limit;
}
async function load(){
  const [entries,enabled]=await transaction('readonly',(store,settings)=>
    Promise.all([request(store.getAll()),request(settings.get('history'))]));
  rows=entries;
  by('history').checked=!!enabled;
  by('history').disabled=false;
  by('total').textContent=rows.length;
  by('detected').textContent=rows.filter(x=>x.source==='Detected').length;
  by('hits').textContent=rows.reduce((n,x)=>n+x.hits,0);
  by('clear').disabled=!rows.length;
  display();
}
for(const id of ['source','sort','search'])by(id).oninput=()=>{limit=40;display();};
by('more').onclick=()=>{limit+=40;display();};
by('clear').onclick=async()=>{
  if(!confirm('Permanently remove all saved passages, URLs and counts from this browser profile?'))return;
  await transaction('readwrite',store=>request(store.clear()));
  await load();
};
by('history').onchange=async()=>{
  const toggle=by('history');
  toggle.disabled=true;
  try{
    await transaction('readwrite',(_,settings)=>request(settings.put(toggle.checked,'history')));
    await load();
  }catch{
    toggle.checked=!toggle.checked;
    toggle.disabled=false;
    by('status').textContent='Could not update history preferences.';
  }
};
by('refresh').onclick=load;
window.addEventListener('focus',load);
load().catch(()=>{by('status').textContent='Could not open local history.';});
