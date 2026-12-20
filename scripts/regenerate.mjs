import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
const env={...process.env,LEAN_PATH:process.cwd()};
function run(command,args,capture=false){
  const result=spawnSync(command,args,{env,encoding:'utf8',stdio:capture?['ignore','pipe','inherit']:'inherit'});
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status??1);
  return capture?result.stdout.trim():'';
}
env.LEAN_SYSROOT=run('lean',['--print-prefix'],true);
run('lean',['-DwarningAsError=true','-o','Verified.olean','Verified.lean']);
run('lean',['-DwarningAsError=true','-o','SearchProof.olean','SearchProof.lean']);
mkdirSync('generated',{recursive:true});
run(process.execPath,['node_modules/leanfran/bin/leanfran.mjs','--lang','typescript','module','generate',
  '--module-name','SearchProof','--roots','IllustrationLogic.checkChangesFast','IllustrationLogic.conflictFast','IllustrationLogic.answerFlat','IllustrationLogic.certificateFlat','IllustrationLogic.answerPlacementFlat','IllustrationLogic.multipleFlat',
  '--search-path','.','--output-file','generated/Verified.ts','--output','text']);
