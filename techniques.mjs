// Human-readable witnesses for individual deductions. A caller supplies the
// full set of feasible line placements and the independently checked moves.
function intervals(cells,test){
  const result=[];
  for(let i=0;i<cells.length;){
    if(!test(cells[i])){i++;continue;}
    const start=i++;
    while(i<cells.length&&test(cells[i]))i++;
    result.push({start,end:i});
  }
  return result;
}

const range=(start,end)=>Array.from({length:Math.max(0,end-start)},(_,i)=>start+i);
const spanText=({start,end})=>end===start+1?`${start+1}番`:`${start+1}〜${end}番`;
const contains=(block,run)=>block.start<=run.start&&block.end>=run.end;
const sameBlock=(blocks,left,right)=>blocks.some(b=>contains(b,left)&&contains(b,right));

// Simple overlap uses the clues and white barriers alone. Known black
// squares are handled by the more specific anchoring/ownership rules below.
function simpleStarts(clue,marks){
  const earliest=[],latest=[];
  let start=0;
  for(const length of clue){
    while(marks.slice(start,start+length).includes(0))start++;
    earliest.push(start);
    start+=length+1;
  }
  let end=marks.length;
  for(let i=clue.length-1;i>=0;i--){
    const length=clue[i];
    while(marks.slice(end-length,end).includes(0))end--;
    latest[i]=end-length;
    end-=length+1;
  }
  return {earliest,latest};
}

