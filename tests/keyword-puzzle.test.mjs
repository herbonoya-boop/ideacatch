import test from 'node:test';
import assert from 'node:assert/strict';
import {puzzlePiece,puzzleState,renderPuzzle,CI_URL} from '../src/keyword-puzzle.js';
import {KEYWORDS} from '../src/keywords.js';
import {Game} from '../src/engine.js';

test('100 keyword pieces cover the 10 by 10 board and have finite interlocking paths',()=>{
  assert.equal(KEYWORDS.length,100);
  const pieces=KEYWORDS.map((_,index)=>puzzlePiece(index));
  assert.equal(new Set(pieces.map(p=>`${p.x},${p.y}`)).size,100);
  for(const piece of pieces){assert.ok(piece.path.endsWith('Z'));assert.ok(!/NaN|Infinity/.test(piece.path));assert.match(piece.path,/C/);}
  assert.deepEqual([pieces[0].x,pieces[0].y,pieces[99].x,pieces[99].y],[0,0,900,900]);
  assert.throws(()=>puzzlePiece(-1),RangeError);assert.throws(()=>puzzlePiece(100),RangeError);
});
test('partial words do not unlock a visible piece until their keyword is fully completed',()=>{
  const game=new Game(1);assert.equal(puzzleState(game,0).complete,false);
  game.keywordCounts[0][0]=3;assert.equal(puzzleState(game,0).collected,1);assert.equal(puzzleState(game,0).complete,false);
  game.keywordCounts[0]=game.keywordCounts[0].map(()=>1);game.completedKeywords.push(0);
  const state=puzzleState(game,0);assert.equal(state.complete,true);assert.equal(state.collected,state.total);
  assert.equal(puzzleState(game,1).complete,false);
});
test('rendered pieces use the supplied CI and open exactly their own keyword with keyboard support',()=>{
  const previous=globalThis.document;
  class Node{
    constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.events={};}
    setAttribute(k,v){this.attrs[k]=String(v);}append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this.children=nodes;}
    addEventListener(type,handler){this.events[type]=handler;}focus(){this.events.focus?.();}
  }
  globalThis.document={createElementNS:(_,tag)=>new Node(tag)};
  try{
    const game=new Game(1);game.completedKeywords=[0,99];const container=new Node('div'),opened=[];
    renderPuzzle(container,game,index=>opened.push(index));
    const board=container.children[0],defs=board.children[0],groups=board.children.filter(node=>node.attrs.role==='button');
    assert.equal(groups.length,100);assert.equal(defs.children[0].children[1].attrs.href,CI_URL);assert.equal(CI_URL,'/assets/Ci.png');
    assert.equal(groups.filter(group=>group.attrs.class==='puzzle-piece complete').length,2);
    assert.ok(groups[0].children.every(node=>node.tag!=='text'));
    assert.ok(groups[1].children.every(node=>node.tag!=='use'));
    assert.equal(groups[1].children.filter(node=>node.tag==='text').length,1);
    assert.equal(groups[1].children.find(node=>node.tag==='text').textContent,'02');
    assert.equal(defs.children[0].children.at(-1).textContent,'무궁의 건강, 100년의 신뢰');
    assert.equal(board.children.filter(node=>node.tag==='text').length,0);
    assert.equal(defs.children.length,101);
    groups[0].events.click();groups[99].events.click();assert.deepEqual(opened,[0,99]);
    let prevented=0,stopped=0;const event={key:'ArrowRight',preventDefault(){prevented++;},stopPropagation(){stopped++;}};
    groups[0].events.keydown(event);assert.equal(groups[1].attrs.tabindex,'0');assert.equal(groups[0].attrs.tabindex,'-1');
    groups[1].events.keydown({...event,code:'Space',repeat:false});assert.deepEqual(opened,[0,99,1]);
    groups[1].events.keydown({...event,code:'Space',repeat:true});assert.deepEqual(opened,[0,99,1]);
    assert.equal(prevented,3);assert.equal(stopped,3);
  }finally{globalThis.document=previous;}
});
test('red remains random while blue is late-year route assistance and timer stays absent',()=>{
  for(const level of [0,3,7]){
    const game=new Game(42);game.level=level;let red=0,blue=0,normal=0;
    for(let n=0;n<2500;n++){
      game.items=[];game.spawnItem('bulb');const item=game.items[0];
      assert.notEqual(item.bulbColor,'black');if(item.rainbow)continue;normal++;
      if(item.bulbColor==='red')red++;if(item.bulbColor==='blue')blue++;
    }
  assert.ok(Math.abs(red/normal-.12)<.035);
  if(level<3)assert.equal(blue,0);else assert.ok(blue>0 && blue/normal<.07);
  }
});
