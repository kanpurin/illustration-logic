import {lineExists,checkLine} from './line-check.mjs';
import {IllustrationLogic as verified} from './verified.mjs';
import {proposeJoint,jointRefutation} from './joint.mjs';
import {explainLine} from './techniques.mjs';
// -1 = 未確定, 0 = 白, 1 = 黒
export const blank = m => Array(m.rows*m.cols).fill(-1);
export function runs(line) {
  const result = [];
  let count = 0;
  for (const cell of [...line, 0]) {
    if (cell === 1) count++;
    else if (count) { result.push(count); count = 0; }
  }
  return result;
}
export function model(rowClues, colClues) {
  const rows = rowClues.length, cols = colClues.length;
  if (!rows || !cols || rows > 25 || cols > 25) throw Error('盤面は1〜25マスです。');
  const lines = [
    ...rowClues.map((clue,r) => ({clue, axis:'行', index:r, ids:Array.from({length:cols},(_,c)=>r*cols+c)})),
    ...colClues.map((clue,c) => ({clue, axis:'列', index:c, ids:Array.from({length:rows},(_,r)=>r*cols+c)}))
  ];
  for (const {clue,ids} of lines) {
    if (!Array.isArray(clue) || clue.some(n=>!Number.isInteger(n)||n<1) ||
      clue.reduce((a,b)=>a+b,0)+Math.max(0,clue.length-1)>ids.length) throw Error('数字が盤面に収まりません。');
  }
  return {rows,cols,rowClues,colClues,lines};
}
export function fromImage(rows,cols,image) {
  return model(
    Array.from({length:rows},(_,r)=>runs(image.slice(r*cols,(r+1)*cols))),
    Array.from({length:cols},(_,c)=>runs(Array.from({length:rows},(_,r)=>image[r*cols+c])))
  );
}
// Enumerate only legal block starts, pruning against known squares as we go.
export function candidates(clue, marks) {
  const result = [], n = marks.length, line = Array(n).fill(0);
  const minimum = Array(clue.length+1).fill(0);
  for (let i=clue.length-1;i>=0;i--) minimum[i]=minimum[i+1]+clue[i]+(i+1<clue.length?1:0);
  const fits = (a,b,value) => {
    for(let i=a;i<b;i++) if(marks[i]!==-1 && marks[i]!==value) return false;
    return true;
  };
  function visit(k, pos) {
    if(k===clue.length) {
      if(fits(pos,n,0)) result.push(line.slice());
      return;
    }
    for(let start=pos;start<=n-minimum[k];start++){
      if(!fits(pos,start,0)) break;
      const end=start+clue[k], next=end+(k+1<clue.length?1:0);
      if(!fits(start,end,1)||!fits(end,next,0)) continue;
      line.fill(1,start,end);
      visit(k+1,next);
      line.fill(0,start,end);
    }
  }
  visit(0,0);
  return result;
}
export function valid(m,state) {
  const lines=m.lines.map(l=>l.ids.map(i=>state[i]===1));
  if(!m.lines.every((l,j)=>JSON.stringify(runs(lines[j].map(Number)))===JSON.stringify(l.clue)))return false;
  return verified.answerFlat(m.lines.map(l=>l.clue),lines);
}
export function conflictingLines(m,state){
  return m.lines.flatMap((line,index)=>
    lineExists(line.clue,line.ids.map(id=>state[id]))?[]:[index]);
}
function analyze(line,state,values) {
  const marks=line.ids.map(i=>state[i]);
  if(!values.length&&lineExists(line.clue,marks))return null;
  const possibilities=values.length?candidates(line.clue,marks):[];
  if(!possibilities.length) {
    if(lineExists(line.clue,marks)||!verified.conflictFast(line.clue,marks.map(v=>v+1)))throw Error('矛盾の検査に失敗しました。');
    return {conflict:true,axis:line.axis,index:line.index};
  }
  const changes=[];
  for(let j=0;j<marks.length;j++){
    if(marks[j]===-1 && values.includes(possibilities[0][j]) && possibilities.every(p=>p[j]===possibilities[0][j])) changes.push([line.ids[j],possibilities[0][j]]);
  }
  if(!changes.length) return null;
  const length=line.clue.reduce((a,b)=>a+b,0)+Math.max(0,line.clue.length-1);
  const fixed=marks.filter(v=>v===1).length;
  const total=line.clue.reduce((a,b)=>a+b,0);
  let name='配置の絞り込み', level=3;
  if(length===marks.length){name='ぴったり入る配置';level=1;}
  else if(fixed===total){name='残りの白マス';level=1;}
  else if(marks.every(v=>v===-1)){name='重なり部分';level=2;}
  else if(possibilities.length===1){name='確定したブロック';level=2;}
  const target=changes.map(([id,v])=>`${line.ids.indexOf(id)+1}番目を${v?'黒':'白'}`).join('、');
  return {name,level,axis:line.axis,index:line.index,changes,scope:line.ids,
    text:`${line.index+1}${line.axis}目（${line.clue.join(' ')||'0'}）には現在${possibilities.length}通りの配置があります。${target}にすると全候補と一致します。`,
    cases:possibilities.slice(0,12).map(p=>p.map(v=>v?'■':'×').join(' ')),
    count:possibilities.length};
}
function completedBlackRuns(line,state){
  const actual=runs(line.ids.map(id=>state[id]));
  return actual.length===line.clue.length&&actual.every((length,i)=>length===line.clue[i]);
}
function proposeHint(m,state,axes,autoCross=false) {
  const steps=[];
  for(const line of m.lines){
    const values=axes.includes(line.axis)?[0,1]:autoCross&&completedBlackRuns(line,state)?[0]:[];
    const step=analyze(line,state,values);
    if(step?.conflict) return step;
    if(step) steps.push(step);
  }
  return steps.sort((a,b)=>a.level-b.level||b.changes.length-a.changes.length)[0]||null;
}
function proposeLogicalHint(m,state,axes,autoCross=false){
  const step=proposeHint(m,state,axes,autoCross);
  if(step||!axes.includes('行')||!axes.includes('列'))return step;
  return proposeJoint(m,state,candidates);
}
function verifiedLineHint(m,state,axes,autoCross=false,explain=true){
  const step=proposeHint(m,state,axes,autoCross);
  if(!step||step.conflict)return step;
  const line=m.lines.find(l=>l.axis===step.axis&&l.index===step.index);
  const marks=line.ids.map(i=>state[i]),changes=step.changes.map(([i,v])=>[line.ids.indexOf(i),v]);
  if(!checkLine(line.clue,marks,changes)||
    !verified.checkChangesFast(line.clue,marks.map(v=>v+1),changes.map(c=>c[0]),changes.map(c=>Boolean(c[1])))){
    throw Error('推論の検査に失敗しました。');
  }
  if(explain)Object.assign(step,explainLine(line,marks,candidates(line.clue,marks),step.changes));
  return step;
}
export function hint(m,state,axes=['行','列'],autoCross=false) {
  const step=verifiedLineHint(m,state,axes,autoCross);
  if(step||!axes.includes('行')||!axes.includes('列'))return step;
  const joint=proposeJoint(m,state,candidates);
  if(!joint)return null;
  joint.refutations=joint.changes.map(([id,v])=>{
    const cert=jointRefutation(m,state,joint,id,v);
    const opposite=state.slice();opposite[id]=1-v;
    if(!checkSearchCertificate(m,opposite,null,cert))throw Error('組合せ推論の証明書が受理されませんでした。');
    return cert;
  });
  return joint;
}
function traceWith(m,initial,axes,findStep) {
  const state=initial.slice(),steps=[];
  let level=1,score=0,previous=1;
  for(;;){
    const step=findStep(m,state,axes);
    if(step?.conflict) return {state,steps,level,score,conflict:true,conflictLine:step.axis==='行'?step.index:m.rows+step.index,solved:false};
    if(!step) break;
    for(const [id,v] of step.changes) state[id]=v;
    steps.push(step);
    level=Math.max(level,step.level);
    score+=step.level*step.changes.length+(step.level>previous?2:0);
    previous=step.level;
  }
  return {state,steps,level,score,conflict:false,solved:state.every(v=>v!==-1)&&valid(m,state)};
}
export function trace(m,initial=blank(m),axes=['行','列']) {
  return traceWith(m,initial,axes,hint);
}
function certificateSteps(m,steps,tail){
  for(const step of [...steps].reverse()){
    if(step.kind==='joint'){
      for(let i=step.changes.length-1;i>=0;i--){
        const [id,v]=step.changes[i],refutation=step.refutations[i];
        tail={ctor:'split',square:BigInt(id),whiteBranch:v===0?tail:refutation,blackBranch:v===1?tail:refutation};
      }
      continue;
    }
    const line=step.axis==='行'?step.index:m.rows+step.index;
    for(const [id,value] of [...step.changes].reverse()){
      tail={ctor:'force',line:BigInt(line),position:BigInt(m.lines[line].ids.indexOf(id)),isBlack:value===1,next:tail};
    }
  }
  return tail;
}
export function checkSearchCertificate(m,initial,answer,cert){
  const fixedIds=[],fixedValues=[];
  initial.forEach((value,id)=>{if(value!==-1){fixedIds.push(id);fixedValues.push(value===1)}});
  return verified.certificateFlat(m.lines.map(l=>l.ids),m.lines.map(l=>l.clue),m.rows*m.cols,
    answer?answer.map(Boolean):null,fixedIds,fixedValues,cert);
}
function checkComplete(m,state){
  return state.every(v=>v!==-1)&&valid(m,state)&&verified.answerPlacementFlat(m.lines.map(l=>l.ids),m.lines.map(l=>l.clue),state.map(Boolean));
}
function referenceStep(m,state){
  const line=m.lines.findIndex(l=>verified.conflictFast(l.clue,l.ids.map(i=>state[i]+1)));
  return {state,steps:[],conflict:line!==-1,conflictLine:line,solved:line===-1&&checkComplete(m,state)};
}
function certifiedExact(m,initial,fast){
  const answers=[];
  function search(state){
    if(answers.length===2) return null;
    const result=fast?trace(m,state):referenceStep(m,state);
    if(result.conflict)return certificateSteps(m,result.steps,{ctor:'conflict',line:BigInt(result.conflictLine)});
    if(result.solved){
      if(!checkComplete(m,result.state))throw Error('解答の検査に失敗しました。');
      answers.push(result.state);
      return certificateSteps(m,result.steps,{ctor:'answer'});
    }
    let id=result.state.indexOf(-1);
    if(fast){
      let best=null;
      for(const l of m.lines){
        if(l.ids.every(i=>result.state[i]!==-1)) continue;
        const options=candidates(l.clue,l.ids.map(i=>result.state[i]));
        if(!best||options.length<best.options.length) best={l,options};
      }
      id=best.l.ids.find(i=>result.state[i]===-1);
    }
    if(id<0)throw Error('完全割当ての検査に失敗しました。');
    const white=result.state.slice(),black=result.state.slice();
    white[id]=0;black[id]=1;
    const whiteBranch=search(white);
    if(answers.length===2)return null;
    const blackBranch=search(black);
    if(answers.length===2)return null;
    return certificateSteps(m,result.steps,{ctor:'split',square:BigInt(id),whiteBranch,blackBranch});
  }
  const cert=search(initial);
  if(answers.length<2&&!checkSearchCertificate(m,initial,answers[0],cert))throw Error('探索証明書の検査に失敗しました。');
  if(answers.length===2&&!verified.multipleFlat(m.lines.map(l=>l.ids),m.lines.map(l=>l.clue),m.rows*m.cols,answers[0].map(Boolean),answers[1].map(Boolean)))throw Error('複数解の検査に失敗しました。');
  return {answers};
}
export function exact(m,initial=blank(m)){
  try{return certifiedExact(m,initial,true)}
  catch{return certifiedExact(m,initial,false)}
}
export function applyAuto(m,state,axes,autoCross=false){
  if(!axes.length&&!autoCross) return {conflict:false,steps:[]};
  const result=traceWith(m,state,axes,(model,marks,allowedAxes)=>verifiedLineHint(model,marks,allowedAxes,autoCross,false));
  if(!result.conflict) result.state.forEach((v,i)=>state[i]=v);
  return result;
}
export function signature(n,image){
  const variants=[];
  for(let t=0;t<8;t++){
    const result=[];
    for(let r=0;r<n;r++)for(let c=0;c<n;c++){
      let y=r,x=c;
      if(t&1) [y,x]=[x,y];
      if(t&2)y=n-1-y;
      if(t&4)x=n-1-x;
      result.push(image[y*n+x]);
    }
    variants.push(result.join(''));
  }
  return variants.sort()[0];
}
// Original pixel illustrations. A larger board uses the same silhouette
// at its own resolution. The logical condition is checked for every image.
const illustrations=[
  ['01010','11111','11111','01110','00100'], // heart
  ['00100','01110','11111','00100','00100'], // tree
  ['00100','01100','01110','00000','11111'], // sailboat
  ['10001','11011','11111','01110','00100'], // cat
  ['00100','01110','11111','01110','00100'], // gem
  ['11111','10001','10101','10001','11111'], // frame
  ['00100','01010','10101','01010','00100'], // flower
  ['10001','01010','00100','01010','10001']  // cross
];
function illustration(n){
  const drawing=illustrations[Math.floor(Math.random()*illustrations.length)];
  return Array.from({length:n*n},(_,i)=>Number(drawing[Math.floor(Math.floor(i/n)*5/n)][Math.floor((i%n)*5/n)]));
}
export function minimumAdvancedSteps(n){
  return Math.max(3,Math.floor(n*n/8));
}
export function generate(n,history=[]){
  if(!Number.isInteger(n)||n<5||n>15) throw Error('対応していないサイズです。');
  const minimum=minimumAdvancedSteps(n);
  const sampleSize=n>=15?192:n>=10?384:512;
  const attemptLimit=n>=15?2200:8000;
  let best=null;
  // Rank many proposals cheaply. Only the selected puzzle is then accepted
  // through the verified deduction trace and complete search certificate.
  for(let attempt=0;attempt<attemptLimit&&(attempt<sampleSize||!best);attempt++){
    const density=.35+Math.random()*.35;
    const image=attempt<illustrations.length
      ?illustration(n):Array.from({length:n*n},()=>Math.random()<density?1:0);
    const key=signature(n,image);
    if(history.some(s=>typeof s==='string'&&s.length===key.length&&[...s].filter((v,i)=>v!==key[i]).length<=2)) continue;
    const m=fromImage(n,n,image),log=traceWith(m,blank(m),['行','列'],proposeLogicalHint);
    if(!log.solved||log.level!==3||log.state.some((v,i)=>v!==image[i])) continue;
    const advancedSteps=log.steps.filter(step=>step.level===3).length;
    const jointSteps=log.steps.filter(step=>step.kind==='joint').length;
    const edgeSteps=log.steps.filter(step=>step.rule==='edge').length;
    if(!jointSteps||advancedSteps<minimum)continue;
    const rank=edgeSteps*(n*n+1)**3+jointSteps*(n*n+1)**2+advancedSteps*(n*n+1)+log.steps.length;
    if(!best||rank>best.rank||(rank===best.rank&&log.score>best.score)){
      best={m,image,key,rank,advancedSteps,score:log.score};
    }
  }
  if(!best)throw Error('上級問題の生成に失敗しました。');
  const {m,image,key}=best,log=trace(m);
  const advancedSteps=log.steps.filter(step=>step.level===3).length;
  const jointSteps=log.steps.filter(step=>step.kind==='joint').length;
  const edgeSteps=log.steps.filter(step=>step.rule==='edge').length;
  if(!log.solved||log.level!==3||!jointSteps||advancedSteps<minimum||log.state.some((v,i)=>v!==image[i])||
    !checkComplete(m,image)||!checkSearchCertificate(m,blank(m),image,certificateSteps(m,log.steps,{ctor:'answer'}))){
    throw Error('生成盤面の検査に失敗しました。');
  }
  return {n,rowClues:m.rowClues,colClues:m.colClues,signature:key,...log,steps:displaySteps(log.steps),advancedSteps,jointSteps,edgeSteps,answer:image};
}
export function displaySteps(steps){
  return steps.map(({refutations,...step})=>step);
}
