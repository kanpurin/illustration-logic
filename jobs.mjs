import {generate, model, exact, trace, displaySteps} from './engine.mjs';
export function runPuzzleJob(data){
  try{
    if(data.type==='generate') return {puzzle:generate(data.n,data.history)};
    const m=model(data.rowClues,data.colClues);
    const result=exact(m),log=trace(m);
    return {result,log:{...log,steps:displaySteps(log.steps)}};
  }catch(error){return {error:String(error)};}
}
