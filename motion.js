(() => {
  'use strict';
  const doc = document.documentElement;
  const $ = (selector, base = document) => base.querySelector(selector);
  const all = (selector, base = document) => [...base.querySelectorAll(selector)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine) and (hover: hover)');
  const desktop = matchMedia('(min-width: 960px)');
  const mobile = matchMedia('(max-width: 720px)');
  const forced = matchMedia('(forced-colors: active)');
  doc.classList.add('layout-enhanced');

  const nav = $('#primary-nav'), menu = $('.menu-toggle');
  if (nav && menu) {
    menu.hidden = false;
    const setMenu = (open) => {
      nav.classList.toggle('open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.textContent = open ? 'Close' : 'Menu';
    };
    menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
    nav.addEventListener('click', (event) => {
      if (mobile.matches && event.target.closest('a')) {
        setMenu(false);
        // Preserve a visible focus target while the destination scrolls.
        menu.focus({preventScroll:true});
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mobile.matches && menu.getAttribute('aria-expanded') === 'true') {
        setMenu(false); menu.focus();
      }
    });
    mobile.addEventListener('change', () => setMenu(false));
  }

  const toggle = $('.motion-toggle'), pointer = $('.pointer'), dot = $('.pointer-dot');
  const label = pointer && $('span',pointer), progress = $('.scroll-progress i');
  const sections=['main','work','about','contact'].map(key=>[key,document.getElementById(key)]).filter(entry=>entry[1]);
  const navLinks=all('#primary-nav a');
  let activeSection='';
  function paintSection(y){
    let key=document.querySelector('.case-head')?'work':'main';
    if(key!=='work'||document.getElementById('work')){
      const threshold=Math.min(170,innerHeight*.22);
      for(const [name,node] of sections){if(node.getBoundingClientRect().top<=threshold)key=name;}
      if(y>76&&y+innerHeight+12>=doc.scrollHeight&&document.getElementById('contact'))key='contact';
    }
    if(key===activeSection)return;
    activeSection=key;
    for(const link of navLinks){
      const destination=link.getAttribute('href').split('#')[1]||'main';
      if(destination===key)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  const hero = $('.hero-figure'), heroImage = $('.hero-image'), strip = $('.type-strip span');
  const heroSection=$('.hero');
  const visibleMats=new Set();
  if('IntersectionObserver' in window){
    const visibility=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting)visibleMats.add(entry.target);else visibleMats.delete(entry.target);}}, {rootMargin:'140px'});
    all('.case-figure .art').forEach(el=>visibility.observe(el));
  }
  let stayedOff = false;
  try { stayedOff = sessionStorage.getItem('creative-edit-motion') === 'off'; } catch {}
  let active = false, pointerOn = false, pointerFrame = 0;
  let x = 0, y = 0, px = 0, py = 0, scrollFrame = 0, observer;
  let hot = null;
  const position = (node, a, b) => {
    node.style.setProperty('--x', a+'px'); node.style.setProperty('--y', b+'px');
  };
  function follow() {
    pointerFrame = 0;
    if (!pointerOn) return;
    px += (x-px)*.23; py += (y-py)*.23;
    position(pointer,px,py);
    if (Math.abs(x-px)+Math.abs(y-py) > .35) pointerFrame = requestAnimationFrame(follow);
    else position(pointer,x,y);
  }
  function clearHot(node = hot) {
    if (!node) return;
    for (const token of ['--art-x','--art-y','--art-z','--tilt-x','--tilt-y','--mag-x','--mag-y']) node.style.removeProperty(token);
    if (node === hot) hot = null;
  }
  function restorePointer() {
    doc.classList.remove('custom-pointer');
    pointerOn = false;
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    heroImage?.classList.remove('lit');
    heroSection?.style.removeProperty('--head-x'); heroSection?.style.removeProperty('--wash-x'); heroSection?.style.removeProperty('--wash-y');
    clearHot();
  }
  function scrollEffects() {
    scrollFrame = 0;
    const y = scrollY, span = doc.scrollHeight-innerHeight;
    paintSection(y);
    if (progress) progress.style.transform = 'scaleX('+Math.max(0,Math.min(1, span > 0 ? y/span : 0))+')';
    if (!active) return;
    for(const mat of visibleMats){let a=Math.max(0,Math.min(1,(innerHeight-mat.getBoundingClientRect().top)/(innerHeight*.64)));mat.style.setProperty('--case-zoom',String(.9+.1*a));}
    if (hero && y<innerHeight*1.4) hero.style.setProperty('--drift', Math.min(11,y*.026)+'px');
    if (strip) {
      const r=strip.parentElement.getBoundingClientRect();
      if (r.bottom>0 && r.top<innerHeight) strip.style.setProperty('--strip', ((.5-r.top/innerHeight)*62)+'px');
    }
  }
  const onScroll = () => {if (!scrollFrame) scrollFrame=requestAnimationFrame(scrollEffects);};
  function applyMotion() {
    active = !reduce.matches && !stayedOff;
    doc.classList.toggle('motion-ready',active);
    doc.classList.toggle('motion-off',!active);
    if (toggle) {
      toggle.hidden = false;
      toggle.textContent = reduce.matches ? 'Reduced motion' : (active ? 'Motion on' : 'Motion off');
      toggle.setAttribute('aria-pressed',String(active));
      toggle.disabled = reduce.matches;
    }
    observer?.disconnect();
    if (!active) {
      restorePointer();
      hero?.style.removeProperty('--drift'); strip?.style.removeProperty('--strip');
      all('.reveal-in,.mask-in').forEach(n=>n.classList.remove('reveal-in','mask-in'));
    } else if ('IntersectionObserver' in window) {
      observer=new IntersectionObserver(entries=>{
        const visible=entries.filter(entry=>entry.isIntersecting);
        for (const [i,entry] of visible.entries()) {
          entry.target.style.setProperty('--delay', Math.min(i*60,220)+'ms');
          entry.target.classList.add(entry.target.matches('.art')?'mask-in':'reveal-in');
          observer.unobserve(entry.target);
        }
      },{threshold:.17});
      all('.art,.section-head,.about-copy,.case-notes,.next,.contact-grid,.hero-intro').forEach(el=>observer.observe(el));
    }
    onScroll();
  }
  toggle?.addEventListener('click',()=>{
    if (reduce.matches) return;
    stayedOff = active;
    try { sessionStorage.setItem('creative-edit-motion',stayedOff?'off':'on'); } catch {}
    applyMotion();
  });
  reduce.addEventListener('change',applyMotion);
  fine.addEventListener('change',restorePointer);
  forced.addEventListener('change',restorePointer);
  matchMedia('(any-pointer: coarse)').addEventListener('change',restorePointer);
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll,{passive:true});
  window.addEventListener('load',onScroll,{once:true});
  window.addEventListener('blur',restorePointer);
  document.addEventListener('keydown',restorePointer);
  doc.addEventListener('pointerleave',restorePointer);
  // One mouse listener; all native links and buttons keep their defaults.
  document.addEventListener('pointermove',event=>{
    if(!active || !fine.matches || forced.matches || event.pointerType!=='mouse')return;
    if(event.target.closest('.art-viewer')){restorePointer();return;}
    if (event.target.closest('input, textarea, select, [contenteditable]')) {restorePointer();return;}
    x=event.clientX; y=event.clientY;
    if (!pointerOn) {pointerOn=true;px=x;py=y;position(pointer,px,py);doc.classList.add('custom-pointer');}
    position(dot,x,y);
    if (!pointerFrame) pointerFrame=requestAnimationFrame(follow);
    const action=event.target.closest('[data-pointer],a:not(.skip),button:not(:disabled)');
    const wording=action?.dataset.pointer || (action?'OPEN':'');
    if (wording!==label.textContent) label.textContent=wording;
    pointer.classList.toggle('action',Boolean(wording));
    const next=event.target.closest('.project-link,.magnetic');
    if (hot!==next) clearHot();
    hot=next;
    if (hot) {
      const r=hot.getBoundingClientRect();
      const a=Math.max(-1,Math.min(1,(x-r.left)/r.width*2-1));
      const b=Math.max(-1,Math.min(1,(y-r.top)/r.height*2-1));
      if (hot.matches('.project-link')) {
        hot.style.setProperty('--tilt-x',(-b*1.2)+'deg');
        hot.style.setProperty('--tilt-y',(a*1.2)+'deg');
        hot.style.setProperty('--art-x',(a*3)+'px');
        hot.style.setProperty('--art-y',(b*3)+'px');
        hot.style.setProperty('--art-z','1.022');
      } else {
        hot.style.setProperty('--mag-x',(a*5)+'px');
        hot.style.setProperty('--mag-y',(b*4)+'px');
      }
    }
    if(heroSection && event.target.closest('.hero')){
      const hr=heroSection.getBoundingClientRect();
      heroSection.style.setProperty('--wash-x', (61+(x-hr.left)/hr.width*27)+'%');
      heroSection.style.setProperty('--wash-y', (32+(y-hr.top)/hr.height*23)+'%');
      heroSection.style.setProperty('--head-x',(((x-hr.left)/hr.width-.5)*5)+'px');
    }else{
      heroSection?.style.removeProperty('--head-x');heroSection?.style.removeProperty('--wash-x');heroSection?.style.removeProperty('--wash-y');
    }
    const inside=event.target.closest('.hero-image');
    heroImage?.classList.toggle('lit',Boolean(inside));
    if (inside) {
      const r=inside.getBoundingClientRect();
      inside.style.setProperty('--light-x',(x-r.left)+'px');
      inside.style.setProperty('--light-y',(y-r.top)+'px');
    }
  },{passive:true});

  const track=$('.gallery'), controls=$('.deck-controls');
  if(track && controls){
    const slides=all('.project',track), indexLinks=all('.project-index a'), meter=$('.deck-meter'), btnPrev=$('[data-deck="prev"]'),btnNext=$('[data-deck="next"]'),status=$('.deck-count');
    let deckFrame=0, current=0;
    const left=(slide)=>slide.offsetLeft-6;
    function syncDeck() {
      deckFrame=0; controls.hidden=!desktop.matches;
      if (!desktop.matches) {indexLinks.forEach(l=>l.removeAttribute('aria-current')); return;}
      const max=track.scrollWidth-track.clientWidth;
      current=slides.reduce((best,item,n)=>Math.abs(left(item)-track.scrollLeft)<Math.abs(left(slides[best])-track.scrollLeft)?n:best,0);
      btnPrev.disabled=track.scrollLeft<4;
      btnNext.disabled=track.scrollLeft>max-4;
      const visible=slides.map((slide,i)=>({i,left:left(slide),right:left(slide)+slide.offsetWidth})).filter(r=>r.left>=track.scrollLeft-8&&r.right<=track.scrollLeft+track.clientWidth+8).map(r=>r.i+1);
      const count=visible.length>1?visible.join('–'):(current+1);
      const value=count+' / '+slides.length;
      if(status.textContent!==value) status.textContent=value;
      meter?.style.setProperty('--deck-fill', String(max>0?Math.max(.1,Math.min(1,track.scrollLeft/max)) : 1));
      for(const [i,link] of indexLinks.entries()){
        if(i===current)link.setAttribute('aria-current','true'); else link.removeAttribute('aria-current');
      }
    }
    function go(direction) {
      const target=Math.min(slides.length-1,Math.max(0,current+direction));
      track.scrollTo({left:left(slides[target]),behavior:active?'smooth':'auto'});
    }
    btnPrev.addEventListener('click',()=>go(-1));btnNext.addEventListener('click',()=>go(1));
    track.addEventListener('scroll',()=>{if(!deckFrame)deckFrame=requestAnimationFrame(syncDeck);},{passive:true});
    desktop.addEventListener('change',syncDeck);window.addEventListener('resize',syncDeck,{passive:true});
    syncDeck();
    let grab=null,skipClick=false;
    track.addEventListener('pointerdown',ev=>{
      if(!active||!desktop.matches||ev.pointerType!=='mouse'||ev.button!==0||ev.target.closest('.zoom-art'))return;
      grab={id:ev.pointerId,x:ev.clientX,start:track.scrollLeft,changed:false};
    });
    track.addEventListener('pointermove',ev=>{
      if(!grab||ev.pointerId!==grab.id||!(ev.buttons&1))return;
      const delta=ev.clientX-grab.x;
      if(!grab.changed&&Math.abs(delta)>8){grab.changed=true;track.setPointerCapture(ev.pointerId);track.classList.add('dragging');}
      if(grab.changed){ev.preventDefault();track.scrollLeft=grab.start-delta;}
    });
    const release=()=>{
      if(!grab)return;
      if(grab.changed){
        skipClick=true; setTimeout(()=>skipClick=false,0);
        track.classList.remove('dragging');
        const closest=slides.reduce((a,b)=>Math.abs(left(a)-track.scrollLeft)<=Math.abs(left(b)-track.scrollLeft)?a:b);
        track.scrollTo({left:left(closest),behavior:'smooth'});
      }
      grab=null;
    };
    track.addEventListener('pointerup',release);track.addEventListener('pointercancel',release);track.addEventListener('lostpointercapture',release);
    track.addEventListener('dragstart',ev=>{if(active)ev.preventDefault();});
    track.addEventListener('click',ev=>{if(skipClick){ev.preventDefault();ev.stopPropagation();}},true);
  }
  // Suppress CSS cross-document transitions when the visitor explicitly turned motion off.
  window.addEventListener('pageswap',event=>{if(!active)event.viewTransition?.skipTransition();});
  window.addEventListener('pagereveal',event=>{if(!active)event.viewTransition?.skipTransition();});
  applyMotion();
})();
