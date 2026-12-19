(() => {
  'use strict';
  const root = document.documentElement;
  const mouse = matchMedia('(hover:hover) and (pointer:fine)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const titles = [...document.querySelectorAll('.headline-lit')];
  if (!titles.length) return;
  const glowTitles = new Set(titles.filter(title => title.matches('#hero-title, #edit-title, #about-title, #contact-title')));
  const letters = new Map(titles.map(title => [title, [...title.querySelectorAll('.reveal-glyph')]]));
  const enabled = () => mouse.matches && !reduce.matches && root.classList.contains('motion-ready');
  let live = null, raf = 0, cursor = null, centres = [];

  function settle() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (!live) return;
    for (const el of letters.get(live)) {
      for (const key of ['--type-x','--type-y','--type-r']) el.style.removeProperty(key);
      if (glowTitles.has(live)) el.style.removeProperty('--letter-light');
    }
    live.classList.remove('type-ripple');
    live = null;
    centres = [];
  }
  function paint() {
    raf = 0;
    if (!live || !enabled()) { settle(); return; }
    const x = cursor[0], y = cursor[1];
    const glow = glowTitles.has(live);
    for (const [i,glyph] of letters.get(live).entries()) {
      const c = centres[i];
      const dx = c.x-x, dy = c.y-y;
      const weight = Math.pow(Math.max(0,1-Math.hypot(dx,dy*.66)/105),1.38);
      if (glow && glyph.textContent.trim()) {
        glyph.style.setProperty('--letter-light',(.9 * weight).toFixed(3));
      }
      const upward = i%3===0 ? -11 : i%3===1 ? 7 : -5;
      glyph.style.setProperty('--type-x',(Math.sign(dx)*3.5*weight).toFixed(2)+'px');
      glyph.style.setProperty('--type-y',(upward*weight).toFixed(2)+'px');
      glyph.style.setProperty('--type-r',(Math.sign(dx)*1.8*weight).toFixed(2)+'deg');
    }
  }
  for (const title of titles) {
    title.addEventListener('pointermove',event=>{
      if (!enabled() || event.pointerType!=='mouse') return;
      if (live!==title) {
        settle();
        live=title;
        // Read positions before starting transforms so the type returns to its original grid.
        centres=letters.get(title).map(el=>{const b=el.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2};});
        live.classList.add('type-ripple');
      }
      cursor=[event.clientX,event.clientY];
      if(!raf) raf=requestAnimationFrame(paint);
    },{passive:true});
    title.addEventListener('pointerleave',settle);
  }
  for(const key of ['blur','scroll','resize']) window.addEventListener(key,settle,{passive:true});
  mouse.addEventListener('change',settle);
  reduce.addEventListener('change',settle);
  new MutationObserver(()=>{if(!enabled())settle();}).observe(root,{attributes:true,attributeFilter:['class']});
})();

(() => {
  const stamp = document.querySelector('.portrait-nameplate');
  if (!stamp) return;
  const root = document.documentElement;
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const enabled = () => fine.matches && !reduce.matches && root.classList.contains('motion-ready');
  let frame = 0, point = 0;
  function clear() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    stamp.classList.remove('nameplate-live');
  }
  stamp.addEventListener('pointermove',event=>{
    if (event.pointerType !== 'mouse' || !enabled()) return;
    point = event.clientY;
    if (frame) return;
    frame = requestAnimationFrame(()=>{
      frame = 0;
      if (!enabled()) return;
      const box = stamp.getBoundingClientRect();
      stamp.style.setProperty('--scan',Math.max(0,Math.min(box.height,box.bottom - point)).toFixed(1)+'px');
      stamp.classList.add('nameplate-live');
    });
  },{passive:true});
  stamp.addEventListener('pointerleave',clear);
  stamp.addEventListener('pointercancel',clear);
  window.addEventListener('blur',clear);
  fine.addEventListener('change',clear);
  reduce.addEventListener('change',clear);
  new MutationObserver(()=>{if(!enabled()) clear();}).observe(root,{attributes:true,attributeFilter:['class']});
})();
