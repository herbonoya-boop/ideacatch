export const INVENTORY_ITEMS={
  petal:{name:'꽃잎 +1',color:'#ee9ebd',symbol:'✿'},
  red:{name:'가속·배율',color:'#ec6d7f',symbol:'★'},
  blue:{name:'낙하 감속',color:'#78bce8',symbol:'★'},
  rainbow:{name:'키워드 전체',color:'#b798ea',symbol:'💡'},
};
export function randomInventoryItem(level,rng){
  const pool=level>=3?['petal','petal','red','blue','blue','rainbow']:['petal','petal','red','rainbow'];
  return pool[Math.floor(rng()*pool.length)];
}
export function renderInventory(root,inventory,canHeal=true){
  inventory.forEach((item,index)=>{
    const button=root.getElementById(`inventory-${index}`),info=INVENTORY_ITEMS[item];
    button.disabled=!info || (item==='petal' && !canHeal);
    button.setAttribute('aria-label',info?`${index+1}번 ${info.name} 사용 · 숫자 ${index+1}키`:`${index+1}번 아이템 보관함 비어 있음`);
    button.dataset.item=item??'';
    button.style.setProperty('--item-color',info?.color??'#b6b5ad');
    button.querySelector('.inventory-symbol').textContent=info?.symbol??'＋';
    button.querySelector('.inventory-label').textContent=info?.name??'비어 있음';
  });
}
