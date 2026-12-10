import {KEYWORDS,isKeywordLetter} from './keywords.js';
import {companyForKeyword} from './company-clusters.js';
import {IDEA_DESCRIPTIONS} from './idea-descriptions.js';
const NS='http://www.w3.org/2000/svg';
export const CI_URL='/assets/Ci.png';
export function puzzlePiece(index){
  if(!Number.isInteger(index) || index<0 || index>=100)throw new RangeError('Invalid keyword piece');
  const row=Math.floor(index/10),col=index%10,x=col*100,y=row*100;
  const parity=(r,c)=>(r+c)%2?1:-1;
  const edge=(sx,sy,dx,dy,sign)=>{
    const point=(t,h)=>`${sx+dx*t+dy/100*h} ${sy+dy*t-dx/100*h}`;
    if(!sign)return `L${point(1,0)}`;
    const depth=sign*14;
    return `L${point(.35,0)}C${point(.43,0)} ${point(.37,depth)} ${point(.5,depth)}C${point(.63,depth)} ${point(.57,0)} ${point(.65,0)}L${point(1,0)}`;
  };
  return {index,x,y,path:`M${x} ${y}${edge(x,y,100,0,row?parity(row,col):0)}${edge(x+100,y,0,100,col<9?parity(row,col+1):0)}${edge(x+100,y+100,-100,0,row<9?-parity(row+1,col):0)}${edge(x,y+100,0,-100,col?-parity(row,col):0)}Z`};
}
export function puzzleState(game,index){
  const counts=game.keywordCounts[index],collected=counts.filter(n=>n>0).length;
  return {complete:game.completedKeywords.includes(index),collected,total:counts.length};
}
function svg(name,attrs={}){
  const node=document.createElementNS(NS,name);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);return node;
}
export function renderPuzzle(container,game,open){
  container.replaceChildren();container.className='ci-puzzle';
  const board=svg('svg',{viewBox:'-2 -2 1004 1004',role:'group','aria-label':'CI와 무궁의 건강, 100년의 신뢰 문구를 완성하는 아이디어 퍼즐'});
  const defs=svg('defs'),art=svg('g',{id:'puzzle-ci-art'});
  art.append(svg('rect',{x:0,y:0,width:1000,height:1000,fill:'#fff'}));
  art.append(svg('image',{href:CI_URL,x:80,y:0,width:840,height:840,preserveAspectRatio:'xMidYMid meet'}));
  const wordmark=svg('text',{x:500,y:945,'text-anchor':'middle',class:'ci-wordmark'});
  wordmark.textContent='무궁의 건강, 100년의 신뢰';art.append(wordmark);
  defs.append(art);board.append(defs);
  const pieces=[],visibleIndices=[];
  KEYWORDS.forEach((keyword,index)=>{
    const {x,y,path}=puzzlePiece(index),state=puzzleState(game,index),company=companyForKeyword(index);
    const clip=svg('clipPath',{id:`keyword-clip-${index}`,clipPathUnits:'userSpaceOnUse'});clip.append(svg('path',{d:path}));defs.append(clip);
    const group=svg('g',{class:`puzzle-piece ${state.complete?'complete':'incomplete'}`,tabindex:pieces.length===0?0:-1,role:'button','aria-label':`${index+1}. ${company.name}, ${keyword}, ${state.complete?'완성':'미완성'}`,'aria-haspopup':'dialog'});
    if(state.complete)group.append(svg('use',{href:'#puzzle-ci-art','clip-path':`url(#keyword-clip-${index})`,class:'puzzle-art'}));
    group.append(svg('path',{d:path,class:'puzzle-outline'}));
    const tooltip=svg('title');tooltip.textContent=`${company.name} · ${keyword} · ${state.complete?'완성':'미완성'}`;group.append(tooltip);
    if(!state.complete){
      const number=svg('text',{x:x+50,y:y+39,'text-anchor':'middle',class:'puzzle-number','aria-hidden':'true'});number.textContent=String(index+1).padStart(2,'0');
      const name=svg('text',{x:x+50,y:y+66,'text-anchor':'middle',class:'puzzle-keyword','aria-hidden':'true'});name.textContent=[...keyword].slice(0,4).join('');
      group.append(number,name);
    }
    const select=()=>open(index,group);
    group.addEventListener('click',select);
    group.addEventListener('focus',()=>pieces.forEach(piece=>piece.setAttribute('tabindex',piece===group?'0':'-1')));
    group.addEventListener('keydown',event=>{
      if(['Enter','Space'].includes(event.code)){event.preventDefault();event.stopPropagation();if(!event.repeat)select();return;}
      const moves={ArrowLeft:-1,ArrowRight:1,ArrowUp:-10,ArrowDown:10};
      let next=event.key==='Home'?0:event.key==='End'?pieces.length-1:null;
      if(moves[event.key]!==undefined){
        const delta=moves[event.key],target=index+delta;
        const candidates=visibleIndices.map((value,slot)=>({value,slot})).filter(item=>delta>0?item.value>index:item.value<index);
        next=candidates.reduce((best,item)=>best===null || Math.abs(item.value-target)<Math.abs(visibleIndices[best]-target)?item.slot:best,null);
        if(next===null)next=visibleIndices.indexOf(index);
      }
      if(next!==null){event.preventDefault();event.stopPropagation();pieces[next].focus();}
    });
    pieces.push(group);visibleIndices.push(index);board.append(group);
  });
  container.append(board);
}
export function openPuzzleKeyword(dialog,game,index,origin){
  const state=puzzleState(game,index),company=companyForKeyword(index);
  dialog.querySelector('[data-puzzle-company]').textContent=company.name;
  dialog.querySelector('[data-puzzle-company]').style.color=company.color;
  dialog.querySelector('[data-puzzle-number]').textContent=`IDEA ${String(index+1).padStart(3,'0')} / 100`;
  dialog.querySelector('[data-puzzle-status]').textContent=state.complete?'완성한 사업 아이디어':state.collected?'완성까지 조금 더!':'아직 밝히지 못한 아이디어';
  const title=dialog.querySelector('[data-puzzle-word]');title.replaceChildren();let letterIndex=0;
  for(const letter of KEYWORDS[index]){
    const glyph=document.createElement('span');glyph.textContent=letter;
    if(isKeywordLetter(letter))glyph.className=game.keywordCounts[index][letterIndex++]>0?'gathered':'uncollected';
    title.append(glyph);
  }
  dialog.querySelector('[data-puzzle-theme]').textContent=company.theme;
  dialog.querySelector('[data-puzzle-description]').textContent=IDEA_DESCRIPTIONS[index];
  dialog.querySelector('[data-puzzle-prev]').disabled=index===0;
  dialog.querySelector('[data-puzzle-next]').disabled=index===99;
  dialog.querySelector('[data-puzzle-prev]').onclick=()=>{if(index>0)openPuzzleKeyword(dialog,game,index-1);};
  dialog.querySelector('[data-puzzle-next]').onclick=()=>{if(index<99)openPuzzleKeyword(dialog,game,index+1);};
  if(!dialog.open)dialog.showModal();
  if(origin)dialog.onclose=()=>origin.focus();
  dialog.getAnimations().forEach(animation=>animation.cancel());
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  dialog.animate(reduced?[{opacity:0},{opacity:1}]:[{opacity:0,transform:'translateY(18px) scale(.78)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
}
