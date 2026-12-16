import './style.css';
import './puzzle.css';
import './company-network.css';
import helpContent from './help-content.html?raw';
import {paintHelpItems} from './help-items.js';
import {prepareHardcorePreview} from './hardcore-preview.js';
import { R, difficulty } from './config.js';
import {completedTarget,yearProgress} from './year-keywords.js';
import {bindRunSummary,renderRunSummary,formatDuration} from './run-summary.js';
import { KEYWORDS, isKeywordLetter } from './keywords.js';
import {companyForKeyword} from './company-clusters.js';
import {renderCompanyNetwork,renderCompanyKeywords} from './company-network.js';
import { Game } from './engine.js';
import { Renderer } from './render.js';
import { Audio,soundForGameEvent } from './audio.js';
import { LaneControl } from './controls.js';
import { savePracticeRun } from './leaderboard.js';
import {keywordProgress} from './keyword-progress.js';
import {bindDirectionalPad} from './directional-pad.js';
import {bindButtonSounds} from './button-sounds.js';
import {renderInventory,INVENTORY_ITEMS,inventorySlotForKey} from './inventory.js';
import {bindPress} from './press-input.js';
import {bindGameTouchGestures} from './touch-gestures.js';

const $ = id => document.getElementById(id);
document.querySelectorAll('.rules-list').forEach(list=>{list.innerHTML=helpContent;});
bindGameTouchGestures(document.querySelector('.game-shell'));
const renderer = new Renderer($('scene'));
const audio = new Audio();
let game = new Game();
const controls = new LaneControl(game);
let mode = 'intro', last = 0, accumulator = 0, count = 0, announceUntil = 0;
let stagePause = 0;
let hardcorePreview=false;
let best = 0, storageOK = true;

