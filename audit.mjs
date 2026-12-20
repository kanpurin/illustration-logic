import assert from 'node:assert/strict';
import {blank,candidates,exact,fromImage,generate,hint,model,runs,signature,trace,valid,applyAuto,checkSearchCertificate,minimumAdvancedSteps,conflictingLines} from './engine.mjs';
import {lineExists,checkLine} from './line-check.mjs';
import {IllustrationLogic as verified} from './verified.mjs';
const binary=n=>Array.from({length:2**n},(_,k)=>Array.from({length:n},(_,i)=>(k>>i)&1));
const key=x=>JSON.stringify(x);
for(let n=1;n<=6;n++){
  const lines=binary(n), clues=[...new Map(lines.map(x=>[key(runs(x)),runs(x)])).values()];
  for(let k=0;k<3**n;k++){
    const marks=Array.from({length:n},(_,i)=>Math.floor(k/3**i)%3-1);
    for(const clue of clues){
      const expected=lines.filter(x=>key(runs(x))===key(clue)&&marks.every((v,i)=>v===-1||v===x[i]));
      assert.deepEqual(candidates(clue,marks).map(key).sort(),expected.map(key).sort());
      assert.equal(lineExists(clue,marks),expected.length>0);
    }
  }
}
console.log('Line enumeration: all clues and partial states through length 6 passed.');
assert(checkLine([2],[-1,-1],[[0,1]]));
assert(!checkLine([2],[-1,-1],[[0,0]]));
assert(!checkLine([1],[-1,-1],[[0,1]]));
assert(verified.checkChangesFast([2],[0,0],[0],[true]));
assert(!verified.checkChangesFast([2],[0,0],[0],[false]));
assert(!verified.checkChangesFast([1],[0,0],[0],[true]));
assert(verified.conflictFast([2],[1,0]));
assert(verified.answerFlat([[2],[1]],[[true,true],[true,false]]));
assert(!verified.answerFlat([[2],[1]],[[true,false],[true,false]]));
const one=model([[1]],[[1]]),leaf={ctor:'answer'};
assert(checkSearchCertificate(one,[-1],[1],{ctor:'force',line:0n,position:0n,isBlack:true,next:leaf}));
assert(!checkSearchCertificate(one,[-1],[1],{ctor:'force',line:0n,position:0n,isBlack:false,next:leaf}));
assert(!checkSearchCertificate(one,[-1],[1],leaf));
assert(!checkSearchCertificate(one,[-1],null,{ctor:'conflict',line:0n}));
assert(!verified.multipleFlat([[0]],[[1]],1,[true],[true]));
const boards=binary(9),groups=new Map();
for(const board of boards){
  const m=fromImage(3,3,board),k=key([m.rowClues,m.colClues]);
  if(!groups.has(k))groups.set(k,{m,answers:[]});
  groups.get(k).answers.push(board);
}
for(const {m,answers} of groups.values()){
  const found=exact(m).answers;
  assert.equal(found.length,Math.min(2,answers.length));
  assert(found.every(x=>answers.some(y=>key(x)===key(y))));
  const log=trace(m);
  for(const step of log.steps)for(const [i,v] of step.changes)assert(answers.every(a=>a[i]===v));
}
assert.equal(exact(model([[1]], [[]])).answers.length,0);
assert.equal(exact(model([[1],[1]],[[1],[1]])).answers.length,2);
const two=model([[1],[1]],[[1],[1]]);
const whiteOnly=[1,-1,-1,-1];
const whiteLog=applyAuto(two,whiteOnly,[],true);
assert.deepEqual(whiteOnly,[1,0,0,-1]);
assert(whiteLog.steps.every(step=>step.changes.every(([,v])=>v===0)));
const both=[1,-1,-1,-1];
applyAuto(two,both,['行'],true);
assert.deepEqual(both,[1,0,0,1]);
const partialModel=model([[2],[1,1]],[[2],[1],[1]]);
const partial=blank(partialModel);
applyAuto(partialModel,partial,[],true);
assert.deepEqual(partial,blank(partialModel));
partial[0]=1;
applyAuto(partialModel,partial,[],true);
assert.deepEqual(partial,[1,-1,-1,-1,-1,-1]);
partial[1]=1;
applyAuto(partialModel,partial,[],true);
assert.deepEqual(partial,[1,1,0,-1,0,-1]);
const incorrect=[1,1,-1],incorrectModel=model([[1,1]],[[1],[1],[1]]);
assert(applyAuto(incorrectModel,incorrect,[],true).conflict);
assert.deepEqual(incorrect,[1,1,-1]);
const emptyLine=model([[]], [[],[]]),emptyMarks=blank(emptyLine);
applyAuto(emptyLine,emptyMarks,[],true);
assert.deepEqual(emptyMarks,[0,0]);
assert.deepEqual(conflictingLines(two,blank(two)),[]);
assert.deepEqual(conflictingLines(two,[1,1,-1,-1]),[0]);
assert.deepEqual(conflictingLines(two,[1,1,1,-1]),[0,2]);
assert.deepEqual(conflictingLines(two,[0,0,-1,-1]),[0]);
assert.deepEqual(conflictingLines(two,[1,0,0,1]),[]);
const splitBlock=model([[2]],[[],[1],[],[1]]);
assert.deepEqual(conflictingLines(splitBlock,[-1,1,0,1]),[0]);
console.log('Complete search and deduction: all 3×3 clue classes passed.');
for(const n of [5,6,7,10,15]){
  const history=[],advancedCounts=[],jointCounts=[];
  for(let i=0;i<8;i++){
    const p=generate(n,history),m=model(p.rowClues,p.colClues),state=blank(m);
    assert.equal(p.level,3);
    assert.equal(p.advancedSteps,p.steps.filter(step=>step.level===3).length);
    assert(p.advancedSteps>=minimumAdvancedSteps(n));
    assert.equal(p.jointSteps,p.steps.filter(step=>step.kind==='joint').length);
    assert(p.jointSteps>0);
    advancedCounts.push(p.advancedSteps);
    jointCounts.push(p.jointSteps);
    assert(valid(m,p.answer));
    assert.equal(exact(m).answers.length,1);
    assert.deepEqual(trace(m).state,p.answer);
    assert(!history.includes(p.signature));
    assert.equal(signature(n,p.answer),p.signature);
    for(const s of p.steps){
      const suggestion=hint(m,state);
      assert.deepEqual(suggestion.changes,s.changes);
      if(s.kind==='joint'){
        assert.equal(suggestion.kind,'joint');
        assert.equal(hint(m,state,['行']),null);
        assert.equal(hint(m,state,['列']),null);
        for(let j=0;j<s.changes.length;j++){
          const [id,v]=s.changes[j],opposite=state.slice(),correct=state.slice();
          opposite[id]=1-v;correct[id]=v;
          assert(checkSearchCertificate(m,opposite,null,suggestion.refutations[j]));
          assert(!checkSearchCertificate(m,correct,null,suggestion.refutations[j]));
        }
      }
      for(const [id,v] of s.changes)state[id]=v;
    }
    const assisted=blank(m);
    const autoLog=applyAuto(m,assisted,['行','列'],true);
    assert(!autoLog.conflict);
    assert(!autoLog.solved);
    assert(!valid(m,assisted));
    assert(autoLog.steps.every(step=>step.kind!=='joint'));
    assert.equal(hint(m,assisted).kind,'joint');
    let assistanceResult=autoLog;
    while(!assistanceResult.solved){
      const next=hint(m,assisted);
      assert.equal(next.kind,'joint');
      for(const [id,v] of next.changes)assisted[id]=v;
      assistanceResult=applyAuto(m,assisted,['行','列'],true);
      assert(!assistanceResult.conflict);
    }
    assert.deepEqual(assisted,p.answer);
    history.push(p.signature);
  }
  console.log(n+'×'+n+': upper-only generation, unique solution, history, hints, auto assist passed. Advanced steps: '+Math.min(...advancedCounts)+'–'+Math.max(...advancedCounts)+', joint steps: '+Math.min(...jointCounts)+'–'+Math.max(...jointCounts));
}
