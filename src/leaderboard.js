const STORAGE_KEY='idea-catch:practice-leaderboard:v1';
const MAX_RUNS=5000;
export function validRuns(value){
  if(!Array.isArray(value))return [];
  const ids=new Set();
  return value.filter(run=>{
    if(!run || typeof run.id!=='string' || run.id.length>80 || ids.has(run.id) || !Number.isSafeInteger(run.score) || run.score<0 || run.score>100000000 || !Number.isSafeInteger(run.createdAt) || !['mugung','mujin'].includes(run.character))return false;
    if(run.duration!==undefined && (!Number.isSafeInteger(run.duration) || run.duration<0))return false;
    ids.add(run.id);return true;
  }).slice(-MAX_RUNS);
}
export function buildPracticeBoard(runs,currentId){
  const sorted=validRuns(runs).sort((a,b)=>b.score-a.score || a.createdAt-b.createdAt || a.id.localeCompare(b.id));
  let rank=0,previousScore=null;
  const ranked=sorted.map((run,index)=>{
    if(run.score!==previousScore)rank=index+1;
    previousScore=run.score;
    return {...run,rank,current:run.id===currentId};
  });
  return {source:'practice',total:ranked.length,top100:ranked.slice(0,100),me:ranked.find(run=>run.id===currentId)??null};
}
export function savePracticeRun(storage,run,{preview=false}={}){
  let runs=[],saved=true;
  try{runs=validRuns(JSON.parse(storage.getItem(STORAGE_KEY)||'[]'));}catch{saved=false;}
  if(preview)return {...buildPracticeBoard(runs,null),saved:false,preview:true};
  runs=validRuns([...runs.filter(item=>item.id!==run.id),run]);
  try{storage.setItem(STORAGE_KEY,JSON.stringify(runs));}catch{saved=false;}
  return {...buildPracticeBoard(runs,run.id),saved};
}
