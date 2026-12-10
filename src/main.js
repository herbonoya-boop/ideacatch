import './style.css';
import { R, LEVELS, difficulty, journeyProgress } from './config.js';
import { KEYWORDS, isKeywordLetter } from './keywords.js';
import { COMPANY_CLUSTERS, companyForKeyword, REPRESENTATIVE_KEYWORD_INDICES } from './company-clusters.js';
import { Game } from './engine.js';
import { Renderer } from './render.js';
import { Audio } from './audio.js';
import { LaneControl } from './controls.js';
import { savePracticeRun } from './leaderboard.js';
import {keywordProgress} from './keyword-progress.js';
import {bindPress} from './press-input.js';

const $ = id => document.getElementById(id);
const renderer = new Renderer($('scene'));
const audio = new Audio();
let game = new Game();
const controls = new LaneControl(game);
let mode = 'intro', last = 0, accumulator = 0, count = 0, announceUntil = 0;
let stagePause = 0;
let best = 0, storageOK = true;

const number = n => n.toLocaleString('ko-KR');
const popup = document.createElement('div');
$('focus-card').append($('keyword-toast'));
popup.id = 'combo-popup';
popup.setAttribute('role', 'status');
popup.setAttribute('aria-live', 'polite');
$('hud').append(popup);
try { best = Math.max(0, Number(localStorage.getItem('idea-catch:practice-best')) || 0); }
catch { storageOK = false; }

