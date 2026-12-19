(() => {
  const frame=document.querySelector('.portrait-depth');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(pointer:fine) and (hover:hover)');
  let raft=0;
  const reset=()=>{
    frame?.style.removeProperty('--portrait-x');
    frame?.style.removeProperty('--portrait-y');
    if(raft){cancelAnimationFrame(raft);raft=0;}
  };
  frame?.addEventListener('pointerleave',reset);
  reduced.addEventListener('change',reset);
  frame?.addEventListener('pointermove',event=>{
    if(!fine.matches||reduced.matches||event.pointerType!=='mouse'||!document.documentElement.classList.contains('motion-ready'))return;
    const x=event.clientX,y=event.clientY;
    if(raft)cancelAnimationFrame(raft);
    raft=requestAnimationFrame(()=>{
      raft=0;
      const r=frame.getBoundingClientRect();
      frame.style.setProperty('--portrait-y',Math.max(-1.6,Math.min(1.6,((x-r.left)/r.width-.5)*3.2))+'deg');
      frame.style.setProperty('--portrait-x',Math.max(-1.3,Math.min(1.3,((y-r.top)/r.height-.5)*-2.6))+'deg');
    });
  },{passive:true});
  const copy=document.querySelector('[data-copy-brief]');
  const content=document.querySelector('.brief-template');
  const status=document.querySelector('.contact-status');
  if(copy&&content&&status)copy.addEventListener('click',async()=>{
    try{
      if(!navigator.clipboard?.writeText)throw Error('No clipboard');
      await navigator.clipboard.writeText(content.value);
      status.textContent='Project brief copied.';
    }catch{
      content.hidden=false;content.focus();content.select();
      status.textContent='The brief is selected. Press Ctrl+C or use Copy.';
    }
  });
})();


(() => {
  const button=document.querySelector('[data-copy-email]');
  if(!button) return;
  const row=button.parentElement;
  const status=row.querySelector('.email-copy-status');
  const manual=row.querySelector('.email-copy-manual');
  button.hidden=false;
  button.addEventListener('click',async()=>{
    const address=button.dataset.copyEmail;
    const copied=()=>{manual.hidden=true;status.textContent='Email copied.';};
    status.textContent='';
    try {
      if(navigator.clipboard?.writeText){
        await navigator.clipboard.writeText(address);
        copied();
        return;
      }
    } catch {}
    manual.hidden=false;
    manual.focus({preventScroll:true});
    manual.select();
    try {
      if(document.execCommand?.('copy')){
        button.focus({preventScroll:true});
        copied();
        return;
      }
    } catch {}
    status.textContent='Select Copy, or press Ctrl+C.';
  });
})();
