// The same fixtures, browser binaries and sampler run for both builds.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chrome,firefox,server,readPairs,sets,rows,denseRows,runs,bytes,denseBytes,setBenchmark}=require('./pressure.cjs');
const {measure}=require('./resources.cjs');
const {historySamples,validHistory}=require('./history-bench.cjs');
const {page}=require('./classifier-bench.cjs');
const {budgets,median,slower,mistakes,confusion,compareCases}=require('./gates.cjs');
const {targets,compareFixtures}=require('./fixtures.cjs');
const report={rows,runs,bytes,denseRows,denseBytes,platform:process.platform,architecture:process.arch,budgets,browsers:{},results:{},failures:[]};
const summary=['## Aegent browser evaluation',''];
const output=path.resolve(process.env.EVAL_OUTPUT||'test-results/eval');
const branch=process.argv[2];
assert(process.argv.length===2 || (branch==='--base' && process.argv.length===4),'Usage: npm run eval -- [--base revision]');
const reference=branch && fs.mkdtempSync(path.join(os.tmpdir(),'aegent-reference-'));

function readBase(){
  const sha=execFileSync('git',['rev-parse','--verify','--end-of-options',process.argv[3]+'^{commit}'],{encoding:'utf8'}).trim();
  const archive=execFileSync('git',['archive',sha,'extension','scripts'],{maxBuffer:64*1024*1024});
  execFileSync('tar',['-xf','-','-C',reference],{input:archive});
  report.base=sha;
  try{compareFixtures(reference);}
  catch(e){report.failures.push('Evaluation coverage changed. '+e.message);}
  return path.join(reference,'extension');
}

async function session(engine,source,build,url){
  const sample={build,samples:[],dense:[]};
  await engine(async(name,load,pid)=>{
    sample.name=name;
    console.log(name,build);
    const visit=key=>load(url+'/'+key);
    sample.stream=await visit('stream');
    sample.deferred=await visit('deferred');
    for(const [key,pairs] of Object.entries(sets)){
      sample[key]=mistakes(await readPairs(load,url+'/'+key),pairs);
    }
    async function collect(key,results){
      const warmup=await visit(key);
      for(let i=0;i<runs;i++)results.push(await measure(pid,()=>visit(key)));
      return warmup;
    }
    sample.warmup=await collect('large',sample.samples);
    sample.denseWarmup=await collect('dense',sample.dense);
    sample.paint=[];
    sample.paintWarmup=await collect('paint',sample.paint);
    assert([sample.paintWarmup,...sample.paint].every(v=>v.paintMs>0),name+' did not report first contentful paint');
    sample.edges=await visit('edges');
    sample.edits=await visit('edits');
    if(build==='candidate' || fs.existsSync(path.join(source,'classifier.js'))){
      setBenchmark(page(source,Object.values(sets).flat(),runs));
      sample.classifier=await visit('benchmark');
    }
  },source,true);
  await historySamples(engine,source,sample,url);
  return sample;
}

