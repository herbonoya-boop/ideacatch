// Track physical fingers centrally so capture, slides and cancelled touches do
// not leave individual direction buttons stuck in a held state.
export function bindDirectionalPad(pad,bindings,host=window){
  const fingers=new Map();let cells=[];
  const measure=()=>{cells=[...pad.querySelectorAll('button')].map(button=>({button,rect:button.getBoundingClientRect()}));};
  const hit=event=>{
    const bounds=pad.getBoundingClientRect(),x=event.clientX,y=event.clientY;
    if(x<bounds.left || x>bounds.right || y<bounds.top || y>bounds.bottom)return null;
    let best=null,distance=Infinity;
    for(const cell of cells){
      const r=cell.rect,dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom),d=dx*dx+dy*dy;
      if(d<distance){distance=d;best=cell.button;}
    }
    return bindings.has(best)?best:null;
  };
  const leave=id=>{
    const button=fingers.get(id);fingers.delete(id);
    if(button && ![...fingers.values()].includes(button)){button.classList.remove('held');bindings.get(button).up();}
  };
  const enter=(id,button)=>{
    if(fingers.get(id)===button)return;
    leave(id);fingers.set(id,button);
    if(button){button.classList.add('held');bindings.get(button).down();}
  };
  const down=event=>{
    if(event.pointerType==='mouse' && event.button!==0)return;
    measure();const button=hit(event);if(!button)return;
    event.preventDefault();enter(event.pointerId,button);
    try{pad.setPointerCapture(event.pointerId);}catch{}
  };
  const move=event=>{if(!fingers.has(event.pointerId))return;event.preventDefault();enter(event.pointerId,hit(event));};
  const release=event=>leave(event.pointerId);
  const clear=()=>{for(const id of [...fingers.keys()])leave(id);cells=[];};
  pad.addEventListener('pointerdown',down);
  pad.addEventListener('pointermove',move);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(type,release);
  for(const type of ['pointerup','pointercancel'])host.addEventListener(type,release);
  host.addEventListener('blur',clear);
  pad.addEventListener('click',event=>{
    const button=event.target.closest?.('button');
    if(event.detail===0 && bindings.has(button)){bindings.get(button).down();bindings.get(button).up();}
  });
  return clear;
}
