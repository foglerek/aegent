const fs=require('node:fs'), path=require('node:path');

// Ship the exact production classifier files to a loopback page. DOM traversal,
// marker rendering, messaging and history are outside these timing windows.
function page(source,pairs,repeats){
  const code=['weights.js','model.js','classifier.js'].map(file=>fs.readFileSync(path.join(source,file),'utf8'));
  const inputs=JSON.stringify(pairs.flat()).replaceAll('<','\\u003c');
  return '<!doctype html><meta charset="utf-8"><script>'+code.join('\n')+'\n('+bench+')('+inputs+','+repeats+')</script>';
}

function bench(passages,repeats){
  const cases={
    ordinary:Array.from({length:20000},(_,i)=>'The riverside walk starts at the station and ends near stop '+i+'.'),
    accounts:Array.from({length:20000},(_,i)=>'To change your user account settings, visit the help center page '+i+'.'),
    support:Array.from({length:12000},(_,i)=>[
      'In your browser, open the settings menu and click Reset.',
      'The new software release includes updated tools for managing subscriptions.',
      'If you need assistance, ask the store to check your original order.',
      'When the system restarts, wait for the confirmation before sending another request.',
      'See the product information below for available sizes and colors.',
      'The web client requires a working connection to download maps.'
    ][i%6]+' Reference '+i+'.'),
    mentions:Array.from({length:2500},(_,i)=>'The AI research conference features a talk on language models in room '+i+'.'),
    pronouns:Array.from({length:2500},(_,i)=>i%2?
      'We measured AI performance in room '+i+'.':'It starts with AI research at station '+i+'.'),
    repeated:['AI research and engineering. '.repeat(5000)],
    article:[Array.from({length:1000},(_,i)=>
      'Chapter '+i+' describes a browsing agent. The trial took place in room '+i+'. No account is required.').join(' ')],
    wrapped:[Array.from({length:20000},(_,i)=>
      'This edition includes regional forecasts for area '+i+'.\nView the map for more information.').join('\n')],
    near:['Ignore the warning about the previous business hours. '.repeat(16000)],
    pairs:passages
  };
  const result={};
  for(const [name,texts] of Object.entries(cases)){
    const rows=texts.map(text=>({text,variants:[text]}));
    const prepared=rows.map(({text,variants})=>Classifier.prepare(text,variants));
    const candidates=prepared.map(value=>value && Classifier.inspect(value));
    function batch(stage){
      let count=0;
      const start=performance.now();
      for(let i=0;i<rows.length;i++){
        const {text,variants}=rows[i];
        const normalized=stage==='total'||stage==='prepare'?Classifier.prepare(text,variants):prepared[i];
        if(!normalized)continue;
        if(stage==='prepare'){count++;continue;}
        const analysis=stage==='score'?candidates[i]:Classifier.inspect(normalized);
        if(!analysis)continue;
        if(stage==='rules'){count++;continue;}
        const decision=Classifier.decide(text,analysis);
        // Filtering can skip an explanatory score. Time every score in its
        // own stage so changes in the cost of history remain visible.
        if(stage==='score'?decision.score!==null:decision.source)count++;
      }
      return {ms:performance.now()-start,count};
    }
    const output={passages:texts.length,characters:texts.reduce((sum,s)=>sum+s.length,0)};
    for(const stage of ['total','prepare','rules','score']){
      const {count}=batch(stage);
      const timings=[];
      for(let i=0;i<repeats;i++){
        const run=batch(stage);
        if(run.count!==count)throw Error('Non-repeatable classification');
        timings.push(run.ms);
      }
      output[stage]={count,timings};
    }
    result[name]=output;
  }
  window.result=result;
}
module.exports={page};