function summarize(name,sessions){
  const current=sessions.filter(s=>s.build==='candidate');
  const base=sessions.filter(s=>s.build==='base');
  const fail=message=>report.failures.push(name+' '+message);
  assert(sessions.every(s=>s.name===name));
  const result=report.results[name]={accuracy:{},medians:{}};
  summary.push('### '+name,'','| Cases | Channel | Build | TP | FP | FN | TN |','|---|---|---|---:|---:|---:|---:|');
  for(const [key,pairs] of Object.entries(sets)){
    const {errors,old,fixed,regressed}=compareCases(current.map(s=>s[key]),base.map(s=>s[key]));
    const accuracy=result.accuracy[key]={fixed,regressed};
    for(const channel of ['text','attribute']){
      const counts=accuracy[channel]={candidate:confusion(errors,pairs.length,channel)};
      if(base.length)counts.base=confusion(old,pairs.length,channel);
      for(const build of ['base','candidate']){
        if(counts[build])summary.push('| '+[key,channel,build,...Object.values(counts[build])].join(' | ')+' |');
      }
      const {fn,fp}=counts.candidate;
      const overLimit=fn>targets[key].maxMisses || fp>targets[key].maxFalseAlarms;
      counts.passed=!overLimit && !regressed.some(error=>error.startsWith(channel+' '));
      if(overLimit)fail(key+' '+channel+' exceeds the checked-in error limit');
    }
    if(regressed.length)fail(key+' regressions '+regressed.join(', '));
  }
  const previousFailures=report.failures.length;
  for(const s of current){
    if(s.stream.errors || s.deferred.errors || s.edges.errors.length || s.edits.errors)fail('stream, deferred scripts, isolated edits or edge fixture failed');
    if([s.warmup,...s.samples,s.denseWarmup,...s.dense,s.paintWarmup,...s.paint].some(v=>v.errors || v.early))fail('incorrect or premature frame');
  }
  for(const s of sessions)if(!validHistory(s))fail(s.build+' incorrect first frame with saved decisions');
  result.behaviorPassed=report.failures.length===previousFailures;
  summary.push('','| Median per batch | Base | Candidate | Change |','|---|---:|---:|---:|');
  function compare(label,extract,budget){
    const now=current.map(extract), old=base.map(extract);
    const a=old.length && old.every(Boolean)?median(old.flat()):null, b=median(now.flat());
    const passed=a===null?null:!slower(old,now,budget);
    result.medians[label]={base:a,candidate:b,passed};
    const delta=a?((b/a-1)*100).toFixed(1)+'%':'';
    summary.push('| '+[label,a?.toFixed(1)??'n/a',b.toFixed(1),delta].join(' | ')+' |');
    if(passed===false)fail(label+' exceeds both performance allowances in both sessions');
  }
  for(const [key,label] of Object.entries({readyMs:'First filtered frame (ms)',liveMs:'Live insertion (ms)',cpuMs:'Tree CPU (ms)',peakMiB:'Peak summed RSS (MiB)'})){
    compare(label,s=>s.samples.map(v=>v[key]),budgets[key]);
    compare('AI mentions / '+label,s=>s.dense.map(v=>v[key]),budgets[key]);
    if(key!=='liveMs')compare('History / '+label,s=>s.history.map(v=>v[key]),budgets[key]);
  }
  compare('First contentful paint (ms)',s=>s.paint.map(v=>v.paintMs),budgets.readyMs);
  compare('Six isolated edits (ms)',s=>s.edits.times,budgets.editsMs);
  compare('2,049 adjacent text nodes (ms)',s=>s.edits.fragments,budgets.editsMs);
  for(const key of Object.keys(current[0].classifier)){
    compare('Classifier '+key+' (ms)',s=>s.classifier?.[key].total.timings,budgets.classifierMs);
  }
  summary.push('','<details><summary>Classifier cost by stage in milliseconds</summary>','',
    '| Candidate batch | Passages | Prepare | Rules | Model score |','|---|---:|---:|---:|---:|');
  for(const [key,batch] of Object.entries(current[0].classifier)){
    const times=['prepare','rules','score'].map(stage=>
      median(current.flatMap(s=>s.classifier[key][stage].timings)).toFixed(1));
    summary.push('| '+[key,batch.passages,...times].join(' | ')+' |');
  }
  summary.push('','Stages are timed independently. The performance check uses total batch time.','','</details>');
  summary.push('','Mixed page with '+rows+' rows, '+Math.min(rows,5000)+' live rows and '+current[0].samples[0].blocked+' replacements per sample. '+
    'The AI mentions page uses '+denseRows+' rows and '+current[0].dense[0].blocked+' replacements.','');
  summary.push('A separate temporary profile checks 5,000 rows with history on, including a saved decision in the last row.','');
}

async function main(){
  try{
    const base=reference && readBase();
    const order=base?['base','candidate','candidate','base']:['candidate'];
    if(base)assert(runs>=5,'Use at least five measured samples per session when comparing builds.');
    summary.push(runs+' samples per session after warmup. '+(base?'Base and candidate each run twice in opposite order.':'No reference supplied. Performance is informational.'),'');
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const url='http://127.0.0.1:'+server.address().port;
    for(const engine of [chrome,firefox]){
      const sessions=report.browsers[engine.name]=[];
      const candidate=path.resolve(process.env[engine===chrome?'AEGENT_CHROME':'AEGENT_FIREFOX']||path.join(__dirname,'../extension'));
      try{
        for(const build of order){
          sessions.push(await session(engine,build==='base'?base:candidate,build,url));
        }
        summarize(sessions[0].name,sessions);
      }catch(e){
        console.error(e);
        report.failures.push(engine.name+' incomplete evaluation');
      }
    }
  }catch(e){
    console.error(e);
    report.failures.push('Could not initialize the evaluation');
  }finally{
    server.close();
    if(reference)fs.rmSync(reference,{recursive:true,force:true});
    if(report.failures.length){
      summary.push('### Failed checks','',...report.failures.map(s=>'- '+s));
      process.exitCode=1;
    }else summary.push('All checks passed.');
    const md=summary.join('\n')+'\n';
    console.log(md);
    fs.mkdirSync(output,{recursive:true});
    fs.writeFileSync(path.join(output,'metrics.json'),JSON.stringify(report)+'\n');
    fs.writeFileSync(path.join(output,'summary.md'),md);
    if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,md);
  }
}
main();
