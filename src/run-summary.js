import {difficulty} from './config.js';
export function formatDuration(seconds){
  const value=Math.max(0,Math.floor(seconds||0)),minutes=Math.floor(value/60),rest=String(value%60).padStart(2,'0');
  return minutes>=60?`${Math.floor(minutes/60)}:${String(minutes%60).padStart(2,'0')}:${rest}`:`${minutes}:${rest}`;
}
export const ENCOURAGEMENTS=[
  '주저앉지 말아요!','힘을 내요!','다시 시작해요!','우리 할 수 있어요!',
  '잠깐 쉬어 가도 괜찮아요!','여기까지도 정말 잘했어요!','다음 도전도 함께해요!',
  '좋은 아이디어는 계속돼요!','다음엔 더 멀리 갈 거예요!','오늘의 도전이 미래가 돼요!',
  '포기하지 말아요!','우리의 미래는 무궁무진해요!',
];
export function encouragementForRun(game){
  return ENCOURAGEMENTS[((game.seed>>>0)+game.caught+game.completedKeywords.length)%ENCOURAGEMENTS.length];
}

export function bindRunSummary(root,navigate){
  root.getElementById('summary-keywords').onclick=()=>navigate('keywords');
  root.getElementById('summary-scoreboard').onclick=()=>navigate('result');
}
export function renderRunSummary(root,game){
  const number=value=>new Intl.NumberFormat('ko-KR').format(value);
  for(const [id,value] of [['summary-score',game.score],['summary-combo',game.maxCombo],['summary-caught',game.caught]]){
    root.getElementById(id).textContent=number(value);
  }
  root.getElementById('summary-time').textContent=formatDuration(game.time);
  root.getElementById('summary-pieces').textContent=`${difficulty(game.level).year}년 도착 · 아이디어 ${game.completedKeywords.length} / 100개 완성`;
  const title=root.getElementById('summary-title');title.textContent=encouragementForRun(game);title.focus({preventScroll:true});
  const character=root.getElementById('summary-character');
  character.src=`/assets/character/${game.character==='mujin'?'mujin':'mugung'}-seated-cry-v1.png`;
  character.alt=`${game.character==='mujin'?'무진이':'무궁이'}가 눈물을 글썽이며 앉아 있어요`;
  character.getAnimations?.().forEach(animation=>animation.cancel());
  const score=root.getElementById('summary-score');
  score.getAnimations?.().forEach(animation=>animation.cancel());
  if(!root.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
    character.animate?.([{opacity:0,transform:'translateY(-22px)'},{opacity:1,transform:'translateY(3px)',offset:.8},{opacity:1,transform:'translateY(0)'}],{duration:620,easing:'ease-out'});
    score.animate?.([{opacity:0,transform:'translateY(12px) scale(.8)'},{opacity:1,transform:'translateY(-2px) scale(1.06)',offset:.65},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:620,easing:'ease-out'});
  }
}
