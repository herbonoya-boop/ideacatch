import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {COMPANY_CLUSTERS} from '../src/company-clusters.js';
import {companyNetworkState,satellitePosition,renderCompanyNetwork,renderCompanyKeywords} from '../src/company-network.js';
class Node{
  constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.events={};this.classList={add(){}};this.style={setProperty(){}};}
  setAttribute(key,value){this.attrs[key]=String(value);}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  addEventListener(type,fn){this.events[type]=fn;}
  focus(){this.events.focus?.();}
}
function withDocument(fn){const previous=globalThis.document;globalThis.document={createElementNS:(_,tag)=>new Node(tag),createElement:tag=>new Node(tag)};try{fn();}finally{globalThis.document=previous;}}
test('company progress is normalized and group CI only lights when every company is complete',()=>{
  const g=new Game(1);let state=companyNetworkState(g);assert.equal(state.companies.length,12);assert.equal(state.lit,0);assert.equal(state.complete,false);
  const company=COMPANY_CLUSTERS[0];g.completedKeywords=[company.indices[0]];
  state=companyNetworkState(g);assert.equal(state.companies[0].progress,1/company.indices.length);assert.equal(state.lit,0);
  g.completedKeywords=[...company.indices];state=companyNetworkState(g);assert.equal(state.lit,1);assert.equal(state.complete,false);
  g.completedKeywords=Array.from({length:100},(_,i)=>i);state=companyNetworkState(g);assert.equal(state.lit,12);assert.equal(state.complete,true);
  g.completedKeywords.pop();assert.equal(companyNetworkState(g).complete,false);
});
test('twelve satellite hit areas stay in bounds and never overlap',()=>{
  const points=Array.from({length:12},(_,i)=>satellitePosition(i));
  for(const [i,p] of points.entries()){
    assert.ok(p.x>=75 && p.x<=925 && p.y>=75 && p.y<=865);
    for(const q of points.slice(i+1))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>150);
  }
});
test('all companies including unlit AbTis open by touch and keyboard',()=>withDocument(()=>{
  const container=new Node('div'),opened=[];
  renderCompanyNetwork(container,new Game(1),(company)=>opened.push(company.id));
  const board=container.children[0],buttons=board.children.filter(node=>node.attrs.role==='button');
  assert.equal(buttons.length,12);assert.equal(board.children.filter(node=>node.attrs.class?.includes('network-link')).length,12);
  buttons[0].events.click();buttons[11].events.click();assert.deepEqual(opened,['pharma','abtis']);
  let prevented=0;buttons[11].events.keydown({key:'ArrowRight',preventDefault(){prevented++;},stopPropagation(){}});
  assert.equal(buttons[0].attrs.tabindex,'0');
  buttons[0].events.keydown({code:'Space',repeat:false,preventDefault(){prevented++;},stopPropagation(){}});
  assert.equal(opened.at(-1),'pharma');assert.equal(prevented,2);
}));
test('electric current appears only for completed company bulbs and all bulbs retain labels',()=>withDocument(()=>{
  const g=new Game(1),container=new Node('div');
  g.completedKeywords=[...COMPANY_CLUSTERS[0].indices];
  renderCompanyNetwork(container,g,()=>{});
  const board=container.children[0];
  assert.equal(board.children.filter(node=>node.attrs.class==='network-current').length,1);
  const buttons=board.children.filter(node=>node.attrs.role==='button');
  assert.equal(buttons.filter(node=>node.attrs.class==='network-company lit').length,1);
  for(const node of buttons){assert.ok(node.children.some(child=>child.attrs.class==='network-bulb-base'));assert.ok(node.children.some(child=>child.attrs.class==='network-filament'));}
  assert.ok(buttons[0].children.some(node=>node.textContent?.startsWith('ON')));
  assert.ok(buttons[1].children.some(node=>node.textContent?.startsWith('OFF')));
  g.completedKeywords=[];renderCompanyNetwork(container,g,()=>{});
  assert.equal(container.children[0].children.filter(node=>node.attrs.class==='network-current').length,0);
}));
test('company detail lists every completed and unfinished keyword with a description',()=>withDocument(()=>{
  const elements=new Map(),dialog=new Node('dialog');dialog.querySelector=key=>{if(!elements.has(key))elements.set(key,new Node('div'));return elements.get(key);};dialog.showModal=()=>{dialog.open=true;};
  const g=new Game(1),company=COMPANY_CLUSTERS[0];g.completedKeywords=[company.indices[0]];
  renderCompanyKeywords(dialog,g,company);
  const list=elements.get('#company-ideas');assert.equal(list.children.length,company.indices.length);
  assert.equal(list.children[0].className,'idea-lit');assert.equal(list.children[1].className,'idea-unlit');
  for(const li of list.children){const details=li.children[0];assert.equal(details.tag,'details');assert.ok(details.children[1].textContent.length>15);}
  assert.equal(dialog.open,true);
}));
