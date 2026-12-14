export const INVENTORY_ITEMS={
  red:{name:'빨간 별',color:'#e61946',symbol:'★'},
  blue:{name:'파란 별',color:'#0069e0',symbol:'★'},
  fullPetal:{name:'전체 회복',color:'#9b21ce',symbol:'✿'},
  magnet:{name:'전구 자석',color:'#d52438',symbol:'🧲'},
  timer:{name:'1초 멈춤',color:'#233d65',symbol:'⏱'},
};
export function randomInventoryItem(level,rng){
  const pool=['red','magnet','timer'];
  if(level>=3)pool.push('blue');if(level>=4)pool.push('fullPetal');
  return pool[Math.floor(rng()*pool.length)];
}
export function renderInventory(root,inventory,canHeal=true){
  inventory.forEach((item,index)=>{
    const button=root.getElementById(`inventory-${index}`),info=INVENTORY_ITEMS[item];
    button.disabled=!info || (item==='fullPetal' && !canHeal);
    button.setAttribute('aria-label',info?`${index+1}번 ${info.name} 사용 · ${index===0?'A':'S'}키`:`${index+1}번 아이템 보관함 비어 있음`);
    if(button.dataset.item===(item??''))return;
    button.dataset.item=item??'';
    button.style.setProperty('--item-color',info?.color??'#b6b5ad');
    const symbol=button.querySelector('.inventory-symbol');
    symbol.textContent=info?'':'＋';
    if(info)symbol.innerHTML=`<img src="/assets/items/${item}.svg" width="34" height="34" alt="" aria-hidden="true">`;
    button.querySelector('.inventory-label').textContent=info?.name??'비어 있음';
  });
}
export function inventorySlotForKey(code){return ['KeyA','a','A'].includes(code)?0:['KeyS','s','S'].includes(code)?1:null;}
