import {COMPANY_CLUSTERS} from './company-clusters.js';
import {KEYWORDS} from './keywords.js';
import {IDEA_DESCRIPTIONS} from './idea-descriptions.js';
const NS='http://www.w3.org/2000/svg';
export function companyNetworkState(game){
  const complete=new Set(game.completedKeywords);
  const companies=COMPANY_CLUSTERS.map(company=>{
    const count=company.indices.filter(index=>complete.has(index)).length;
    return {...company,count,total:company.indices.length,progress:count/company.indices.length,lit:count===company.indices.length};
  });
  return {companies,lit:companies.filter(company=>company.lit).length,complete:companies.every(company=>company.lit)};
}
export function satellitePosition(index,total=12){
  const angle=-Math.PI/2+index*Math.PI*2/total;
  return {x:500+370*Math.cos(angle),y:460+370*Math.sin(angle),ux:Math.cos(angle),uy:Math.sin(angle)};
}
function svg(tag,attrs={},text){
  const node=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  if(text!==undefined)node.textContent=text;return node;
}
const names={pharma:['동아','제약'],st:['동아','에스티'],stpharm:['에스티팜'],btgen:['비티젠'],otsuka:['동아','오츠카'],ecopack:['동아','에코팩'],logis:['용마','로지스'],chammed:['동아','참메드'],dai:['디에이아이','DAI'],aven:['아벤','종합건설'],shindong:['한국','신동공업'],abtis:['앱티스']};
export function renderCompanyNetwork(container,game,open){
  const state=companyNetworkState(game);container.replaceChildren();container.className='company-network';
  const board=svg('svg',{viewBox:'0 0 1000 980',role:'group','aria-label':`12개 회사의 미래 연결 지도 · ${state.lit}개 회사 완성`,class:state.complete?'network-all-lit':''});
  const defs=svg('defs');
  for(const [id,colors] of [['network-glass-off',['#f7f9fc','#dce3ed','#c4cfdc']],['network-glass-on',['#fffef3','#fff2ac','#efbd55']]]){
    const gradient=svg('radialGradient',{id,cx:'38%',cy:'28%',r:'75%'});
    colors.forEach((color,index)=>gradient.append(svg('stop',{offset:`${index*50}%`,'stop-color':color})));
    defs.append(gradient);
  }
  board.append(defs);
  board.append(svg('circle',{cx:500,cy:460,r:370,class:'network-orbit'}));
  state.companies.forEach((company,index)=>{
    const {x,y,ux,uy}=satellitePosition(index);
    board.append(svg('path',{d:`M${500+ux*172} ${460+uy*172}L${x-ux*76} ${y-uy*76}`,class:`network-link ${company.lit?'lit':company.count?'partial':''}`,style:`--company:${company.color};--progress:${company.progress}` }));
    if(company.lit)board.append(svg('path',{d:`M${500+ux*172} ${460+uy*172}L${x-ux*76} ${y-uy*76}`,class:'network-current','aria-hidden':'true'}));
  });
  const center=svg('g',{class:`network-center ${state.complete?'lit':''}`});
  center.append(svg('circle',{cx:500,cy:460,r:170,class:'network-center-halo'}));
  center.append(svg('circle',{cx:500,cy:460,r:153,class:'network-center-disc'}));
  center.append(svg('text',{x:500,y:332,'text-anchor':'middle',class:'network-center-eyebrow'},'OUR CONNECTED FUTURE'));
  center.append(svg('image',{href:'/assets/Ci.png',x:422,y:348,width:156,height:156,preserveAspectRatio:'xMidYMid meet',class:'network-ci'}));
  center.append(svg('text',{x:500,y:542,'text-anchor':'middle',class:'network-group-name'},'동아쏘시오그룹'));
  center.append(svg('text',{x:500,y:589,'text-anchor':'middle',class:'network-center-count'},`${state.lit} / 12`));
  center.append(svg('text',{x:500,y:617,'text-anchor':'middle',class:'network-center-caption'},'회사의 빛이 연결됐어요'));
  board.append(center);
  const buttons=[];
  state.companies.forEach((company,index)=>{
    const {x,y}=satellitePosition(index);
    const node=svg('g',{class:`network-company ${company.lit?'lit':company.count?'partial':'unlit'}`,transform:`translate(${x} ${y})`,style:`--company:${company.color}`,tabindex:index===0?0:-1,role:'button','aria-haspopup':'dialog','aria-label':`${company.name}, 키워드 ${company.count}/${company.total} 완성, 눌러서 모든 아이디어 보기`});
    node.append(svg('circle',{r:85,class:'network-bulb-aura','aria-hidden':'true'}));
    node.append(svg('circle',{r:77,class:'network-bulb-aura-inner','aria-hidden':'true'}));
    node.append(svg('circle',{r:75,class:'network-node-hit'}));
    node.append(svg('circle',{r:67,class:'network-node-fill'}));
    node.append(svg('circle',{r:68,class:'network-progress-track'}));
    node.append(svg('circle',{r:68,pathLength:100,'stroke-dasharray':`${company.progress*100} 100`,transform:'rotate(-90)',class:'network-progress'}));
    node.append(svg('path',{d:'M-40 -37Q-28 -53 -10 -54',class:'network-glass-shine','aria-hidden':'true'}));
    node.append(svg('path',{d:'M-14 -39L-8 -29L0 -39L8 -29L14 -39',class:'network-filament','aria-hidden':'true'}));
    node.append(svg('rect',{x:-22,y:60,width:44,height:21,rx:6,class:'network-bulb-base','aria-hidden':'true'}));
    node.append(svg('path',{d:'M-17 67H17M-17 74H17',class:'network-bulb-thread','aria-hidden':'true'}));
    const lines=names[company.id]??[company.name];
    lines.forEach((line,n)=>node.append(svg('text',{x:0,y:lines.length===1?11:-8+n*36,'text-anchor':'middle',class:`network-company-name${company.id==='dai' && n===0?' compact':''}`},line)));
    node.append(svg('rect',{x:-65,y:89,width:130,height:37,rx:18,class:'network-count-pill'}));
    node.append(svg('text',{x:0,y:115,'text-anchor':'middle',class:'network-company-count'},`${company.lit?'ON':'OFF'}  ${company.count}/${company.total}`));
    node.append(svg('title',{},`${company.name} · ${company.theme} · ${company.lit?'모든 아이디어 완성':`${Math.round(company.progress*100)}% 달성`}`));
    const select=()=>open(company,node);
    node.addEventListener('click',select);
    node.addEventListener('focus',()=>buttons.forEach(button=>button.setAttribute('tabindex',button===node?0:-1)));
    node.addEventListener('keydown',event=>{
      if(['Enter','Space'].includes(event.code)){event.preventDefault();event.stopPropagation();if(!event.repeat)select();return;}
      let next=null;
      if(['ArrowRight','ArrowDown'].includes(event.key))next=(index+1)%12;
      if(['ArrowLeft','ArrowUp'].includes(event.key))next=(index+11)%12;
      if(event.key==='Home')next=0;if(event.key==='End')next=11;
      if(next!==null){event.preventDefault();event.stopPropagation();buttons[next].focus();}
    });
    buttons.push(node);board.append(node);
  });
  container.append(board);
  const status=document.createElement('p');status.className='network-message';status.textContent=state.complete?'12개의 빛이 모여, 동아의 100주년을 밝혔어요!':'회사를 누르면 내가 모은 아이디어를 볼 수 있어요.';container.append(status);
  const slogan=document.createElement('p');slogan.className='network-slogan';slogan.textContent='무궁의 건강, 100년의 신뢰';container.append(slogan);
  return state;
}
export function renderCompanyKeywords(dialog,game,company,origin){
  const completed=new Set(game.completedKeywords),count=company.indices.filter(index=>completed.has(index)).length;
  dialog.classList.add('network-company-dialog');dialog.style.setProperty('--company',company.color);
  dialog.querySelector('#company-title').textContent=company.name;
  dialog.querySelector('#company-theme').textContent=company.theme;
  dialog.querySelector('.company-detail-note').textContent=`이번 도전에서 ${count} / ${company.indices.length}개 완성 · 키워드를 누르면 설명을 볼 수 있어요.`;
  const list=dialog.querySelector('#company-ideas');list.replaceChildren();
  // Keep a stable company order, including unfinished ideas, so exploration is easy.
  for(const index of company.indices){
    const li=document.createElement('li');li.className=completed.has(index)?'idea-lit':'idea-unlit';
    const details=document.createElement('details'),summary=document.createElement('summary');
    const badge=document.createElement('span');badge.className='idea-status';badge.textContent=completed.has(index)?'완성':'미완성';
    const word=document.createElement('strong');word.textContent=KEYWORDS[index];summary.append(badge,word);
    const description=document.createElement('p');description.textContent=IDEA_DESCRIPTIONS[index];
    details.append(summary,description);li.append(details);list.append(li);
  }
  dialog.querySelector('button.primary').textContent='12개 회사로 돌아가기';
  if(origin)dialog.onclose=()=>origin.focus();
  if(!dialog.open)dialog.showModal();
}
