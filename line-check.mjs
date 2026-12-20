// Independent finite-state checker. Unlike the block-start proposer,
// this visits a line one square at a time and memoizes automaton states.
export function lineExists(clue,marks){
  const memo=new Map();
  function walk(i,block,count){
    if(i===marks.length){
      if(count>0)return block===clue.length-1&&count===clue[block];
      return block===clue.length;
    }
    const key=i+','+block+','+count;
    if(memo.has(key))return memo.get(key);
    let possible=false;
    if(marks[i]!==1){
      if(count===0)possible=walk(i+1,block,0);
      else if(count===clue[block])possible=walk(i+1,block+1,0);
    }
    if(!possible&&marks[i]!==0&&block<clue.length&&count<clue[block]){
      possible=walk(i+1,block,count+1);
    }
    memo.set(key,possible);
    return possible;
  }
  return walk(0,0,0);
}
export function checkLine(clue,marks,changes){
  if(!lineExists(clue,marks))return false;
  for(const [i,v] of changes){
    if(!Number.isInteger(i)||i<0||i>=marks.length||marks[i]!==-1||(v!==0&&v!==1))return false;
    const opposite=marks.slice();opposite[i]=1-v;
    if(lineExists(clue,opposite))return false;
  }
  return true;
}
