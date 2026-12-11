export function bindButtonSounds(root,play){
  const press=event=>{
    const button=event.target?.closest?.('button');
    if(!button || button.disabled || button.getAttribute('aria-disabled')==='true')return;
    if(event.type==='pointerdown' && event.button!==undefined && event.button!==0)return;
    // Pointer feedback happens on press; click(detail=0) covers keyboard and
    // accessibility activation without a second sound on the generated click.
    if(event.type==='click' && event.detail!==0)return;
    play();
  };
  root.addEventListener('pointerdown',press,{capture:true,passive:true});
  root.addEventListener('click',press,{capture:true});
}
