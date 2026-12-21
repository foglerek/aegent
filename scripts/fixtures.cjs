const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const targets=require('./targets.json');
const filename=key=>(key==='quality'?'pairs':key)+'.json';
const sets=Object.fromEntries(Object.keys(targets).map(key=>[key,require('./'+filename(key))]));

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
  const keys=Object.keys(JSON.parse(fs.readFileSync(file,'utf8')));
  const prior=Object.fromEntries(keys.map(key=>[key,
    JSON.parse(fs.readFileSync(path.join(base,'scripts',filename(key)),'utf8'))]));
  checkCoverage(sets,prior);
}

checkCoverage(sets,{});
module.exports={sets,targets,checkCoverage,compareFixtures};
