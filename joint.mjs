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

function maskCode(placement,positions){
  return positions.reduce((code,i)=>(code<<1)|placement[i],0);
}
function projectionMask(placements,positions){
  return placements.reduce((mask,p)=>mask|(1<<maskCode(p,positions)),0);
}
function constrainedMoves(m,state,projected,lines,positions,original,allowed){
  const deductions=new Map();
  for(let j=0;j<lines.length;j++){
    if(allowed[j]===original[j])continue;
    const surviving=projected[lines[j]].placements.filter(p=>allowed[j]&(1<<maskCode(p,positions[j])));
    if(!surviving.length)return [];
    m.lines[lines[j]].ids.forEach((id,k)=>{
      if(state[id]===-1&&surviving.every(p=>p[k]===surviving[0][k]))deductions.set(id,surviving[0][k]);
    });
  }
  return [...deductions];
}
const caseText=bits=>bits.map(v=>v?'■':'×').join(' ');

// Compare the outermost line and its neighboring line across three
// perpendicular lines, rather than assuming an individual cell is black.
function proposeEdgeJoint(m,state,projected){
  for(const axis of ['行','列']){
    const count=axis==='行'?m.rows:m.cols;
    const length=axis==='行'?m.cols:m.rows;
    const primaryLine=i=>axis==='行'?i:m.rows+i;
    const crossLine=i=>axis==='行'?m.rows+i:i;
    const crossAxis=axis==='行'?'列':'行';
    const sizePairs=count===2?[[0,1]]:count>2?[[0,1],[count-2,count-1]]:[];
    for(const [p1,p2] of sizePairs){
      const first=primaryLine(p1),second=primaryLine(p2);
      const crossings=Array.from({length},(_,i)=>i).filter(i=>{
        const a=m.lines[first].ids[i],b=m.lines[second].ids[i];
        return state[a]===-1&&state[b]===-1&&projected[crossLine(i)].masks[p1][p2]!==15;
      });
      for(let i=0;i<crossings.length;i++)for(let j=i+1;j<crossings.length;j++)for(let k=j+1;k<crossings.length;k++){
        const across=[crossings[i],crossings[j],crossings[k]];
        const lines=[first,second,...across.map(crossLine)];
        const positions=[across,across,...across.map(()=>[p1,p2])];
        const original=lines.map((line,l)=>l<2
          ?projectionMask(projected[line].placements,across)
          :projected[line].masks[p1][p2]);
        const allowed=[0,0,0,0,0],possible=[];
        for(let a=0;a<8;a++){
          if(!(original[0]&(1<<a)))continue;
          for(let b=0;b<8;b++){
            if(!(original[1]&(1<<b)))continue;
            const upper=[a>>2,(a>>1)&1,a&1],lower=[b>>2,(b>>1)&1,b&1];
            const pairCodes=upper.map((v,l)=>2*v+lower[l]);
            if(!pairCodes.every((code,l)=>original[l+2]&(1<<code)))continue;
            possible.push([...upper,...lower]);
            allowed[0]|=1<<a;allowed[1]|=1<<b;
            pairCodes.forEach((code,l)=>allowed[l+2]|=1<<code);
          }
        }
        if(!possible.length||allowed.every((mask,l)=>mask===original[l]))continue;
        const changes=constrainedMoves(m,state,projected,lines,positions,original,allowed);
        if(!changes.length)continue;
        const corners=[...across.map(i=>m.lines[first].ids[i]),...across.map(i=>m.lines[second].ids[i])];
        const scope=[...new Set(lines.flatMap(line=>m.lines[line].ids))];
        const target=changes.map(([id,v])=>`${Math.floor(id/m.cols)+1}行${id%m.cols+1}列を${v?'黒':'白'}`).join('、');
        return {kind:'joint',rule:'edge',name:'盤端の隣接ライン推論',level:3,axis,index:p1,lines,corners,changes,scope,
          text:`${p1+1}・${p2+1}${axis}目と${across.map(i=>i+1).join('・')}${crossAxis}目の6つの交差マスを比較すると、数字を満たす組合せは${possible.length}通り。各ラインの配置候補を残すと${target}で一致する。`,
          cases:possible.slice(0,12).map(p=>caseText(p.slice(0,3))+' ／ '+caseText(p.slice(3))),count:possible.length};
      }
    }
  }
  return null;
}

export function proposeJoint(m,state,enumerate,{rectangle=true,edge=true}={}){
  if(!rectangle&&!edge)return null;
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
  if(rectangle)for(let r1=0;r1<m.rows;r1++)for(let r2=r1+1;r2<m.rows;r2++){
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
      const positions=[[c1,c2],[c1,c2],[r1,r2],[r1,r2]];
      const changes=constrainedMoves(m,state,projected,lines,positions,original,allowed);
      if(!changes.length)continue;
      const scope=[...new Set(lines.flatMap(i=>m.lines[i].ids))];
      const target=changes.map(([id,v])=>`${Math.floor(id/m.cols)+1}行${id%m.cols+1}列を${v?'黒':'白'}`).join('、');
      return {kind:'joint',name:'行・列の組合せ',level:3,axis:'行',index:r1,lines,corners,changes,scope,
        text:`${r1+1}・${r2+1}行目と${c1+1}・${c2+1}列目が交わる4マスの組合せは${possible.length}通りです。この組合せに合う各行・列の配置を残すと、${target}で一致します。`,
        cases:possible.slice(0,12).map(p=>caseText(p.slice(0,2))+' ／ '+caseText(p.slice(2))),
        count:possible.length};
    }
  }
  return edge?proposeEdgeJoint(m,state,projected):null;
}

// A local proof tree enumerates only the selected four or six intersections.
// Every incompatible leaf is witnessed by one of the real line constraints.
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