const number = n => n.toLocaleString('ko-KR');
const popup = document.createElement('div');
$('focus-card').append($('keyword-toast'));
popup.id = 'combo-popup';
popup.setAttribute('role', 'status');
popup.setAttribute('aria-live', 'polite');
$('hud').append(popup);
$('hud').append($('petal-lives'));
$('fall-effect-status').hidden=true;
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
  $('run-summary').hidden = mode !== 'summary';
  $('keyword-screen').hidden = mode!=='keywords';
  $('countdown').hidden = mode !== 'countdown';
  document.querySelector('footer').hidden = ['playing','countdown','keywords','summary'].includes(mode);
}
function begin(preview=false) {
  if (!renderer.assets) return;
  clearPointerStates.forEach(clear=>clear());
  audio.restartMusic();
  renderer.selectionAnimation?.cancel();
  renderer.canvas.style.transform='';renderer.selectionTransform=null;
  game = new Game(crypto.getRandomValues(new Uint32Array(1))[0]);
  hardcorePreview=preview;
  if(preview)prepareHardcorePreview(game);
  document.querySelector('.game-shell').dataset.preview=preview?'hardcore':'';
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
  const title=document.createElement('span');title.className='countdown-stage';title.textContent=`${difficulty(game.level).year}년 출발!`;
  const numeral=document.createElement('strong');numeral.className='countdown-number';numeral.textContent=value;
  stack.append(title,numeral);$('countdown').replaceChildren(stack);
}
const petalSvg = '<img src="/assets/flower-sprite.png" alt="" aria-hidden="true">';
const petals = Array.from({length:R.lives}, () => {
  const petal = document.createElement('span');
  petal.className = 'life-petal'; petal.innerHTML = petalSvg;
  $('petal-lives').querySelector('.petals').append(petal);
  return petal;
});
let lastJourneyScore = -1;
let lastFocusSignature='';
let lastHudState='';
function sync() {
  const boost=game.scoreMultiplier();
  const canRoll=!game.done && game.time>=game.rollReadyAt && game.time>=game.jumpUntil;
  const hudState=`${game.score}:${game.peak}:${game.lives}:${game.level}:${game.caught}:${game.completedKeywords.length}:${game.activeKeyword}:${boost}:${game.lane}:${canRoll}:${game.inventory.join(',')}`;
  if(hudState===lastHudState)return;
  lastHudState=hudState;
  renderInventory(document,game.inventory,game.lives<R.lives);
  $('move-down').classList.toggle('roll-cooling',!canRoll);
  $('move-down').setAttribute('aria-label',canRoll?'구르기 · 누른 채 좌우 방향을 함께 터치':'구르기 대기 중');
  $('score-multiplier').hidden=boost===1;$('score-multiplier').textContent=`×${boost}`;
  document.querySelector('.game-shell').dataset.redBoost=boost>1?'active':'';
  document.querySelector('.game-shell').dataset.stage = game.level;
  document.querySelector('.game-shell').dataset.era = game.level>=4?'night':game.level>=1?'sunset':'day';
  $('score').textContent = number(game.score);
  $('petal-lives').setAttribute('aria-label', `남은 꽃잎 ${game.lives}개`);
  $('life-count').textContent = `${game.lives} / ${R.lives}`;
  petals.forEach((petal,index) => {
    const remaining=game.lives-index;
    petal.classList.toggle('lost',remaining<=0);
  });
  const journeySignature=`${game.level}:${game.completedKeywords.length}:${game.peak}`;
  if (lastJourneyScore !== journeySignature) {
    lastJourneyScore = journeySignature;
    const progress=Math.min(1,(game.level+yearProgress(game))/6);
    const journey = {progress,percent:Math.round(progress*100),year:difficulty(game.level).year};
    const path = $('journey-progress');
    path.style.strokeDashoffset = 100 * (1 - journey.progress);
    $('journey-marker').style.left = `${3.75+92.5*journey.progress}%`;
    $('journey-label').textContent = journey.year>=2032 ? `${journey.year}년 · 미래는 계속!` : `${journey.year}년 · ${journey.percent}%`;
    $('journey-title').textContent = `2026년에서 2032년으로, 현재 ${journey.percent}% 진행`;
  }
  const next=difficulty(game.level+1);
  $('level').textContent = game.level<10?`${difficulty(game.level).year}년 · 다음 해까지 ${completedTarget(game.level)-game.completedKeywords.length}개`:`${difficulty(game.level).year}년 · 미래는 계속!`;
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
  clearPointerStates.forEach(clear=>clear());
  audio.stopMusic();
  let storage;
  try{storage=localStorage;}catch{storage={getItem(){throw new Error('unavailable')},setItem(){throw new Error('unavailable')}};}
  const board=savePracticeRun(storage,{id:crypto.randomUUID(),score:game.score,duration:Math.floor(game.time),character:game.character,createdAt:Date.now()},{preview:hardcorePreview});
  const ranking=$('ranking-rows');ranking.replaceChildren();
  board.top100.forEach(run=>{
    const row=document.createElement('tr');row.classList.toggle('current-run',run.current);
    for(const [index,value] of [`${run.rank}위`,`${characterNames[run.character]}${run.current?' · 이번 기록':' · 내 연습'}`,`${number(run.score)}점`].entries()){
      const cell=document.createElement('td');cell.textContent=value;row.append(cell);
      if(index===1 && run.duration!==undefined){const time=document.createElement('small');time.className='survival-time';time.textContent=`생존 ${formatDuration(run.duration)}`;cell.append(document.createElement('br'),time);}
    }
    if(run.current)row.setAttribute('aria-current','true');
    ranking.append(row);
  });
  $('rank-note').textContent=board.me?.rank>100?'이번 기록은 TOP 100 밖입니다.':'이 브라우저의 최근 5,000개 연습 기록 기준입니다.';
  if(hardcorePreview)$('rank-note').textContent='하드코어 체험 기록은 순위에 저장되지 않아요.';
  else if(!board.saved)$('rank-note').textContent+=' 기록 저장을 사용할 수 없어 이번 순위는 일시적으로 표시됩니다.';
  renderKeywordBoard();
  $('show-scoreboard').textContent='스코어보드 보기 →';
  renderer.draw(game,'playing',game.time,0);
  setMode('summary'); controls.reset();
  renderRunSummary(document,game);
  if(hardcorePreview)$('summary-pieces').textContent='하드코어 체험 · 점수와 아이디어 달성은 저장되지 않아요';
  const record = !hardcorePreview && game.score > best;
  if (record) {
    best = game.score;
    try { localStorage.setItem('idea-catch:practice-best', String(best)); }
    catch { storageOK = false; }
  }
  $('final-score').textContent = number(game.score);
  $('caught').textContent = game.caught;
  $('max-combo').textContent = game.maxCombo;
  $('bonus').textContent = number(game.bonus);
  $('keyword-bonus').textContent = `키워드 ${game.completedKeywords.length}개 완성 · +${number(game.keywordBonus)}점`;
  $('extra-bonus').textContent=`빨간 별 배율 추가 +${number(game.riskBonus)}점 (총점에 포함)`;
  $('record').textContent = record ? 'NEW BEST · 나의 연습 최고기록!' : `나의 최고기록 ${number(best)}점`;
  $('save-note').textContent = hardcorePreview?'하드코어 체험 · 기록 저장 안 함':storageOK ? '이 브라우저에 연습 기록을 저장했어요. 공식 랭킹은 추후 연결됩니다.' : '브라우저 저장을 사용할 수 없어 이번 기록은 저장되지 않았어요.';
  audio.effect('end');
}
function renderKeywordBoard(){
  $('keyword-screen').querySelector('h2').innerHTML='<span>12개의 빛으로, 동아의 미래를 밝혀요</span>';
  $('keyword-screen').querySelector('.keyword-guide').textContent='회사를 눌러 완성한 키워드와 미래 아이디어를 만나보세요';
  const network=renderCompanyNetwork($('collected-letters'),game,(company,origin)=>showCompanyIdeas(company,origin));
  $('letter-summary').textContent=`회사 ${network.lit} / 12 점등 · 아이디어 ${game.completedKeywords.length} / 100 완성 · +${game.keywordBonus}점`;
  if(hardcorePreview)$('letter-summary').textContent='전체 점등 체험 화면 · 실제 아이디어 달성 기록이 아니에요';
}
function fitKeywordHeading(){
  const heading=$('keyword-screen').querySelector('h2'),text=heading.querySelector('span');
  if(!text || $('keyword-screen').hidden)return;
  text.style.transform=`scaleX(${Math.min(1,heading.clientWidth/Math.max(1,text.scrollWidth))})`;
}
new ResizeObserver(()=>requestAnimationFrame(fitKeywordHeading)).observe($('keyword-screen'));
function showCompanyIdeas(company,origin){
  renderCompanyKeywords($('company-detail'),game,company,origin);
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
      if(event.source!=='magnet' || event.magnetLast)renderer.burst(event);
      if(event.source!=='magnet')audio.effect(soundForGameEvent(event,game.completedKeywords.length>=100), event.combo??game.combo);
      if(event.type==='catch' && (event.rainbow || event.bulbColor==='red'))renderer.specialPickup(event);
      if(event.type==='catch' && event.rainbow)renderer.celebrateKeyword(event.keywordIndex??0,2);
      if (event.type === 'hit') navigator.vibrate?.(35);
      if ([10,20,30].includes(event.combo)) audio.effect('level');
    } else if(event.type==='fallEffect'){
      if(event.source==='inventory')audio.effect(event.color==='red'?'speedup':'slowdown');
      if(event.color==='red'){
        sync();
        const badge=$('score-multiplier');badge.getAnimations().forEach(animation=>animation.cancel());
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)badge.animate([{transform:'scale(.9)'},{transform:'scale(1.15)',offset:.4},{transform:'scale(1)'}],{duration:320,easing:'ease-out'});
        continue;
      }
      comboPopup({combo:game.combo,extra:0});
      popup.querySelector('strong').textContent={red:'순간 가속!',blue:'천천히!'}[event.color];
      popup.querySelector('span').textContent='2초 동안 적용';
    } else if(event.type==='magnet'){
      renderer.magnetFeedback(event);if(!event.continuation)audio.effect('magnet');
    } else if(event.type==='freeze'){
      renderer.inventoryFeedback(event,'낙하 1초 멈춤!');audio.effect('timer');
    } else if(event.type==='fullHeal'){
      renderer.fullHeal(event);renderer.feedback('heal');audio.effect('rainbow');
    } else if(event.type==='inventory'){
      renderer.inventoryFeedback(event,`${INVENTORY_ITEMS[event.item].name} 보관!${event.discarded?' · 1번 교체':''}`);
      audio.effect('heal');
    } else if(event.type==='dodge'){
      renderer.dodge(event);audio.effect(game.completedKeywords.length>=100?'hardDodge':'dodge');
    } else if(event.type==='heal'){
      renderer.feedback('heal');
      comboPopup({combo:game.combo,extra:0});
      popup.querySelector('strong').textContent='꽃잎 회복!';
      popup.querySelector('span').textContent='목숨 +1';audio.effect('heal');
    } else if(event.type==='keywordComplete'){
      const rainbowCompletion=game.events.some(e=>e.type==='catch' && e.rainbow && e.keywordIndex===event.keywordIndex);
      if(!rainbowCompletion)renderer.celebrateKeyword(event.keywordIndex);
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
      if(!rainbowCompletion)audio.effect('keyword');
    } else if (event.type === 'level') {
      $('announcement').textContent = `${difficulty(event.level).year}년도 도달!`;
      $('announcement').getAnimations().forEach(animation=>animation.cancel());
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      $('announcement').animate(reduced?[{opacity:1},{opacity:1,offset:.85},{opacity:0}]:[
        {opacity:0,transform:'translateY(6px)'},
        {opacity:1,transform:'translateY(0)',offset:.15},
        {opacity:1,transform:'translateY(0)',offset:.8},
        {opacity:0,transform:'translateY(-6px)'},
      ],{duration:1900,easing:'ease-out',fill:'forwards'});
      announceUntil = game.time + 2;audio.effect('stage');
    }
  }
}
function showQuickStart(){if(renderer.assets)$('quick-start').showModal();}
const previewButton=document.createElement('button');previewButton.id='hardcore-preview';previewButton.type='button';previewButton.className='text-button';previewButton.textContent='하드코어 체험';previewButton.disabled=true;
$('help').before(previewButton);previewButton.onclick=()=>begin(true);
$('start').onclick = showQuickStart;
$('retry').onclick = showQuickStart;
$('confirm-start').onclick=()=>{$('quick-start').close();begin();};
$('cancel-start').onclick=()=>$('quick-start').close();
$('show-scoreboard').onclick = () => setMode('result');
bindRunSummary(document,setMode);
$('show-keywords').onclick = () => setMode('keywords');
$('home').onclick = () => { setMode('intro');audio.menuMusic(); renderer.resetEffects(); };
function showHelp(){clearPointerStates.forEach(clear=>clear());controls.reset();accumulator=0;$('instructions').showModal();}
$('help').onclick=showHelp;
$('help-icon').onclick=showHelp;
$('instructions').addEventListener('close',()=>{controls.reset();accumulator=0;last=0;});
function renderSound(enabled=false){
  $('sound').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m11 5-5 4H3v6h3l5 4V5Z"/>${enabled?'<path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>':'<path d="m16 9 5 6m0-6-5 6"/>'}</svg>`;
  $('sound').setAttribute('aria-pressed',String(enabled));
  $('sound').setAttribute('aria-label',enabled?'소리 끄기':'소리 켜기');
  $('sound').title=enabled?'소리 끄기':'소리 켜기';
}
renderSound(true);
audio.setEnabled(true).then(()=>renderSound(audio.enabled));
window.addEventListener('pointerdown',()=>audio.unlock(),{capture:true,passive:true});
window.addEventListener('keydown',()=>audio.unlock(),{capture:true});
bindButtonSounds(document,()=>audio.effect('click'));
$('sound').onclick = async () => {
  const enabled = await audio.toggle();
  renderSound(enabled);
  if(enabled)audio.effect('click');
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
function useInventory(slot){
  if(mode!=='playing' || stagePause>0 || $('instructions').open)return;
  game.events=[];
  if(game.useInventory(slot)){events();sync();}
}
for(let slot=0;slot<2;slot++)clearPointerStates.push(bindPress($(`inventory-${slot}`),()=>useInventory(slot)));
const padBindings=new Map();
for(const [id,code] of [['move-left','ArrowLeft'],['move-jump','ArrowUp'],['move-down','ArrowDown'],['move-right','ArrowRight']]){
  padBindings.set($(id),{down(){if(mode==='playing' && stagePause<=0){controls.keyUp(code);controls.keyDown(code);}},up(){controls.keyUp(code);}});
}
clearPointerStates.push(bindDirectionalPad(document.querySelector('.lane-controls'),padBindings));
let spaceHeld=false;
window.addEventListener('keydown', event => {
  if($('instructions').open)return;
  if(mode==='playing' && inventorySlotForKey(event.code??event.key)!==null){
    if(event.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
    event.preventDefault();if(!event.repeat)useInventory(inventorySlotForKey(event.code??event.key));return;
  }
  if(event.code==='Space' || event.key===' '){
    if(event.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
    const dialog=document.querySelector('dialog[open]');
    if(dialog && dialog!==$('quick-start'))return;
    event.preventDefault();
    if(event.repeat || spaceHeld)return;
    spaceHeld=true;
    if(dialog===$('quick-start'))$('confirm-start').click();
    else if(mode==='intro')showQuickStart();
    else if(mode==='keywords')setMode('result');
    else if(mode==='result')showQuickStart();
    else if(mode==='summary' && event.target?.closest?.('button'))event.target.closest('button').click();
    else if(mode==='playing' && stagePause<=0)controls.keyDown('Space');
    return;
  }
  if (mode === 'intro' && !$('instructions').open && !$('quick-start').open && ['ArrowLeft','ArrowRight'].includes(event.code)) {
    event.preventDefault();
    if (!event.repeat) selectCharacter(event.code === 'ArrowLeft' ? 'mugung' : 'mujin');
    return;
  }
  if (mode === 'playing' && stagePause <= 0 && controls.keyDown(event.code || event.key, event.repeat)) event.preventDefault();
});
window.addEventListener('keyup', event => {
  if($('instructions').open){spaceHeld=false;controls.reset();return;}
  if(event.code==='Space' || event.key===' '){spaceHeld=false;event.preventDefault();controls.keyUp('Space');}
  controls.keyUp(event.code || event.key);

});
window.addEventListener('blur', () => {spaceHeld=false;controls.reset();clearPointerStates.forEach(clear=>clear());});
// Only local practice pauses while hidden; official sessions need server-time rules.
document.addEventListener('visibilitychange', () => {
  last = 0; accumulator = 0; controls.reset();clearPointerStates.forEach(clear=>clear());
  if (document.hidden) {audio.pauseMusic();audio.ctx?.suspend();}
  else if (audio.enabled) audio.ctx?.resume().catch(() => {});
});
function frame(ms) {
  const dt = last ? Math.min((ms - last) / 1000, .25) : 0;
  last = ms;
  if (!document.hidden) {
    const helpOpen=$('instructions').open;
    if(helpOpen)audio.pauseMusic();else audio.tick(mode === 'playing',game.level,yearProgress(game));
    if(helpOpen){accumulator=0;}
    else if (mode === 'countdown') {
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
    if(mode!=='summary')renderer.draw(game, mode, ms / 1000, helpOpen?0:dt,mode==='playing'?accumulator:0);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
$('start').disabled = true;
$('start').textContent = '무궁이와 무진이를 불러오는 중…';
const fontReady = document.fonts.load('400 20px "KERIS KEDU"', '무궁이 아이디어 캐치 콤보 0123456789').then(faces => {
  if (!faces.length || !document.fonts.check('400 20px "KERIS KEDU"')) throw new Error('FONT_LOAD_FAILED');
});
const ciFontReady=document.fonts.load('700 20px "Pretendard"','무궁의 건강 100년의 신뢰').then(faces=>{
  if(!faces.length)throw new Error('PRETENDARD_LOAD_FAILED');
});
const popupFontReady=document.fonts.load('400 38px "Gunhami Talks"','×123 점수 콤보').then(faces=>{
  if(!faces.length)throw new Error('GUNHAMI_FONT_LOAD_FAILED');
});
const scoreFontReady=document.fonts.load('700 54px "PyeongChang Peace"','아이디어 캐치캐치 최종점수 0123456789').then(faces=>{
  if(!faces.length)throw new Error('SCORE_FONT_LOAD_FAILED');
});
Promise.all([renderer.ready, fontReady,ciFontReady,popupFontReady,scoreFontReady]).then(() => {
  paintHelpItems(document,renderer);
  previewButton.disabled=false;
  $('start').disabled = false;
  $('start').innerHTML = '아이디어 모으러 가기 <span>PLAY</span>';
}).catch(error => {
  console.error('Game asset loading failed', error);
  $('start').disabled = false;
  $('start').textContent = '다시 불러오기';
  $('start').onclick = () => location.reload();
  $('start').textContent = '게임 자료 로딩 실패 · 다시 불러오기';
});
