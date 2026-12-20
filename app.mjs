import {runPuzzleJob} from './jobs.mjs';
import {model,blank,valid,hint,applyAuto,conflictingLines} from './engine.mjs';
const root=document.querySelector('#app'),solver=location.pathname.endsWith('solver.html'),$=id=>document.getElementById(id);
root.innerHTML=`<header><span class="brand">◇</span><h1>イラストロジック${solver?' ソルバー':''}</h1><span id="difficulty" class="badge">準備中</span></header>
<p class="intro">縦と横の数字を手がかりに、マスを塗ってイラストを完成させましょう。</p>
<p id="difficultyMeta" class="difficulty-meta" hidden></p>
${solver?'<form id="form"><label for="input">盤面を入力</label><p>上段に行の数字、空行の下に列の数字を1行ずつ入力してください。数字は空白で区切り、数字がない行・列は 0 と入力します。</p><textarea id="input">1\n3\n5\n3\n1\n\n1\n3\n5\n3\n1</textarea><div class="actions"><button class="primary">解く</button><button type="button" id="cancel">中止</button></div></form><p id="solverStatus" role="status"></p>':''}
<div class="toolbar"><span id="remaining"></span>${solver?'':'<select id="size" aria-label="盤面サイズ"><option value="5">5 × 5</option><option value="6" selected>6 × 6</option><option value="7">7 × 7</option><option value="10">10 × 10</option><option value="15">15 × 15</option></select>'}<button id="undo" disabled>Undo</button><button id="redo" disabled>Redo</button><button id="reset">リセット</button></div>
<div id="board" aria-label="盤面"></div><p id="status" role="status"></p>
<div class="mode" aria-label="入力モード"><button id="fillMode" aria-pressed="true">■ 黒</button><button id="crossMode" aria-pressed="false">× 白</button><button id="eraseMode" aria-pressed="false">消去</button></div>
<div class="actions"><button id="hint" aria-expanded="false" aria-controls="hintPanel">ヒント</button><button id="new" class="primary">${solver?'解答を表示':'新しい問題'}</button></div>
<label class="option"><input type="checkbox" id="autoCross" checked>完成した行・列を×で埋める</label>
<label class="option"><input type="checkbox" id="auto">行の数字から確定するマスを自動補助</label>
<label class="option"><input type="checkbox" id="autoColumn">列の数字から確定するマスを自動補助</label>
<section id="hintPanel" hidden><p id="hintText"></p><ol id="hintCases" class="hint-cases" hidden></ol><button id="apply">反映する</button> <button id="closeHint">閉じる</button></section>
<details><summary>ルール・操作方法</summary><p>数字は連続して黒く塗るマスの数です。複数の数字は順番通りに並び、黒のまとまりの間には白マスが1つ以上必要です。0 はすべて白です。</p><p>マスをタップして黒、ダブルタップまたは右クリックで×。ドラッグで連続入力。ダブルタップの2回目を押したままなぞると×を連続入力できます。黒・白・消去モードも選択できます。</p><p>数字との矛盾が1.5秒以上続いた行・列を赤く表示し、解消すると元に戻ります。</p><p>行・列の黒マスのまとまりが数字と完全に一致すると、残りを自動的に×で埋めます。行・列の自動補助は単独の行・列から確定したマスを反映し、組合せ推論が必要な局面では止まります。ヒントで組合せ推論を確認できます。Undo で操作前に戻し、Redo で取り消した操作をやり直せます。</p></details>
<details><summary>定石解法</summary><dl class="technique-guide">
<dt>ぴったり入る配置・0の行列</dt><dd>数字と区切りを合わせて全長に一致する場合は配置が一通り。数字が0なら全部白です。</dd>
<dt>重なり</dt><dd>各ブロックを可能な限り両端へ寄せ、共通して覆う部分を黒にします。</dd>
<dt>端・×から伸ばす</dt><dd>黒いまとまりが盤面の端や×に接していれば、必要な長さまで伸ばせます。</dd>
<dt>完成ブロックの両端</dt><dd>まとまりが完成していれば、その直前・直後は白になります。</dd>
<dt>黒マスの連結・分離</dt><dd>2つのまとまりが同じ数字なら間を黒にし、別の数字で間が1マスなら×にします。</dd>
<dt>数字との対応・区間の確定</dt><dd>黒マスがどの数字に属するかを判断し、×で分けられた区間の配置を絞ります。</dd>
<dt>黒マスによる配置範囲の制限</dt><dd>既知の黒マスと数字の順序で、他のブロックも置き場所が限られます。</dd>
<dt>短い区間・届かないマス</dt><dd>どのブロックも入らない場所は白です。</dd>
<dt>行・列の組合せ</dt><dd>2行・2列の交差マスを比較し、一致する配置を探します。</dd>
<dt>盤端の隣接ライン推論</dt><dd>端と隣のラインを3本の交差ラインに照らし合わせ、両立する配置だけを残します。</dd>
<dt>定石制限テスト</dt><dd>基本ルールに加えて、使える追加定石を少数に制限して解き直します。必要種類数は、このテストで解ける最小種類数の下限です。</dd>
</dl></details>
<details id="proof"><summary>論理的な推論ログ</summary><ol id="proofList"></ol></details>
<footer><a href="./${solver?'index':'solver'}.html">${solver?'ゲームに戻る':'盤面を入力して解く'}</a> · <a href="https://github.com/kanpurin/illustration-logic">GitHub</a> · <a href="./LICENSE">Apache-2.0</a></footer>`;
let m,state=[],undo=[],redo=[],current=null,mode=1,worker=null,fallbackTimer=null,fallbackMode=false,ready=null,waiting=false,serial=0,drag=null,lastTap=null,answer=null,conflictLine=null;
let autoCrosses=new Set(),conflictTimer=null;
const conflictStarted=new Map(),conflictDelay=1500;
let past=[];try{past=JSON.parse(localStorage.getItem('illustration-logic-history')||'[]');if(!Array.isArray(past))past=[];}catch{}
const labels=['','初級','中級','上級'];
function clearConflictTiming(){
 if(conflictTimer!==null)clearTimeout(conflictTimer);
 conflictTimer=null;conflictStarted.clear();
}
function persistentConflicts(actual){
 const now=performance.now(),visible=new Set();
 for(const line of conflictStarted.keys())if(!actual.has(line))conflictStarted.delete(line);
 let next=Infinity;
 for(const line of actual){
   if(!conflictStarted.has(line))conflictStarted.set(line,now);
   const remaining=conflictDelay-(now-conflictStarted.get(line));
   if(remaining<=0)visible.add(line);
   else next=Math.min(next,remaining);
 }
 if(conflictTimer!==null)clearTimeout(conflictTimer);
 conflictTimer=Number.isFinite(next)?setTimeout(()=>{conflictTimer=null;render()},Math.ceil(next)):null;
 return visible;
}
function render(){
 if(!m)return;
 const marks=drag?state.map((v,i)=>autoCrosses.has(i)?-1:v):state;
 const directConflicts=conflictingLines(m,marks);
 const actual=new Set(directConflicts);
 if(!drag&&conflictLine!==null)actual.add(conflictLine);
 const conflicts=persistentConflicts(actual);
 const visibleDirect=directConflicts.filter(line=>conflicts.has(line));
 const describeLine=i=>m.lines[i].index+1+m.lines[i].axis+'目';
 const scale=40,clueScale=24,pad=8;
 const left=Math.max(1,...m.rowClues.map(a=>a.length))*clueScale+pad;
 const top=Math.max(1,...m.colClues.map(a=>a.length))*clueScale+pad;
 const w=left+m.cols*scale+pad,h=top+m.rows*scale+pad,parts=[];
 for(let r=0;r<m.rows;r++){
   const clue=m.rowClues[r].length?m.rowClues[r]:[0];
   const bad=conflicts.has(r);
   const active=current?.lines?.includes(r)||current?.axis==='行'&&current.index===r;
   parts.push(`<rect data-row-clue="${r}" class="clue-bg ${active?'active-clue':''} ${bad?'conflict-clue':''}" x="${pad}" y="${top+r*scale}" width="${left-pad}" height="${scale}"/>`);
   clue.forEach((v,j)=>parts.push(`<text class="number ${bad?'conflict-number':''}" x="${left-(clue.length-j-.5)*clueScale}" y="${top+(r+.5)*scale}">${v}</text>`));
 }
 for(let c=0;c<m.cols;c++){
   const clue=m.colClues[c].length?m.colClues[c]:[0];
   const bad=conflicts.has(m.rows+c);
   const active=current?.lines?.includes(m.rows+c)||current?.axis==='列'&&current.index===c;
   parts.push(`<rect data-col-clue="${c}" class="clue-bg ${active?'active-clue':''} ${bad?'conflict-clue':''}" x="${left+c*scale}" y="${pad}" width="${scale}" height="${top-pad}"/>`);
   clue.forEach((v,j)=>parts.push(`<text class="number ${bad?'conflict-number':''}" x="${left+(c+.5)*scale}" y="${top-(clue.length-j-.5)*clueScale}">${v}</text>`));
 }
 for(let r=0;r<m.rows;r++)for(let c=0;c<m.cols;c++){
   const id=r*m.cols+c,x=left+c*scale,y=top+r*scale,v=state[id];
   const cls=current?.changes.some(a=>a[0]===id)?'target':current?.scope.includes(id)?'premise':'';
   const bad=conflicts.has(r)||conflicts.has(m.rows+c);
   const corner=current?.corners?.includes(id)?'joint-corner':'';
   parts.push(`<g data-cell="${id}" class="square ${cls} ${corner} ${bad?'conflict-cell':''}" tabindex="0" role="button" aria-label="${r+1}行${c+1}列 ${v===1?'黒':v===0?'白':'未確定'}"><rect class="tile ${v===1?'filled':''}" x="${x}" y="${y}" width="${scale}" height="${scale}"/>${v===0?`<path class="cross" d="M${x+13} ${y+13}l14 14m0 -14l-14 14"/>`:''}</g>`);
 }
 for(let r=0;r<=m.rows;r++)if(r%5===0||r===m.rows)parts.push(`<path class="major" d="M${left} ${top+r*scale}h${m.cols*scale}"/>`);
 for(let c=0;c<=m.cols;c++)if(c%5===0||c===m.cols)parts.push(`<path class="major" d="M${left+c*scale} ${top}v${m.rows*scale}"/>`);
 $('board').innerHTML=`<svg viewBox="0 0 ${w} ${h}" aria-label="イラストロジック盤面">${parts.join('')}</svg>`;
 const total=m.rowClues.flat().reduce((a,b)=>a+b,0),count=state.filter(v=>v===1).length;
 const done=valid(m,state);
 $('remaining').textContent='黒マス '+count+' / '+total;
 $('status').classList.toggle('conflict-status',conflicts.size>0);
 $('status').textContent=visibleDirect.length?'矛盾：'+visibleDirect.map(describeLine).join('、'):
   conflicts.size?'自動補助の推論で'+describeLine(conflictLine)+'に矛盾が生じます。':
   done?'クリア！ おめでとうございます。':'タップで黒、ダブルタップで×';
 $('undo').disabled=!!drag||!undo.length;$('redo').disabled=!!drag||!redo.length;$('hint').disabled=done;
}
function close(){current=null;$('hintPanel').hidden=true;$('hint').setAttribute('aria-expanded','false')}
function auto(){
 if(!m)return;
 for(const id of autoCrosses)state[id]=-1;
 autoCrosses.clear();
 const axes=[];if($('auto').checked)axes.push('行');if($('autoColumn').checked)axes.push('列');
 const result=applyAuto(m,state,axes,$('autoCross').checked);
 if(!result.conflict)for(const step of result.steps||[]){
   if(!axes.includes(step.axis))for(const [id,v] of step.changes)if(v===0)autoCrosses.add(id);
 }
 conflictLine=result.conflict?result.conflictLine:null;
}
function writeCell(id,value){autoCrosses.delete(id);state[id]=value}
function snapshot(){return {state:state.slice(),autoCrosses:new Set(autoCrosses),conflictLine}}
function save(){undo.push(snapshot());redo=[];lastTap=null;close();}
function finish(){auto();render();}
function setMode(v){mode=v;lastTap=null;for(const [id,value] of Object.entries({fillMode:1,crossMode:0,eraseMode:-1}))$(id).setAttribute('aria-pressed',v===value)}
$('fillMode').onclick=()=>setMode(1);$('crossMode').onclick=()=>setMode(0);$('eraseMode').onclick=()=>setMode(-1);
function cellAt(x,y){return document.elementFromPoint(x,y)?.closest('[data-cell]')?.dataset.cell}
$('board').addEventListener('pointerdown',e=>{
 if(!m||e.button!==0||drag)return;
 const i=cellAt(e.clientX,e.clientY);if(i==null)return;e.preventDefault();const id=+i;
 const doubleTap=mode===1&&lastTap&&lastTap.i===id&&performance.now()-lastTap.time<320;
 const before=doubleTap?lastTap.before:state.slice();
 const beforeAutoCrosses=doubleTap?lastTap.beforeAutoCrosses:new Set(autoCrosses);
 if(doubleTap){
   state=before.slice();autoCrosses=new Set(beforeAutoCrosses);lastTap=null;close();
 }else save();
 const selected=doubleTap?0:mode;
 const value=state[id]===selected?-1:selected;
 drag={id:e.pointerId,seen:new Set([id]),value,start:id,before,beforeAutoCrosses,moved:false,doubleTap};
 $('board').setPointerCapture(e.pointerId);writeCell(id,value);render();
});
$('board').addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;const i=cellAt(e.clientX,e.clientY);
 if(i==null||drag.seen.has(+i))return;
 drag.seen.add(+i);drag.moved=true;writeCell(+i,drag.value);render();
});
function end(e){if(!drag||drag.id!==e.pointerId)return;lastTap=!drag.doubleTap&&!drag.moved&&e.type==='pointerup'?{i:drag.start,time:performance.now(),before:drag.before,beforeAutoCrosses:drag.beforeAutoCrosses}:null;drag=null;finish();}
$('board').addEventListener('pointerup',end);$('board').addEventListener('pointercancel',end);
$('board').addEventListener('contextmenu',e=>{e.preventDefault();const i=e.target.closest('[data-cell]')?.dataset.cell;if(i==null)return;save();writeCell(+i,state[i]===0?-1:0);finish();});
$('board').addEventListener('keydown',e=>{
 if(!['Enter',' ','Delete','Backspace'].includes(e.key))return;
 const i=e.target.closest('[data-cell]')?.dataset.cell;if(i==null)return;e.preventDefault();save();
 const v=e.key==='Enter'?1:e.key===' '?0:-1;writeCell(+i,state[i]===v?-1:v);finish();
 $('board').querySelector('[data-cell="'+i+'"]')?.focus();
});
function restore(from,to){
 if(drag||!from.length)return;
 to.push(snapshot());
 const previous=from.pop();state=previous.state;autoCrosses=previous.autoCrosses;conflictLine=previous.conflictLine;
 lastTap=null;close();render();
}
$('undo').onclick=()=>restore(undo,redo);
$('redo').onclick=()=>restore(redo,undo);
$('reset').onclick=()=>{if(!m)return;save();state=blank(m);autoCrosses.clear();finish();};
$('autoCross').onchange=()=>{if(!m)return;save();finish();};
for(const id of ['auto','autoColumn'])$(id).onchange=()=>{if(!m)return;if($(id).checked){save();finish()}else{conflictLine=null;render()}};
function show(h){
 current=h;$('hintText').textContent=h?h.name+' — '+h.text:'現在の盤面から確定できる一手は見つかりませんでした。';
 const cases=$('hintCases');cases.replaceChildren();cases.hidden=!h?.cases?.length;
 for(const item of h?.cases||[]){const li=document.createElement('li');li.textContent=item;cases.append(li)}
 $('apply').hidden=!h;$('hintPanel').hidden=false;$('hint').setAttribute('aria-expanded','true');render();
}
$('hint').onclick=()=>{if(!m)return;if(!$('hintPanel').hidden){close();render();return}const h=hint(m,state);if(h?.conflict){show(null);$('hintText').textContent='盤面の数字や記入済みのマスに矛盾があります。';return}show(h)};
$('apply').onclick=()=>{if(!current)return;const h=current;save();for(const [i,v] of h.changes)writeCell(i,v);finish()};
$('closeHint').onclick=()=>{close();render()};
function displayLog(steps){
 $('proofList').replaceChildren();
 for(const h of steps){
   const li=document.createElement('li');li.textContent=h.name+' — '+h.text+'（'+h.changes.length+'マス）';
   if(h.cases?.length){const detail=document.createElement('details'),summary=document.createElement('summary'),list=document.createElement('ol');summary.textContent='配置候補（最大12通り）';for(const text of h.cases){const row=document.createElement('li');row.textContent=text;list.append(row)}detail.append(summary,list);li.append(detail)}
   $('proofList').append(li);
 }
}
function load(p){
 m=model(p.rowClues,p.colClues);state=blank(m);undo=[];redo=[];lastTap=null;drag=null;autoCrosses.clear();clearConflictTiming();close();auto();
 const kinds=p.minimumKinds===5?'5種類以上':'最低'+p.minimumKinds+'種類';
 $('difficulty').textContent=labels[p.level];
 $('difficulty').title='推論スコア '+p.score+'・組合せ推論 '+p.jointSteps+'手・盤端の隣接ライン推論 '+p.edgeSteps+'手・上級推論 '+p.advancedSteps+'手・全 '+p.steps.length+'手・単独除外で行き詰まる定石 '+p.requiredTechniques.length+'種類';
 $('difficultyMeta').textContent='使用する追加定石 '+p.techniquesUsed.length+'種類 · 制限テストで'+kinds+'必要';
 $('difficultyMeta').hidden=false;displayLog(p.steps);render();
 past.push(p.signature);past=past.slice(-128);try{localStorage.setItem('illustration-logic-history',JSON.stringify(past))}catch{}
}
function stopJob(){
 serial++;
 worker?.terminate();
 worker=null;
 if(fallbackTimer!==null)clearTimeout(fallbackTimer);
 fallbackTimer=null;
}
function startJob(job,onResult){
 stopJob();
 const id=serial;
 let fellBack=false;
 const complete=data=>{
   if(id!==serial)return;
   worker?.terminate();worker=null;
   fallbackTimer=null;
   onResult(data);
 };
 const onFallback=event=>{
   if(id!==serial||fellBack)return;
   fellBack=true;
   if(event?.preventDefault)event.preventDefault();
   worker?.terminate();worker=null;
   fallbackMode=true;
   // Keep the UI responsive when background workers are unavailable.
   if(job.type==='generate'&&!waiting)return;
   $('status').textContent='互換モードで計算中…';
   fallbackTimer=setTimeout(()=>{
     if(id!==serial)return;
     fallbackTimer=null;
     complete(runPuzzleJob(job));
   },20);
 };
 if(fallbackMode){onFallback();return}
 try{
   worker=typeof __ILLUSTRATION_WORKER_URL__!=='undefined'
     ?new Worker(__ILLUSTRATION_WORKER_URL__)
     :new Worker('./worker.mjs',{type:'module'});
   worker.onmessage=({data})=>data.error?onFallback():complete(data);
   worker.onerror=onFallback;
   worker.onmessageerror=onFallback;
   worker.postMessage(job);
 }catch(error){onFallback(error)}
}
function request(){
 const n=+$('size').value;
 ready=null;
 startJob({type:'generate',n,history:past},data=>{
   if(data.error){
     waiting=false;
     $('new').disabled=false;
     $('status').textContent='問題を生成できませんでした。「新しい問題」で再試行できます。';
     return;
   }
   ready=data.puzzle;
   if(waiting){
     waiting=false;
     load(ready);
     $('new').disabled=false;
     request();
   }
 });
}
function next(){
 if(ready){load(ready);request();return}
 waiting=true;
 $('new').disabled=true;
 $('status').textContent='問題を生成中…';
 if(!worker&&fallbackTimer===null)request();
}
if(!solver){
 $('new').onclick=next;
 $('size').onchange=()=>{
   waiting=true;ready=null;
   $('new').disabled=true;
   $('status').textContent='問題を生成中…';
   request();
 };
 $('new').disabled=true;waiting=true;
 $('status').textContent='問題を生成中…';
 request();
}

