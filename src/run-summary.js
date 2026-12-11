import {difficulty} from './config.js';

export function bindRunSummary(root,navigate){
  root.getElementById('summary-keywords').onclick=()=>navigate('keywords');
  root.getElementById('summary-scoreboard').onclick=()=>navigate('result');
}
export function renderRunSummary(root,game){
  const number=value=>new Intl.NumberFormat('ko-KR').format(value);
  for(const [id,value] of [['summary-score',game.score],['summary-combo',game.maxCombo],['summary-caught',game.caught]]){
    root.getElementById(id).textContent=number(value);
  }
  root.getElementById('summary-pieces').textContent=`${difficulty(game.level).year}년 도착 · 퍼즐 ${game.completedKeywords.length} / 100조각 완성`;
  root.getElementById('summary-title').focus({preventScroll:true});
}
