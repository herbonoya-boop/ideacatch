// Pointer press fires immediately; a later compatibility click must not move twice.
export function bindPress(button,action){
  const pointers=new Set();
  const down=event=>{
    if(event.pointerType==='mouse' && event.button!==0)return;
    event.preventDefault();
    if(pointers.has(event.pointerId))return;
    pointers.add(event.pointerId);
    try{button.setPointerCapture?.(event.pointerId);}catch{}
    action();
  };
  const release=event=>pointers.delete(event.pointerId);
  const click=event=>{if(event.detail===0)action();};
  button.addEventListener('pointerdown',down);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,release);
  button.addEventListener('click',click);
  return ()=>pointers.clear();
}