export function explainLine(line,marks,placements,changes,alternatives=false){
  const {clue,ids}=line,n=marks.length;
  const eligible=new Map(changes.map(([id,value])=>[ids.indexOf(id),value]));
  const pending=new Map(eligible);
  const techniques=[];
  function claim(name,reason,positions,value){
    const applied=[];
    // When comparing the dependence on techniques, collect overlapping
    // witnesses too, so removing one method leaves every alternative intact.
    const available=alternatives?eligible:pending;
    for(const i of positions){
      if(!available.has(i)||(value!==undefined&&available.get(i)!==value))continue;
      applied.push([i,available.get(i)]);
      pending.delete(i);
    }
    if(applied.length)techniques.push({name,reason,changes:applied.map(([i,v])=>[ids[i],v])});
  }
  const total=clue.reduce((sum,v)=>sum+v,0);
  const packed=total+Math.max(0,clue.length-1);
  const filled=marks.filter(v=>v===1).length;
  if(!clue.length)claim('0の行・列','黒マスが一つも入らない。',range(0,n),0);
  else if(packed===n)claim('ぴったり入る配置',`黒マス${total}個と区切り${clue.length-1}個で全長${n}マスを使い切る。`,range(0,n));
  else if(filled===total)claim('残りの白マス',`必要な黒マス${total}個がすでに埋まっている。`,range(0,n),0);

  if(pending.size||alternatives&&clue.length){
    const blocks=placements.map(p=>intervals(p,v=>v===1));
    const blackRuns=intervals(marks,v=>v===1);
    const segments=intervals(marks,v=>v!==0);
    const domains=clue.map((_,k)=>{
      let earliest=n,latest=0,firstEnd=n,lastEnd=0;
      for(const placement of blocks){
        earliest=Math.min(earliest,placement[k].start);
        latest=Math.max(latest,placement[k].start);
        firstEnd=Math.min(firstEnd,placement[k].end);
        lastEnd=Math.max(lastEnd,placement[k].end);
      }
      return {earliest,latest,firstEnd,lastEnd};
    });
    // A completed group must be separated from the other groups by white.
    for(const run of blackRuns){
      if(blocks.every(placement=>placement.some(b=>b.start===run.start&&b.end===run.end))){
        claim('完成ブロックの両端',`${spanText(run)}の黒いまとまりは、どの配置でも完成した1ブロックなので両端は白。`,[run.start-1,run.end],0);
      }
    }
    // A white mark splits the line into regions. Too-short regions are empty.
    const shortest=Math.min(...clue);
    for(const segment of segments){
      if(segment.end-segment.start<shortest){
        claim('短い区間の×',`${spanText(segment)}は長さ${segment.end-segment.start}しかなく、最短の数字${shortest}も入らない。`,range(segment.start,segment.end),0);
      }
      const members=blocks[0].flatMap((b,k)=>contains(segment,b)?[k]:[]);
      if(!members.length)continue;
      if(!blocks.every(p=>p.every((b,k)=>contains(segment,b)===members.includes(k))))continue;
      const need=members.reduce((sum,k)=>sum+clue[k],0)+members.length-1;
      if(need!==segment.end-segment.start)continue;
      claim('×で区切られた区間の確定',`${spanText(segment)}には数字${members.map(k=>clue[k]).join('・')}が入り、必要な長さが区間にちょうど一致する。`,range(segment.start,segment.end));
    }
    // Joining and splitting adjacent confirmed black groups.
    for(let k=1;k<blackRuns.length;k++){
      const left=blackRuns[k-1],right=blackRuns[k];
      const gap=range(left.end,right.start);
      if(!gap.length||gap.some(i=>marks[i]===0))continue;
      if(blocks.every(p=>sameBlock(p,left,right))){
        claim('黒マスの連結',`${spanText(left)}と${spanText(right)}はどの配置でも同じブロックに属し、間も黒。`,gap,1);
      }else if(gap.length===1&&blocks.every(p=>!sameBlock(p,left,right))){
        claim('黒マスの分離',`${spanText(left)}と${spanText(right)}は別のブロックなので、間の1マスは白。`,gap,0);
      }
    }
    // Glue a confirmed black group against an edge or a known white cell.
    for(const run of blackRuns){
      const owners=blocks.map(p=>p.find(b=>contains(b,run)));
      if(run.start===0||marks[run.start-1]===0){
        const end=owners.reduce((min,b)=>Math.min(min,b.end),n);
        claim('端・×から伸ばす',`${spanText(run)}は${line.axis==='行'?'左':'上'}の境界に接しているため、少なくとも${end}番まで黒が伸びる。`,range(run.end,end),1);
      }
      if(run.end===n||marks[run.end]===0){
        const start=owners.reduce((max,b)=>Math.max(max,b.start),0);
        claim('端・×から伸ばす',`${spanText(run)}は${line.axis==='行'?'右':'下'}の境界に接しているため、少なくとも${start+1}番まで黒が伸びる。`,range(start,run.start),1);
      }
      // A confirmed group belongs to exactly one clue in every placement.
      const owner=blocks[0].findIndex(b=>contains(b,run));
      if(blocks.every(p=>contains(p[owner],run))){
        const domain=domains[owner];
        claim('数字と黒マスの対応',`${spanText(run)}は必ず${owner+1}番目の数字${clue[owner]}に属し、そのブロックが共通して覆うマスは黒。`,range(domain.latest,domain.firstEnd),1);
      }
    }
    const {earliest,latest}=simpleStarts(clue,marks);
    const simpleOverlap=new Set();
    clue.forEach((length,k)=>{
      const overlap=range(latest[k],earliest[k]+length);
      overlap.forEach(id=>simpleOverlap.add(id));
      claim('重なり',`${k+1}番目の数字${length}を、×を越えずに両端へ寄せると開始位置は${earliest[k]+1}〜${latest[k]+1}番。重なる部分は黒。`,overlap,1);
    });
    domains.forEach((domain,k)=>{
      const constrained=range(domain.latest,domain.firstEnd).filter(i=>!simpleOverlap.has(i));
      claim('黒マスによる配置範囲の制限',`既知の黒マスと数字の順序により、${k+1}番目の数字${clue[k]}の開始範囲が${domain.earliest+1}〜${domain.latest+1}番まで狭まり、共通部分が黒になる。`,constrained,1);
    });
    const unreachable=range(0,n).filter(i=>domains.every(d=>i<d.earliest||i>=d.lastEnd));
    claim('届かないマス', 'どの数字のブロックも届かない位置なので白。',unreachable,0);
    claim(placements.length===1?'確定した配置':'配置候補の絞り込み',
      placements.length===1?'条件を満たす配置が一通りに定まっている。':'残ったすべての配置で同じ色になる。',
      [...pending.keys()]);
  }
  if(alternatives)return {techniques};
  return formatLineExplanation(line,techniques);
}

export function formatLineExplanation(line,techniques){
  const {clue,ids}=line;
  const names=[...new Set(techniques.map(t=>t.name))];
  const text=techniques.map(t=>{
    const target=t.changes.map(([id,v])=>`${ids.indexOf(id)+1}番を${v?'黒':'白'}`).join('、');
    return `${t.name}：${t.reason}${target}に確定。`;
  }).join(' ');
  return {name:names.join('・'),text:`${line.index+1}${line.axis}目（${clue.join(' ')||'0'}）。${text}`,techniques};
}