const characterNames = { mugung: '무궁이', mujin: '무진이' };
let selectedCharacter = 'mugung';
try { const saved = localStorage.getItem('idea-catch:character'); if (characterNames[saved]) selectedCharacter = saved; } catch {}
function selectCharacter(id,animate=true) {
  selectedCharacter = id;
  renderer.selectCharacter(id,animate);
  document.querySelector('.game-shell').dataset.character = id;
  for (const key of Object.keys(characterNames)) {
    const button = $(`pick-${key}`);
    button.setAttribute('aria-pressed', String(key === id));
    button.querySelector('span').textContent = key === id ? '선택' : '함께하기';
  }
  $('selection-status').textContent = `${characterNames[id]} 선택 · 캐릭터 터치 또는 좌우 방향키`;
  try { localStorage.setItem('idea-catch:character', id); } catch {}
}
$('pick-mugung').onclick = () => selectCharacter('mugung');
$('pick-mujin').onclick = () => selectCharacter('mujin');
$('select-prev').onclick = () => selectCharacter('mugung');
$('select-next').onclick = () => selectCharacter('mujin');
selectCharacter(selectedCharacter,false);
document.querySelector('.game-shell').dataset.mode = 'intro';
function setMode(value) {
  mode = value;
  document.querySelector('.game-shell').dataset.mode = mode;
  $('intro').hidden = mode !== 'intro';
  $('hud').hidden = !['playing', 'countdown'].includes(mode);
  $('result').hidden = mode !== 'result';
  $('keyword-screen').hidden = mode !== 'keywords';
  $('countdown').hidden = mode !== 'countdown';
  $('stage-summary').hidden=mode!=='stage-result';
  document.querySelector('footer').hidden = ['playing','countdown','keywords','stage-result'].includes(mode);
}
function begin() {
  if (!renderer.assets) return;
  renderer.selectionAnimation?.cancel();
  renderer.canvas.style.transform='';renderer.selectionTransform=null;
  game = new Game(crypto.getRandomValues(new Uint32Array(1))[0]);
  game.character = selectedCharacter;
  renderer.selected = selectedCharacter;
  controls.reset(game);
  renderer.resetEffects();
  count = 0; accumulator = 0; stagePause = 0;
  $('announcement').textContent = '';
  popup.getAnimations().forEach(a => a.cancel());
  popup.replaceChildren();
  $('keyword-toast').getAnimations().forEach(animation=>animation.cancel());$('keyword-toast').style.opacity='0';
  setMode('countdown');
  setCountdownNumber(3);
  audio.effect('count'); sync();
}
function setCountdownNumber(value){
  if($('countdown').dataset.value===`${game.level}:${value}`)return;
  $('countdown').dataset.value=`${game.level}:${value}`;
  const stack=document.createElement('div');stack.className='countdown-stack';
  const title=document.createElement('span');title.className='countdown-stage';title.textContent=`스테이지 ${game.level+1}!`;
  const numeral=document.createElement('strong');numeral.className='countdown-number';numeral.textContent=value;
  stack.append(title,numeral);$('countdown').replaceChildren(stack);
}
const petalSvg = '<svg viewBox="0 0 34 36" aria-hidden="true"><path d="M17 33C12 26 1 22 2 12C3 3 13-1 23 4C34 10 28 26 17 33Z" fill="#e88cac" stroke="#c76992" stroke-width="1.2"/><path d="M17 30L16 9M17 25L9 16M17 22L24 13" fill="none" stroke="#ffc8d9" stroke-width="1.3" stroke-linecap="round"/></svg>';
const petals = Array.from({length:R.lives}, () => {
  const petal = document.createElement('span');
  petal.className = 'life-petal'; petal.innerHTML = petalSvg;
  $('petal-lives').querySelector('.petals').append(petal);
  return petal;
});
let lastJourneyScore = -1;
let lastFocusSignature='';
function sync() {
  const effect=game.fallEffect && game.time<game.fallEffect.until?game.fallEffect:null;
  const boost=game.scoreMultiplier();
  $('score-multiplier').hidden=boost===1;$('score-multiplier').textContent=`×${boost}`;
  document.querySelector('.game-shell').dataset.redBoost=boost>1?'active':'';
  $('fall-effect-status').textContent=effect?`${effect.color==='red'?`FEVER · 획득 점수 ×${boost}`:{blue:'낙하 감속',black:'낙하 정지'}[effect.color]} · ${Math.max(0,effect.until-game.time).toFixed(1)}초`:'';
  $('fall-effect-status').dataset.effect=effect?.color??'';
  document.querySelector('.game-shell').dataset.stage = game.level;
  $('score').textContent = number(game.score);
  $('petal-lives').setAttribute('aria-label', `남은 꽃잎 ${game.lives}개`);
  $('life-count').textContent = `${game.lives} / ${R.lives}`;
  petals.forEach((petal,index) => {
    const remaining=game.lives-index;
    petal.classList.toggle('lost',remaining<=0);
    petal.classList.toggle('half',remaining>0 && remaining<1);
  });
  if (lastJourneyScore !== game.peak) {
    lastJourneyScore = game.peak;
    const journey = journeyProgress(game.peak);
    const path = $('journey-progress');
    path.style.strokeDashoffset = 100 * (1 - journey.progress);
    $('journey-marker').style.left = `${3.75+92.5*journey.progress}%`;
    $('journey-label').textContent = journey.progress === 1 ? '2032년 도착!' : `${journey.year}년 · ${journey.percent}%`;
    $('journey-title').textContent = `2026년에서 2032년으로, 현재 ${journey.percent}% 진행`;
  }
  const nextScore=LEVELS[game.level+1]?.score??R.journeyTarget;
  $('level').textContent = `STAGE ${game.level + 1}/5 · ${number(nextScore)}점 목표`;
  $('combo').textContent = game.combo >= 2 ? `${game.combo} COMBO${game.combo >= 15 ? ' · FEVER' : ''}` : '';
  const focus=keywordProgress(game);
  const signature=focus?`${focus.index}:${game.keywordCounts[focus.index].map(count=>count>0?1:0).join('')}`:'empty';
  if(signature!==lastFocusSignature){
    lastFocusSignature=signature;
    $('focus-company').textContent=focus?companyForKeyword(focus.index).name:'동아 100년을 위한 아이디어';
    $('focus-count').textContent=focus?`${focus.collected} / ${focus.total}`:'글자를 모아보세요';
    const word=$('focus-word');word.replaceChildren();let letterIndex=0;
    for(const letter of focus?KEYWORDS[focus.index]:'전구 속 글자를 캐치!'){
      const span=document.createElement('span');span.textContent=letter;
      if(focus && isKeywordLetter(letter))span.className=game.keywordCounts[focus.index][letterIndex++]>0?'gathered':'needed';
      word.append(span);
    }
    $('focus-progress').style.width=`${focus?.percent??0}%`;
  }
}
function finish() {
  let storage;
  try{storage=localStorage;}catch{storage={getItem(){throw new Error('unavailable')},setItem(){throw new Error('unavailable')}};}
  const board=savePracticeRun(storage,{id:crypto.randomUUID(),score:game.score,character:game.character,createdAt:Date.now()});
  $('my-rank').textContent=board.me?`${number(board.me.rank)}위`:'순위 확인 불가';
  $('rank-total').textContent=`${number(board.total)}개 연습 기록 중 · 동점은 공동 순위`;
  const ranking=$('ranking-rows');ranking.replaceChildren();
  board.top100.forEach(run=>{
    const row=document.createElement('tr');row.classList.toggle('current-run',run.current);
    for(const value of [`${run.rank}위`,`${characterNames[run.character]}${run.current?' · 이번 기록':' · 내 연습'}`,`${number(run.score)}점`]){
      const cell=document.createElement('td');cell.textContent=value;row.append(cell);
    }
    if(run.current)row.setAttribute('aria-current','true');
    ranking.append(row);
  });
  $('rank-note').textContent=board.me?.rank>100?'이번 기록은 TOP 100 밖입니다. 내 순위는 위에 표시됩니다.':'이 브라우저의 최근 5,000개 연습 기록 기준입니다.';
  if(!board.saved)$('rank-note').textContent+=' 기록 저장을 사용할 수 없어 이번 순위는 일시적으로 표시됩니다.';
  const letters=$('collected-letters');letters.replaceChildren();
  const clusterBodies=new Map();
  COMPANY_CLUSTERS.forEach(company=>{
    const card=document.createElement('section');card.className='company-cluster';card.style.setProperty('--company-color',company.color);
    const heading=document.createElement('button');heading.type='button';heading.className='company-heading';heading.textContent=company.name;
    heading.setAttribute('aria-label',`${company.name} 미래 아이디어 자세히 보기`);
    heading.onclick=()=>showCompanyIdeas(company);card.append(heading);
    const theme=document.createElement('p');theme.className='company-theme';theme.textContent=company.theme;card.append(theme);
    const progress=document.createElement('small');progress.className='company-progress';
    progress.textContent=`${company.indices.filter(index=>game.completedKeywords.includes(index)).length} / ${company.indices.length} 완성`;card.append(progress);
    const body=document.createElement('div');body.className='company-words';card.append(body);
    clusterBodies.set(company.id,body);letters.append(card);
  });
  KEYWORDS.forEach((keyword,keywordIndex)=>{
    if(!REPRESENTATIVE_KEYWORD_INDICES.includes(keywordIndex))return;
    const row=document.createElement('div');row.className=`keyword-row${game.completedKeywords.includes(keywordIndex)?' complete':''}`;
    const number=document.createElement('small');number.textContent=String(keywordIndex+1).padStart(3,'0');row.append(number);
    const word=document.createElement('div');word.className='keyword-word';
    let index=0;
    for(const letter of keyword){
      const tile=document.createElement('span');
      if(!isKeywordLetter(letter)){tile.className='keyword-punctuation';tile.textContent=letter;}
      else{
        const count=game.keywordCounts[keywordIndex][index++];
        tile.className=`keyword-letter${count?' lit':''}`;tile.textContent=letter;
        tile.setAttribute('aria-label',`${letter} ${count?'획득':'미획득'}`);
        tile.style.setProperty('--letter-delay',`${Math.min(index*35,300)}ms`);
      }
      word.append(tile);
    }
    row.append(word);clusterBodies.get(companyForKeyword(keywordIndex).id).append(row);
  });
  const litKeywords=game.keywordCounts.filter(counts=>counts.some(count=>count>0)).length;
  const litLetters=game.keywordCounts.flat().filter(count=>count>0).length;
  $('letter-summary').textContent=`${litKeywords}개 키워드 · ${litLetters}글자 점등 · ${game.completedKeywords.length}개 완성 (+${game.keywordBonus}점)`;
  setMode('keywords'); controls.reset();
  const record = game.score > best;
  if (record) {
    best = game.score;
    try { localStorage.setItem('idea-catch:practice-best', String(best)); }
    catch { storageOK = false; }
  }
  $('result-title').textContent = game.lives === 0 ? '잠깐 쉬어 가도 괜찮아요' : '멋지게 모았어요!';
  $('result-name').textContent = `${characterNames[game.character]} · LV.${game.level + 1} ${difficulty(game.level).name} · ${game.time.toFixed(1)}초 도전`;
  $('final-score').textContent = number(game.score);
  $('caught').textContent = game.caught;
  $('max-combo').textContent = game.maxCombo;
  $('bonus').textContent = number(game.bonus);
  $('keyword-bonus').textContent = `키워드 ${game.completedKeywords.length}개 완성 · +${number(game.keywordBonus)}점`;
  $('extra-bonus').textContent=`중복 글자 +${number(game.duplicateBonus)}점 · 빨강 추가 +${number(game.riskBonus)}점 (총점에 포함)`;
  $('record').textContent = record ? 'NEW BEST · 나의 연습 최고기록!' : `나의 최고기록 ${number(best)}점`;
  $('save-note').textContent = storageOK ? '이 브라우저에 연습 기록을 저장했어요. 공식 랭킹은 추후 연결됩니다.' : '브라우저 저장을 사용할 수 없어 이번 기록은 저장되지 않았어요.';
  audio.effect('end');
}
function showCompanyIdeas(company){
  $('company-title').textContent=`${company.name}의 미래 아이디어`;
  $('company-theme').textContent=company.theme;
  const list=$('company-ideas');list.replaceChildren();
  company.indices.forEach(keywordIndex=>{
    const item=document.createElement('li');let index=0;
    for(const letter of KEYWORDS[keywordIndex]){
      const glyph=document.createElement('span');glyph.textContent=letter;
      if(isKeywordLetter(letter) && game.keywordCounts[keywordIndex][index++]>0)glyph.className='collected-glyph';
      item.append(glyph);
    }
    if(game.completedKeywords.includes(keywordIndex))item.className='completed-idea';
    list.append(item);
  });
  $('company-detail').showModal();
}
function comboPopup(event) {
  const title = document.createElement('strong');
  const subtitle = document.createElement('span');
  const word = ({ 3: 'GOOD!', 5: 'NICE!', 10: 'GREAT!', 15: 'FANTASTIC!' })[event.combo] || 'MUGUNGMUJIN!';
  title.textContent = `${event.combo} COMBO!`;
  subtitle.textContent = `${word} +${event.extra}`;
  popup.replaceChildren(title, subtitle);
  popup.classList.toggle('fever', event.combo >= 15);
  const intensity=game.level;
  popup.style.setProperty('--combo-size',`${32+intensity*3}px`);
  popup.style.setProperty('--combo-glow',`${5+intensity*5}px`);
  popup.getAnimations().forEach(a => a.cancel());
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  popup.animate(reduced ? [{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0 }] : [
    { opacity: 0, transform: 'translateY(14px) scale(.55)' },
    { opacity: 1, transform: `translateY(-${3+intensity*3}px) scale(${1.16+intensity*.09}) rotate(${intensity%2? -3:3}deg)`, offset: .18 },
    { opacity: 1, transform: 'translateY(0) scale(1)', offset: .34 },
    { opacity: 1, transform: 'translateY(-4px) scale(1)', offset: .68 },
    { opacity: 0, transform: 'translateY(-30px) scale(.96)' },
  ], { duration: 950+intensity*100, easing: 'ease-out', fill: 'forwards' });
}
function events() {
  for (const event of game.events) {
    if (event.type === 'catch' || event.type === 'hit' || event.type === 'miss') {
      renderer.burst(event); audio.effect(event.type, game.combo);
      if (event.type === 'hit') navigator.vibrate?.(35);
      if (event.extra) { comboPopup(event); audio.effect('level'); }
    } else if(event.type==='fallEffect'){
      if(event.color==='red'){
        sync();audio.effect('effect');
        const badge=$('score-multiplier');badge.getAnimations().forEach(animation=>animation.cancel());
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)badge.animate([{transform:'scale(.9)'},{transform:'scale(1.15)',offset:.4},{transform:'scale(1)'}],{duration:320,easing:'ease-out'});
        continue;
      }
      comboPopup({combo:game.combo,extra:0});
      popup.querySelector('strong').textContent={red:'순간 가속!',blue:'천천히!',black:'시간 멈춰!'}[event.color];
      popup.querySelector('span').textContent=`${event.color==='black'?1:2}초 동안 적용`;audio.effect('effect');
    } else if(event.type==='dodge'){
      renderer.dodge(event);audio.effect('dodge');
    } else if(event.type==='heal'){
      renderer.feedback('heal');
      comboPopup({combo:game.combo,extra:0});
      popup.querySelector('strong').textContent='꽃잎 회복!';
      popup.querySelector('span').textContent='목숨 +1';audio.effect('heal');
    } else if(event.type==='keywordComplete'){
      renderer.celebrateKeyword(event.keywordIndex);
      $('toast-company').textContent=`${companyForKeyword(event.keywordIndex).name} · 키워드 완성!`;
      $('toast-word').textContent=KEYWORDS[event.keywordIndex];$('toast-bonus').textContent=`+${event.points}점`;
      const toast=$('keyword-toast');toast.getAnimations().forEach(animation=>animation.cancel());
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      toast.animate(reduced?[{opacity:1},{opacity:1,offset:.8},{opacity:0}]:[
        {opacity:0,transform:'translateY(2px)'},
        {opacity:1,transform:'translateY(0)',offset:.12},
        {opacity:1,transform:'translateY(0)',offset:.8},
        {opacity:0,transform:'translateY(0)'},
      ],{duration:1100,easing:'ease-out',fill:'forwards'});
      audio.effect('keyword');
    } else if (event.type === 'level') {
      $('announcement').textContent = `스테이지 ${event.level + 1}!\n${difficulty(event.level).year} · SPEED UP!`;
      $('announcement').getAnimations().forEach(animation=>animation.cancel());
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('announcement').animate([
        {opacity:0,transform:'scale(.65) translateY(12px)'},
        {opacity:1,transform:'scale(1.18) translateY(0)',offset:.25},
        {opacity:1,transform:'scale(1)',offset:.8},
        {opacity:0,transform:'translateY(-16px)'},
      ],{duration:1700,easing:'ease-out'});
      stagePause = 0;
      accumulator = 0;
      controls.reset();
      renderer.particles=[];renderer.catches=[];
      showStageSummary(event.summary);
      announceUntil = game.time + .1;audio.effect('stage');
    }
  }
}
function showStageSummary(summary){
  $('keyword-toast').getAnimations().forEach(animation=>animation.cancel());$('keyword-toast').style.opacity='0';
  $('stage-summary-title').textContent=`스테이지 ${summary.level+1} 완료!`;
  $('stage-summary-count').textContent=`${summary.keywords.length}개 완성!`;
  $('stage-summary-bonus').textContent=`키워드 보너스 +${number(summary.keywordBonus)}점`;
  $('stage-summary-points').textContent=`이번 스테이지 획득 점수 ${number(summary.points)}점`;
  const list=$('stage-summary-keywords');list.replaceChildren();
  list.hidden=summary.keywords.length===0;
  for(const index of summary.keywords){
    const item=document.createElement('li');
    const info=companyForKeyword(index);item.style.setProperty('--company-color',info.color);
    const company=document.createElement('small');company.textContent=info.name;
    const word=document.createElement('strong');word.textContent=KEYWORDS[index];
    const badge=document.createElement('span');badge.className='stage-complete-badge';badge.textContent='완성';
    item.append(company,word,badge);list.append(item);
  }
  $('stage-summary-empty').hidden=summary.keywords.length>0;
  $('next-stage').textContent=`스테이지 ${game.level+1} 시작 →`;
  setMode('stage-result');sync();fitStageSummary();$('next-stage').focus({preventScroll:true});
}
let summaryFitFrame=0;
function fitStageSummary(){
  if(mode!=='stage-result')return;
  const list=$('stage-summary-keywords'),items=[...list.children];
  if(!items.length)return;
  const maxColumns=Math.min(items.length,list.clientWidth>=600?4:list.clientWidth>=380?3:2);
  // Try larger type first; measure the actual words so none are clipped.
  for(let size=25;size>=5;size--){
    list.style.setProperty('--summary-word-size',`${size}px`);
    list.style.setProperty('--summary-company-size',`${Math.max(6,Math.round(size*.55))}px`);
    list.style.setProperty('--summary-item-padding',`${size>=19?10:size>=12?6:3}px`);
    for(let columns=1;columns<=maxColumns;columns++){
      const rows=Math.ceil(items.length/columns);
      list.style.gridTemplateColumns=`repeat(${columns},minmax(0,1fr))`;
      list.style.gridTemplateRows=`repeat(${rows},minmax(0,1fr))`;
      const fits=items.every(item=>item.scrollHeight<=item.clientHeight+1 && [...item.querySelectorAll('small,strong')].every(text=>text.scrollHeight<=text.clientHeight+1 && text.scrollWidth<=text.clientWidth+1));
      if(fits)return;
    }
  }
}
new ResizeObserver(()=>{
  cancelAnimationFrame(summaryFitFrame);summaryFitFrame=requestAnimationFrame(fitStageSummary);
}).observe($('stage-summary'));
$('next-stage').onclick=()=>{if(mode!=='stage-result')return;controls.reset();count=0;accumulator=0;setMode('countdown');setCountdownNumber(3);audio.effect('count');};
function showQuickStart(){if(renderer.assets)$('quick-start').showModal();}
$('start').onclick = showQuickStart;
$('retry').onclick = showQuickStart;
$('confirm-start').onclick=()=>{$('quick-start').close();begin();};
$('cancel-start').onclick=()=>$('quick-start').close();
$('show-scoreboard').onclick = () => setMode('result');
$('show-keywords').onclick = () => setMode('keywords');
$('home').onclick = () => { setMode('intro'); renderer.resetEffects(); };
$('help').onclick = () => $('instructions').showModal();
function renderSound(enabled=false){
  $('sound').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>${enabled?'<path d="M16 8c3 2 3 6 0 8M19 5c5 4 5 10 0 14"/>':'<path d="m17 9 5 6m0-6-5 6"/>'}</svg>`;
  $('sound').setAttribute('aria-pressed',String(enabled));
  $('sound').setAttribute('aria-label',enabled?'소리 끄기':'소리 켜기');
  $('sound').title=enabled?'소리 끄기':'소리 켜기';
}
renderSound();
$('sound').onclick = async () => {
  const enabled = await audio.toggle();
  renderSound(enabled);
};
const canvas = $('scene');
function pointerX(event) {
  const rect = canvas.getBoundingClientRect();
  return (event.clientX - rect.left) / rect.width * R.width;
}
canvas.addEventListener('pointerdown', event => {
  if (mode !== 'playing' || stagePause > 0 || event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return;
  event.preventDefault();
  controls.press(pointerX(event));
});
const clearPointerStates=[];
for (const [id, direction] of [['move-left', -1], ['move-right', 1]]) {
  const move=()=>{if(mode==='playing' && stagePause<=0)controls.button(direction);};
  clearPointerStates.push(bindPress($(id),move));
}
const jumpButton=$('move-jump');
const jump=()=>{if(mode==='playing' && stagePause<=0)controls.jump();};
clearPointerStates.push(bindPress(jumpButton,jump));
window.addEventListener('keydown', event => {
  if (mode === 'intro' && !$('instructions').open && !$('quick-start').open && ['ArrowLeft','ArrowRight'].includes(event.code)) {
    event.preventDefault();
    if (!event.repeat) selectCharacter(event.code === 'ArrowLeft' ? 'mugung' : 'mujin');
    return;
  }
  if (mode === 'playing' && stagePause <= 0 && controls.keyDown(event.code || event.key, event.repeat)) event.preventDefault();
});
window.addEventListener('keyup', event => {
  controls.keyUp(event.code || event.key);

});
window.addEventListener('blur', () => {controls.reset();clearPointerStates.forEach(clear=>clear());});
// Only local practice pauses while hidden; official sessions need server-time rules.
document.addEventListener('visibilitychange', () => {
  last = 0; accumulator = 0; controls.reset();
  if (document.hidden) audio.ctx?.suspend();
  else if (audio.enabled) audio.ctx?.resume().catch(() => {});
});
function frame(ms) {
  const dt = last ? Math.min((ms - last) / 1000, .25) : 0;
  last = ms;
  if (!document.hidden) {
    audio.tick(mode === 'playing',game.level);
    if (mode === 'countdown') {
      const before = Math.floor(count); count += dt;
      if (count >= 3) { setMode('playing'); accumulator = 0;$('announcement').textContent=''; audio.effect('level'); }
      else {
        setCountdownNumber(3-Math.floor(count));
        if (Math.floor(count) !== before) audio.effect('count');
      }
    } else if (mode === 'playing') {
      if(stagePause>0){stagePause=Math.max(0,stagePause-dt);accumulator=0;}
      else accumulator += dt;
      while (accumulator >= R.step && !game.done && stagePause<=0 && mode==='playing') {


        game.update(); accumulator -= R.step; events();
      }
      if (game.time > announceUntil) $('announcement').textContent = '';
      sync(); if (game.done) finish();
    }
    renderer.draw(game, mode, ms / 1000, dt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
$('start').disabled = true;
$('start').textContent = '무궁이와 무진이를 불러오는 중…';
const fontReady = document.fonts.load('400 20px "KERIS KEDU"', '무궁이 아이디어 캐치 콤보 0123456789').then(faces => {
  if (!faces.length || !document.fonts.check('400 20px "KERIS KEDU"')) throw new Error('FONT_LOAD_FAILED');
});
Promise.all([renderer.ready, fontReady]).then(() => {
  $('start').disabled = false;
  $('start').innerHTML = '아이디어 모으러 가기 <span>PLAY</span>';
}).catch(error => {
  console.error('Game asset loading failed', error);
  $('start').disabled = false;
  $('start').textContent = '다시 불러오기';
  $('start').onclick = () => location.reload();
  $('start').textContent = '게임 자료 로딩 실패 · 다시 불러오기';
});
