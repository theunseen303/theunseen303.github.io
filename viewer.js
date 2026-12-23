(() => {
  'use strict';
  const dialog = document.querySelector('.art-viewer');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const items = [...document.querySelectorAll('a[data-expand]')];
  const image = dialog.querySelector('.viewer-stage img');
  const title = dialog.querySelector('#viewer-title');
  const closeBtn = dialog.querySelector('.viewer-close');
  const prev = dialog.querySelector('.viewer-prev');
  const next = dialog.querySelector('.viewer-next');
  const count = dialog.querySelector('.viewer-count');
  const original = dialog.querySelector('.viewer-original');
  const stage = image.parentElement;
  const zoom = dialog.querySelector('.viewer-zoom');
  function setZoom(active) {
    zoom.setAttribute('aria-pressed',String(active));
    zoom.textContent = active ? 'Fit' : 'Zoom in';
    stage.classList.toggle('magnified',active);
    stage.scrollLeft = active ? (stage.scrollWidth-stage.clientWidth)/2 : 0;
    stage.scrollTop = active ? (stage.scrollHeight-stage.clientHeight)/2 : 0;
  }
  zoom.addEventListener('click',()=>setZoom(!stage.classList.contains('magnified')));
  let opener, index = -1, closing = false, token = 0;
  let flight, slide, posterMap;
  function removePosterMap() { posterMap?.remove(); posterMap=null; }
  function showPosterMap(source) {
    const map=source?.parentElement.querySelector('.poster-site-map');
    if(!map) return;
    posterMap=map.cloneNode(true);
    posterMap.querySelectorAll('a').forEach(a=>a.setAttribute('tabindex','0'));
    image.parentElement.append(posterMap);
  }
  const live = () => document.documentElement.classList.contains('motion-ready') && !matchMedia('(prefers-reduced-motion: reduce)').matches && !!Element.prototype.animate;

  function visibleBox(node) {
    if (!node || !node.naturalWidth || !node.naturalHeight) return null;
    const r = node.getBoundingClientRect();
    const ratio = node.naturalWidth / node.naturalHeight;
    const width = Math.min(r.width,r.height*ratio), height = width/ratio;
    return width > 8 && height > 8 ? { x:r.left+(r.width-width)/2,y:r.top+(r.height-height)/2,width,height } : null;
  }
  const thumb = (a) => a.closest('.project,.case-figure')?.querySelector('.art img');
  function seen(box) { return box && box.x>=0 && box.y>=0 && box.x+box.width<=innerWidth && box.y+box.height<=innerHeight; }
  function clearFlight() { if (flight) flight.remove(); flight=null; image.style.visibility=''; }
  function morph(from,to,src,done) {
    clearFlight();
    const ghost = new Image();
    ghost.src=src; ghost.alt=''; ghost.className='viewer-flight';
    Object.assign(ghost.style,{left:to.x+'px',top:to.y+'px',width:to.width+'px',height:to.height+'px'});
    dialog.append(ghost);
    flight=ghost; image.style.visibility='hidden';
    const scale=from.width/to.width;
    const anim=ghost.animate([
      {transform:'translate3d('+(from.x-to.x)+'px,'+(from.y-to.y)+'px,0) scale('+scale+')'},
      {transform:'translate3d(0,0,0) scale(1)'}
    ],{duration:350,easing:'cubic-bezier(.19,.75,.25,1)'});
    anim.finished.catch(()=>{}).then(()=>{if(flight!==ghost)return;clearFlight();done?.();});
  }
  async function render(i, opening, from) {
    setZoom(false);
    const id=++token;
    clearFlight(); removePosterMap(); slide?.cancel();
    const direction=i>=index?1:-1;
    index=i;
    const a=items[i],source=thumb(a);
    title.textContent=a.dataset.title||'Artwork';
    count.textContent=(i+1)+' / '+items.length;
    original.href=a.href;
    prev.disabled=i===0; next.disabled=i===items.length-1;
    if(document.activeElement?.disabled) closeBtn.focus();
    image.alt=source?.alt||title.textContent;
    image.src=a.href;
    try { await image.decode(); } catch {}
    if(!dialog.open || closing || id!==token)return;
    const target=visibleBox(image);
    const linkArtwork=()=>{if(dialog.open&&!closing&&id===token)showPosterMap(source);};
    if(live()&&opening&&seen(from)&&target) morph(from,target,a.href,linkArtwork);
    else if(live()) {
      slide=image.animate([{opacity:.48,transform:'translateX('+(direction*13)+'px) scale(.96)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.65,.3,1)'});
      slide.finished.then(linkArtwork,()=>{});
    } else linkArtwork();
  }
  function close() {
    if(!dialog.open||closing)return;
    setZoom(false);
    closing=true;
    removePosterMap();
    token++;
    const from=visibleBox(image),to=visibleBox(thumb(opener));
    if(live()&&items[index]===opener&&from&&seen(to)) morph(from,to,image.src,()=>dialog.close());
    else dialog.close();
  }
  items.forEach((a,i)=>{
    a.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
      event.preventDefault();
      opener=a; closing=false;
      const from=visibleBox(thumb(a));
      dialog.showModal();
      closeBtn.focus();
      render(i,true,from);
    });
  });
  closeBtn.addEventListener('click',close);
  prev.addEventListener('click',()=>{if(index>0&&!closing)render(index-1,false);});
  next.addEventListener('click',()=>{if(index<items.length-1&&!closing)render(index+1,false);});
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  dialog.addEventListener('close',()=>{
    clearFlight(); removePosterMap(); slide?.cancel();
    image.removeAttribute('src');
    index=-1; closing=false; opener?.focus({preventScroll:true});
  });
  dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
  dialog.addEventListener('keydown',event=>{
    if(closing)return;
    if(event.key==='ArrowRight'&&index<items.length-1){event.preventDefault();render(index+1,false);}
    if(event.key==='ArrowLeft'&&index>0){event.preventDefault();render(index-1,false);}
  });
})();
