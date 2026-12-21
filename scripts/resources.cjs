// Sample only processes descended from the browser launched by this run.
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');

function linuxSnapshot(){
  const number=key=>Number(execFileSync('getconf',[key],{encoding:'utf8'}));
  const tickMs=1000/number('CLK_TCK'), pageKiB=number('PAGESIZE')/1024;
  return ()=>{
    const rows=[];
    for(const id of fs.readdirSync('/proc')){
      if(!/^\d+$/.test(id))continue;
      let stat;
      try{stat=fs.readFileSync('/proc/'+id+'/stat','utf8');}
      catch(e){
        if(['ENOENT','ESRCH','EACCES'].includes(e.code))continue;
        throw e;
      }
      // A command name in parentheses may itself contain spaces or ')'.
      const fields=stat.slice(stat.lastIndexOf(')')+2).split(' ');
      rows.push({pid:+id,parent:+fields[1],cpuMs:(+fields[11]+ +fields[12])*tickMs,rssKiB:+fields[21]*pageKiB});
    }
    return rows;
  };
}
function macSnapshot(){
  const output=execFileSync('ps',['-axo','pid=,ppid=,rss=,time='],{encoding:'utf8',maxBuffer:8*1024*1024});
  return output.trim().split('\n').map(line=>{
    const [pid,parent,rss,elapsed]=line.trim().split(/\s+/);
    const [sec,min=0,hr=0,day=0]=elapsed.split(/[:-]/).reverse().map(Number);
    return {pid:+pid,parent:+parent,cpuMs:Math.round((sec+60*(min+60*(hr+24*day)))*1000),rssKiB:+rss};
  });
}

function counter(root){
  assert(Number.isInteger(root) && root>0,'Missing browser process ID');
  let samples=0, cpuMs=0, peakMiB=0;
  const previous=new Map();
  return rows=>{
    const children=new Map();
    for(const row of rows){
      if(!children.has(row.parent))children.set(row.parent,[]);
      children.get(row.parent).push(row);
    }
    const browser=rows.find(p=>p.pid===root);
    assert(browser,'Browser process exited during measurement');
    const pending=[browser];
    let total=0;
    for(const {pid,rssKiB,cpuMs:time} of pending){
      assert(Number.isFinite(time) && Number.isFinite(rssKiB));
      if(samples)cpuMs+=Math.max(0,time-(previous.get(pid)??0));
      previous.set(pid,time);
      total+=rssKiB;
      if(children.has(pid))pending.push(...children.get(pid));
    }
    peakMiB=Math.max(peakMiB,total/1024);
    return {cpuMs,peakMiB,samples:++samples};
  };
}

async function measure(pid,load){
  const snapshot=process.platform==='linux'?linuxSnapshot():macSnapshot;
  const add=counter(pid);
  add(snapshot());
  let failure;
  const timer=setInterval(()=>{
    try{add(snapshot());}catch(e){failure=e;clearInterval(timer);}
  },50);
  try{
    const result=await load();
    if(failure)throw failure;
    const usage=add(snapshot());
    assert(usage.cpuMs>0 && usage.peakMiB>0,'No browser resource samples');
    return {...result,...usage};
  }finally{clearInterval(timer);}
}
module.exports={measure,counter};