else {
 $('difficulty').textContent='自由入力';
 $('new').onclick=()=>{if(!answer)return;save();state=answer.slice();autoCrosses.clear();finish()};
 $('cancel').onclick=()=>{stopJob();$('solverStatus').textContent='中止しました。'};
 $('form').onsubmit=e=>{
   e.preventDefault();
   let rowClues,colClues;
   try{
     const groups=$('input').value.trim().split(/\r?\n\s*\r?\n/);
     if(groups.length!==2)throw Error('行と列の間に空行を入れてください。');
     const parse=group=>group.split(/\r?\n/).map(line=>{
       const s=line.trim();
       if(s==='0')return [];
       if(!/^\d+(?:\s+\d+)*$/.test(s))throw Error('数字を空白で区切ってください。');
       return s.split(/\s+/).map(Number);
     });
     rowClues=parse(groups[0]);colClues=parse(groups[1]);
     m=model(rowClues,colClues);
   }catch(error){$('solverStatus').textContent=error.message;return;}
   state=blank(m);undo=[];redo=[];lastTap=null;drag=null;answer=null;autoCrosses.clear();clearConflictTiming();close();auto();displayLog([]);render();
   $('solverStatus').textContent='探索中…';
   startJob({type:'solve',rowClues,colClues},data=>{
     if(data.error){$('solverStatus').textContent='探索できませんでした。入力を確認して再試行してください。';return;}
     const a=data.result.answers;
     $('solverStatus').textContent=['解なし','唯一解','複数解'][a.length];
     answer=a[0];displayLog(data.log.steps);
     if(answer){state=answer.slice();autoCrosses.clear();finish();}
   });
 };
}

