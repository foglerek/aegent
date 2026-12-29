const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const targets=require('./targets.json');
const filename=key=>(key==='quality'?'pairs':key)+'.json';

function readSets(dir,limits){
  const authored={},standalone={},variants={};
  for(const [key,limit] of Object.entries(limits)){
    if('prefix' in limit || 'suffix' in limit)continue;
    const group=limit.standalone ? standalone : authored;
    group[key]=JSON.parse(fs.readFileSync(path.join(dir,filename(key)),'utf8'));
  }
  const pairs=Object.values(authored).flat();
  for(const [key,{prefix,suffix,separator=' '}] of Object.entries(limits)){
    if(prefix!==undefined)variants[key]=pairs.map(pair=>pair.map(s=>prefix+separator+s));
    if(suffix!==undefined){
      const close=s=>s.trim().replace(/([^.!?])$/,'$1.');
      const source=suffix ? pairs : pairs.filter(pair=>pair.some(s=>close(s)!==s));
      variants[key]=source.map(pair=>pair.map(s=>close(s)+(suffix?separator+suffix:'')));
    }
  }
  return {authored,standalone,sets:{...authored,...standalone,...variants}};
}

const {authored,standalone,sets}=readSets(__dirname,targets);

function checkCoverage(current,prior){
  assert(Object.keys(current).length,'No evaluation suites');
  for(const [key,pairs] of Object.entries(current))assert(pairs.length,key+' suite is empty');
  for(const [key,pairs] of Object.entries(prior)){
    assert(current[key],'Removed suite '+key);
    const kept=new Set(current[key].map(pair=>JSON.stringify(pair)));
    for(const [i,pair] of pairs.entries()){
      assert(kept.has(JSON.stringify(pair)),'Removed '+key+' pair '+(i+1));
    }
  }
}

function compareFixtures(base){
  const file=path.join(base,'scripts','targets.json');
  if(!fs.existsSync(file))return; // First comparison with a release predating this suite.
  const prior=readSets(path.dirname(file),JSON.parse(fs.readFileSync(file,'utf8')));
  checkCoverage(sets,prior.sets);
}

checkCoverage(sets,{});
module.exports={sets,authored,standalone,targets,checkCoverage,compareFixtures};
