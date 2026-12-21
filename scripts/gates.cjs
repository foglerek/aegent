const assert=require('node:assert/strict');

// Compare two opposite-order sessions on the same runner. An increase has to
// exceed both the relative and absolute allowance in both comparisons.
const budgets={
  readyMs:{fraction:0.20,floor:25},
  editsMs:{fraction:0.20,floor:3},
  liveMs:{fraction:0.20,floor:5},
  cpuMs:{fraction:0.20,floor:50},
  peakMiB:{fraction:0.15,floor:64},
  classifierMs:{fraction:0.20,floor:2}
};

function median(values){
  assert(values.length && values.every(Number.isFinite),'Empty or invalid sample');
  const sorted=values.slice().sort((a,b)=>a-b), mid=Math.floor(sorted.length/2);
  return (sorted[mid]+sorted[sorted.length-mid-1])/2;
}

function slower(before,after,budget){
  assert(before.length===2 && after.length===2,'Expected two sessions per build');
  return before.every((values,i)=>{
    const a=median(values), b=median(after[i]);
    return b-a>Math.max(budget.floor,a*budget.fraction);
  });
}

function mistakes(data,pairs){
  assert.equal(data.pairs,pairs.length);
  const failures=new Set();
  for(const [name,indices] of [['text',data.text],['attribute',data.attributes]]){
    for(const i of indices){
      assert(Number.isInteger(i) && i>=0 && i<pairs.length*2);
      failures.add(name+(i%2?' FP ':' FN ')+(Math.floor(i/2)+1));
    }
  }
  assert.equal(failures.size,data.errors);
  return [...failures];
}

function confusion(failures,total,channel){
  const count=kind=>failures.filter(s=>s.startsWith(channel+' '+kind+' ')).length;
  const fn=count('FN'), fp=count('FP');
  return {tp:total-fn,fp,fn,tn:total-fp};
}
// Compare individual cases in addition to the error totals. A fix on one
// passage cannot excuse a new failure on another, even in a single session.
function compareCases(current,base){
  const errors=[...new Set(current.flat())];
  const old=[...new Set(base.flat())];
  const fixed=old.filter(e=>!errors.includes(e));
  const regressed=base.length?errors.filter(e=>!old.includes(e)):[];
  return {errors,old,fixed,regressed};
}
module.exports={budgets,median,slower,mistakes,confusion,compareCases};
