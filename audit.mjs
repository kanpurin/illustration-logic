import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {blank,candidates,exact,fromImage,generate,hint,model,runs,signature,trace,valid,applyAuto,checkSearchCertificate,minimumAdvancedSteps,conflictingLines,minimumTechniqueVariety,minimumRequiredKinds,techniqueProfile,techniqueDependence} from './engine.mjs';
import {lineExists,checkLine} from './line-check.mjs';
import {IllustrationLogic as verified} from './verified.mjs';
import {explainLine} from './techniques.mjs';
const manifest=JSON.parse(readFileSync(new URL('./manifest.webmanifest',import.meta.url),'utf8'));
assert.equal(manifest.id,'/illustration-logic/');
assert.equal(manifest.start_url,'./');
assert.equal(manifest.scope,'./');
assert.equal(manifest.display,'standalone');
assert(manifest.icons.some(icon=>icon.sizes==='192x192'&&icon.purpose==='any'));
assert(manifest.icons.some(icon=>icon.sizes==='512x512'&&icon.purpose==='any'));
assert(manifest.icons.some(icon=>icon.sizes==='512x512'&&icon.purpose==='maskable'));
for(const icon of [...manifest.icons,{src:'./icons/apple-touch-icon.png',sizes:'180x180'},{src:'./icons/favicon-32.png',sizes:'32x32'}]){
  const bytes=readFileSync(new URL(icon.src,import.meta.url));
  assert(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));
  const [w,h]=icon.sizes.split('x').map(Number);
  assert.equal(bytes.readUInt32BE(16),w);
  assert.equal(bytes.readUInt32BE(20),h);
  assert.equal(bytes[25],2); // opaque RGB, including the Apple touch icon
}
for(const page of ['index.html','solver.html']){
  const html=readFileSync(new URL('./'+page,import.meta.url),'utf8');
  assert.match(html,/<link rel="manifest" href=".\/manifest\.webmanifest">/);
  assert.match(html,/<link rel="apple-touch-icon" sizes="180x180" href=".\/icons\/apple-touch-icon\.png">/);
}
console.log('Home-screen icons: manifest, PNG sizes and HTML links passed.');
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
const namedFixtures=[
  ['0の行・列',[],[-1,0,0]],
  ['ぴったり入る配置',[1,1],[-1,0,-1]],
  ['残りの白マス',[1],[0,1,0,-1,-1]],
  ['重なり',[4],[-1,-1,-1,-1,-1,-1]],
  ['完成ブロックの両端',[1,2],[1,-1,-1,-1,-1]],
  ['短い区間の×',[3],[-1,1,1,-1,-1,0,0,-1]],
  ['端・×から伸ばす',[1,2,1],[1,0,1,-1,-1,0,-1,-1,-1]],
  ['黒マスの連結',[3],[1,-1,1,-1]],
  ['黒マスの分離',[4,3],[-1,-1,1,1,1,-1,1,-1,-1]],
  ['数字と黒マスの対応',[3,3,1],[-1,1,-1,-1,0,-1,1,-1,0,1]],
  ['黒マスによる配置範囲の制限',[1,1,2],[1,-1,-1,-1,1,-1,-1]],
  ['×で区切られた区間の確定',[1,4],[-1,-1,0,-1,1,0,-1,-1,-1,-1]],
  ['届かないマス',[1,4],[-1,-1,0,-1,1,0,-1,-1,-1,-1]],
];
for(const [name,clue,marks] of namedFixtures){
  const options=candidates(clue,marks);
  const forced=marks.flatMap((v,i)=>v===-1&&options.every(p=>p[i]===options[0][i])?[[i,options[0][i]]]:[]);
  const line={clue,ids:marks.map((_,i)=>i),axis:'行',index:0};
  const explanation=explainLine(line,marks,options,forced);
  assert(explanation.techniques.some(rule=>rule.name===name),name);
  assert.deepEqual(explanation.techniques.flatMap(rule=>rule.changes).map(key).sort(),forced.map(key).sort());
  for(const rule of explanation.techniques)assert(checkLine(clue,marks,rule.changes));
}
console.log('Named nonogram techniques: 13 witnesses passed.');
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
const edgeImage=[...'0010101011110010101110000'].map(Number);
const edgeModel=fromImage(5,5,edgeImage),edgeTrace=trace(edgeModel);
const edgeStep=edgeTrace.steps.find(step=>step.rule==='edge');
assert(edgeStep,'edge-neighbor technique must find a deduction');
assert.equal(edgeStep.corners.length,6);
assert.equal(edgeStep.lines.length,5);
assert(edgeStep.changes.every(([i,v])=>edgeImage[i]===v));
console.log('Complete search and deduction: all 3×3 clue classes passed.');
for(const n of [5,6,7,10,15]){
  const history=[],advancedCounts=[],jointCounts=[],varieties=[],minimumKinds=[];
  for(let i=0;i<8;i++){
    const p=generate(n,history),m=model(p.rowClues,p.colClues),state=blank(m);
    assert.equal(p.level,3);
    assert.equal(p.advancedSteps,p.steps.filter(step=>step.level===3).length);
    assert(p.advancedSteps>=minimumAdvancedSteps(n));
    assert.equal(p.jointSteps,p.steps.filter(step=>step.kind==='joint').length);
    assert(p.jointSteps>0);
    assert.equal(p.edgeSteps,p.steps.filter(step=>step.rule==='edge').length);
    assert(p.namedOnly);
    assert(p.minimumKinds>=minimumRequiredKinds(n));
    assert(p.techniquesUsed.length>=minimumTechniqueVariety(n));
    assert.deepEqual(techniqueProfile(m,p.steps),p.techniquesUsed);
    assert(!p.steps.some(step=>step.techniques?.some(t=>t.name==='配置候補の絞り込み')));
    if(i===0){
      const dependence=techniqueDependence(m,p.techniquesUsed);
      assert.equal(dependence.minimumKinds,p.minimumKinds);
      assert(dependence.namedOnly);
      assert.deepEqual(dependence.required,p.requiredTechniques);
    }
    advancedCounts.push(p.advancedSteps);
    jointCounts.push(p.jointSteps);
    varieties.push(p.techniquesUsed.length);
    minimumKinds.push(p.minimumKinds);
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
      }else{
        assert(s.techniques.length>0);
        assert.deepEqual(s.techniques.flatMap(rule=>rule.changes).map(key).sort(),s.changes.map(key).sort());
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
  console.log(n+'×'+n+': upper-only generation, unique solution, history, hints, auto assist passed. Named variety: '+Math.min(...varieties)+'–'+Math.max(...varieties)+', required kinds: '+Math.min(...minimumKinds)+'–'+Math.max(...minimumKinds)+', advanced steps: '+Math.min(...advancedCounts)+'–'+Math.max(...advancedCounts)+', joint steps: '+Math.min(...jointCounts)+'–'+Math.max(...jointCounts));
}
