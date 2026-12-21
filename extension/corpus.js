const by=id=>document.getElementById(id);
const format=timestamp=>new Date(timestamp).toLocaleString();
let groups=[], limit=40;
function el(parent,tag,text,cls=''){
  const child=document.createElement(tag);
  child.className=cls;
  child.textContent=text;
  parent.append(child);
  return child;
}
// Present small revisions together without making a shared prefix a cache key.
// Keep different origins, rules and sources separate, even for identical leads.
function groupPassages(entries){
  const groups=new Map();
  for(const row of entries){
    const s=row.text.trim().replace(/\s+/gu,' ');
    const end=Math.max(s.lastIndexOf('. '),s.lastIndexOf('! '),s.lastIndexOf('? '))+1;
    let key=row.id;
    if(end>=120 && end>=s.length*0.70){
      try{
        const site=new URL(row.firstUrl);
        if(site.protocol==='https:' || site.protocol==='http:'){
          key=JSON.stringify([site.origin,row.source,row.rule,s.slice(0,end)]);
        }
      }catch{} // Unknown frame origins remain independent.
    }
    let group=groups.get(key);
    if(!group){
      group={versions:[],last:row.last,hits:0,score:row.score};
      groups.set(key,group);
    }
    group.versions.push(row);
    group.hits+=row.hits;
    group.last=Math.max(group.last,row.last);
    if(row.score!==null)group.score=Math.max(group.score??0,row.score);
  }
  for(const group of groups.values())group.versions.sort((a,b)=>b.last-a.last);
  return [...groups.values()];
}
function renderVersion(container,row,grouped){
  const bar=el(container,'div','','bar'),tags=el(bar,'div','','tags');
  el(tags,'span',row.source,'tag '+row.source.toLowerCase());
  el(tags,'span',row.rule,'meta');
  if(row.score!==null)el(tags,'span','Model score '+(100*row.score).toFixed(1)+'%','meta');
  el(bar,'small',row.hits+'× blocked'+(grouped?' for this version':''));
  const snippet=el(container,'div',row.text,'snippet');
  snippet.dir='auto';
  const bottom=el(container,'div','','bar');
  el(bottom,'div','First seen on '+row.firstUrl,'meta');
  const del=el(bottom,'button',grouped?'Remove this version':'Remove','danger');
  del.onclick=async()=>{
    if(!confirm(grouped?'Remove only this version and its history?':'Remove this passage and its history?'))return;
    await transaction('readwrite',store=>request(store.delete(row.id)));
    await load();
  };
  const info=el(container,'details','','meta');
  el(info,'summary','Last blocked '+format(row.last)+' · Recent URLs');
  el(info,'div','First blocked '+format(row.first)+' · v'+row.version);
  for(const url of row.urls)el(info,'div',url);
}
function display(){
  const q=by('search').value.trim().toLowerCase(),source=by('source').value,sort=by('sort').value;
  const found=groups.filter(g=>(!source || g.versions[0].source===source) &&
    (!q || g.versions.some(r=>matches(r,q))));
  found.sort((a,b)=>(b[sort]??-1)-(a[sort]??-1));
  by('status').textContent=found.length+(found.length===1?' matching passage':' matching passages');
  const list=by('list');
  list.replaceChildren();
  if(!found.length)el(list,'article',groups.length?'No matching passages. Try another search.':'No blocked passages yet. New matches will appear here.','empty');
  for(const group of found.slice(0,limit)){
    const article=el(list,'article','');
    const versions=group.versions;
    if(versions.length===1){
      renderVersion(article,versions[0],false);
      continue;
    }
    const main=q?versions.find(r=>matches(r,q)):versions[0];
    el(article,'strong',group.hits+'× blocked across '+versions.length+' versions','group-total');
    renderVersion(article,main,true);
    const others=el(article,'details','','versions');
    el(others,'summary','Show other versions ('+(versions.length-1)+')');
    others.ontoggle=()=>{
      if(!others.open || others.childElementCount>1)return;
      for(const r of versions)if(r!==main)renderVersion(el(others,'section','','version'),r,true);
    };
  }
  by('more').hidden=found.length<=limit;
}
function matches(r,q){
  return [r.text,r.rule,r.source,r.firstUrl,...r.urls].some(s=>s.toLowerCase().includes(q));
}
async function load(){
  const [entries,enabled]=await transaction('readonly',(store,settings)=>
    Promise.all([request(store.getAll()),request(settings.get('history'))]));
  groups=groupPassages(entries);
  by('history').checked=!!enabled;
  by('history').disabled=false;
  by('total').textContent=groups.length;
  by('detected').textContent=groups.filter(x=>x.versions[0].source==='Detected').length;
  by('hits').textContent=groups.reduce((n,x)=>n+x.hits,0);
  by('clear').disabled=!groups.length;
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
