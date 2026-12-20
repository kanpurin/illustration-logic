import {generate, model, exact, trace} from './engine.mjs';
export function runPuzzleJob(data){
  try{
    if(data.type==='generate') return {puzzle:generate(data.n,data.history)};
    const m=model(data.rowClues,data.colClues);
    return {result:exact(m),log:trace(m)};
  }catch(error){return {error:String(error)};}
}
