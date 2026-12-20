import {lineExists} from './line-check.mjs';

// Bit i indicates that the pair (i >> 1, i & 1) occurs in a line candidate.
function pairMasks(placements,length){
  const masks=Array.from({length},()=>Array(length).fill(0));
  for(const placement of placements){
    for(let i=0;i<length;i++)for(let j=i+1;j<length;j++){
      masks[i][j]|=1<<((placement[i]<<1)|placement[j]);
    }
  }
  return masks;
}

export function proposeJoint(m,state,enumerate){
  const projected=[];
  let totalPlacements=0;
  for(const line of m.lines){
    const placements=enumerate(line.clue,line.ids.map(i=>state[i]));
    totalPlacements+=placements.length;
    // Very large free-input puzzles retain the ordinary line/search solver
    // when the extra projection table would be disproportionately expensive.
    if(totalPlacements>50000)return null;
    projected.push({placements,masks:pairMasks(placements,line.ids.length)});
  }
  const rows=projected.slice(0,m.rows),cols=projected.slice(m.rows);
  for(let r1=0;r1<m.rows;r1++)for(let r2=r1+1;r2<m.rows;r2++){
    for(let c1=0;c1<m.cols;c1++)for(let c2=c1+1;c2<m.cols;c2++){
      const corners=[r1*m.cols+c1,r1*m.cols+c2,r2*m.cols+c1,r2*m.cols+c2];
      if(corners.some(id=>state[id]!==-1))continue;
      const upper=rows[r1].masks[c1][c2],lower=rows[r2].masks[c1][c2];
      const left=cols[c1].masks[r1][r2],right=cols[c2].masks[r1][r2];
      const original=[upper,lower,left,right];
      // With at least two unrestricted pairs there is no cycle of constraints.
      if(original.filter(mask=>mask===15).length>=2)continue;
      const possible=[];
      const allowed=[0,0,0,0];
      for(let t=0;t<16;t++){
        const a=(t>>3)&1,b=(t>>2)&1,c=(t>>1)&1,d=t&1;
        if((upper&(1<<(2*a+b)))&&(lower&(1<<(2*c+d)))&&
          (left&(1<<(2*a+c)))&&(right&(1<<(2*b+d)))){
          possible.push([a,b,c,d]);
          allowed[0]|=1<<(2*a+b);allowed[1]|=1<<(2*c+d);
          allowed[2]|=1<<(2*a+c);allowed[3]|=1<<(2*b+d);
        }
      }
      if(!possible.length||allowed.every((mask,i)=>mask===original[i]))continue;
      const lines=[r1,r2,m.rows+c1,m.rows+c2];
      const placements=[rows[r1].placements,rows[r2].placements,cols[c1].placements,cols[c2].placements];
      const positions=[[c1,c2],[c1,c2],[r1,r2],[r1,r2]],deductions=new Map();
      for(let j=0;j<4;j++){
        if(allowed[j]===original[j])continue;
        const [a,b]=positions[j];
        const surviving=placements[j].filter(p=>allowed[j]&(1<<(2*p[a]+p[b])));
        const line=m.lines[lines[j]];
        line.ids.forEach((id,k)=>{
          if(state[id]===-1&&surviving.every(p=>p[k]===surviving[0][k]))deductions.set(id,surviving[0][k]);
        });
      }
      const changes=[...deductions];
      if(!changes.length)continue;
      const scope=[...new Set(lines.flatMap(i=>m.lines[i].ids))];
      const target=changes.map(([id,v])=>`${Math.floor(id/m.cols)+1}行${id%m.cols+1}列を${v?'黒':'白'}`).join('、');
      return {kind:'joint',name:'行・列の組合せ',level:3,axis:'行',index:r1,lines,corners,changes,scope,
        text:`${r1+1}・${r2+1}行目と${c1+1}・${c2+1}列目が交わる4マスの組合せは${possible.length}通りです。この組合せに合う各行・列の配置を残すと、${target}で一致します。`,
        cases:possible.slice(0,12).map(p=>p.slice(0,2).map(v=>v?'■':'×').join(' ')+' ／ '+p.slice(2).map(v=>v?'■':'×').join(' ')),
        count:possible.length};
    }
  }
  return null;
}

// A local proof tree enumerates just the other three corners. Every
// incompatible leaf is witnessed by one of the four real line constraints.
export function jointRefutation(m,state,step,target,value){
  const marks=state.slice();
  marks[target]=1-value;
  function visit(){
    for(const index of step.lines){
      const line=m.lines[index];
      if(!lineExists(line.clue,line.ids.map(id=>marks[id]))){
        return {ctor:'conflict',line:BigInt(index)};
      }
    }
    const next=step.corners.find(id=>marks[id]===-1);
    if(next===undefined)throw Error('組合せ推論の検査に失敗しました。');
    marks[next]=0;const whiteBranch=visit();
    marks[next]=1;const blackBranch=visit();
    marks[next]=-1;
    return {ctor:'split',square:BigInt(next),whiteBranch,blackBranch};
  }
  return visit();
}
