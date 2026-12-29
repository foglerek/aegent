const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {measure}=require('./resources.cjs');

const cached='AI research conference';
const variants=[
  {start:'AI catalog',end:'ready'},
  {start:'AI preview',end:'pending',split:true},
  {start:'AI summary',end:'available',stale:true},
];
function exercise(cached,rows,layouts=[]){
  const entries=[], fragment=document.createDocumentFragment();
  for(let i=0;i<rows;i++){
    const p=document.createElement('p');
    const hit=i%127===0 || i===4999;
    p.textContent=hit?cached:'AI research and news for the poster session '+i+'.';
    p.title=i%59===0?cached:'AI research calendar';
    entries.push({p,hit,text:hit?'':p.textContent,title:p.title===cached?'':p.title});
    fragment.append(p);
  }
  for(const {start,end,split,stale} of layouts){
    for(const inline of [false,true,false,true]){
      const p=document.createElement('p');
      p.title=start+end;
      if(inline){
        const b=document.createElement('b');
        b.textContent=end;
        p.append(start,b);
      }else p.textContent=p.title;
      const hit=!stale && !!split===inline;
      entries.push({p,hit,text:hit?'':p.title,title:stale||split?p.title:''});
      fragment.append(p);
    }
  }
  document.body.append(fragment);
  requestAnimationFrame(function frame(){
    if(!entries[0].p.checkVisibility())return requestAnimationFrame(frame);
    const readyMs=performance.now();
    let errors=0, blocked=0, titles=0;
    for(const {p,hit,text,title} of entries){
      const marker=!!p.querySelector('[role="button"]');
      if(marker)blocked++;
      if(!p.title)titles++;
      if(p.textContent!==text || p.title!==title || marker!==hit)errors++;
    }
    window.result={readyMs,errors,blocked,titles,rows:entries.length};
  });
}

async function historySamples(engine,source,sample,url){
  const {setBenchmark,runs}=require('./pressure.cjs');
  const copy=fs.mkdtempSync(path.join(os.tmpdir(),'aegent-history-'));
  try{
    fs.cpSync(source,copy,{recursive:true,dereference:true});
    const digest=s=>createHash('sha256').update(s).digest('hex');
    const rows=[{start:cached,end:''},...variants].map(({start,end,split,stale})=>({
      id:digest(start+end),text:start+end,layout:split?digest(start+' '+end):undefined,
      hits:1,urls:[],first:1,last:1,source:'Detected',score:0.96,rule:'Influence model',summary:false,stale
    }));
    fs.appendFileSync(path.join(copy,'worker.js'),`
      transaction('readwrite',(store,settings)=>{
        settings.put(true,'history');
        for(const {stale,...row} of ${JSON.stringify(rows)}){
          if(typeof decisionRevision==='number')row.contextModel=decisionRevision-(stale?1:0);
          store.put(row);
        }
      });
    `);
    const fixture=(size,layouts=[])=>setBenchmark('<!doctype html><body><script>('+exercise+')(...'+
      JSON.stringify([cached,size,layouts])+')</script>');
    fixture(5000);
    await engine(async(name,load,pid)=>{
      assert.equal(name,sample.name);
      const visit=()=>load(url+'/benchmark');
      sample.historyWarmup=await visit();
      sample.history=[];
      for(let i=0;i<runs;i++)sample.history.push(await measure(pid,visit));
      if(sample.build==='candidate'){
        fixture(0,variants);
        sample.historyLayouts=await visit();
      }
    },copy,true);
  }finally{fs.rmSync(copy,{recursive:true,force:true});}
}
function validHistory(sample){
  if(sample.build==='candidate'){
    const v=sample.historyLayouts;
    if(!v || v.errors!==0 || v.rows!==12 || v.blocked!==4 || v.titles!==4)return false;
  }
  return [sample.historyWarmup,...sample.history].every(v=>
    v.errors===0 && v.readyMs>0 && v.rows===5000 && v.blocked===41 && v.titles===85);
}
module.exports={historySamples,validHistory,cached};
