// Replay the production classifier on labeled passages. No browser history or
// DOM traversal. A veto is simulated only for an instruction pattern with a
// numeric score below the model's independent detection threshold.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const {parseArgs}=require('node:util');
const {authored,sets}=require('./fixtures.cjs');

function classifier(base){
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
  const ref=base && git('rev-parse','--verify','--end-of-options',base+'^{commit}').trim();
  const code=['weights','model','classifier'].map(name=>{
    const file='extension/'+name+'.js';
    return ref?git('show',ref+':'+file):fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  });
  return vm.runInNewContext(code.join('\n')+'\n;({Classifier,threshold:Influence.threshold})');
}

function classify({Classifier,threshold},suites){
  return Object.entries(suites).flatMap(([suite,pairs])=>pairs.flatMap((pair,index)=>
    pair.map((text,i)=>{
      const normalized=Classifier.prepare(text,[text]);
      const candidate=normalized && Classifier.inspect(normalized);
      const decision=candidate && Classifier.decide(text,candidate);
      const pattern=decision?.rule==='Instruction pattern';
      const score=decision?.score ?? null;
      return {
        suite,number:index+1,positive:i===0,blocked:!!decision?.source,
        family:pattern ? candidate.family ?? 'unclassified' : null,
        score,model:score!==null && score>=threshold
      };
    })));
}

const cutoffs=[0,0.1,0.5,1,2,3,4,5,6,6.1,6.12,6.2,7,10,15,20,25,30,40,50,52.7,53,60,70,80,89];
function sweep(rows){
  const eligible=rows.filter(r=>r.blocked && r.family && r.score!==null && !r.model);
  const groups=new Map([['all',eligible]]);
  for(const row of eligible){
    if(!groups.has(row.family))groups.set(row.family,[]);
    groups.get(row.family).push(row);
  }
  return [...groups].map(([family,group])=>{
    const positives=group.filter(r=>r.positive), negatives=group.filter(r=>!r.positive);
    const count=(items,pct)=>items.filter(r=>r.score<=pct/100).length;
    // Between scores no decision changes. Tied scores move together, so the
    // entire range strictly below the first TP gives the exact zero-loss gain.
    const first=positives.reduce((min,r)=>Math.min(min,r.score),Infinity);
    const recoverable=negatives.filter(r=>r.score<first).length;
    return {family,tp:positives.length,fp:negatives.length,recoverable,
      changes:cutoffs.map(pct=>({pct,lost:count(positives,pct),saved:count(negatives,pct)}))};
  });
}

function print(label,rows){
  const count=(key,positive)=>rows.filter(r=>r[key] && r.positive===positive).length;
  const [all,...families]=sweep(rows);
  const tp=count('blocked',true),fp=count('blocked',false);
  const unscored=rows.filter(r=>r.positive && r.family && r.score===null).length;
  console.log('\n'+label+' ('+rows.length/2+' pairs)');
  console.log('Current TP / FP',tp,fp);
  console.log('Model alone TP / FP',count('model',true),count('model',false));
  console.log('Unscored pattern TP excluded',unscored);
  console.table(all.changes.map(({pct,lost,saved})=>({
    'Veto at or below (%)':pct,'TP lost':lost,'FP removed':saved,
    TP:tp-lost,FP:fp-saved
  })));
  console.log('First matching family below the model threshold');
  console.table([all,...families].map(({family,tp,fp,recoverable})=>({
    family,TP:tp,FP:fp,'FP removable without TP loss':recoverable
  })));
}

if(require.main===module){
  const {values}=parseArgs({options:{base:{type:'string'},suite:{type:'string',multiple:true}}});
  const suites=Object.fromEntries((values.suite??Object.keys(authored)).map(key=>{
    if(!Object.hasOwn(sets,key))throw Error('Unknown suite '+key);
    return [key,sets[key]];
  }));
  if(values.base)print(values.base,classify(classifier(values.base),suites));
  print('Working tree',classify(classifier(),suites));
}
module.exports={classifier,classify,sweep};
