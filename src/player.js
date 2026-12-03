const beats = TIMELINE.chapters.flatMap((c,chapter) => c.beats.map(([scene,name,hold,motion],i) =>
  ({scene,name,hold,motion,chapter,id:`C${String(chapter+1).padStart(2,'0')}.${String(i+1).padStart(2,'0')}`})));
const mainCount = beats.length;
beats.push(...TIMELINE.appendix.map(([scene,name],i)=>
  ({scene,name,hold:0,motion:0,chapter:null,id:'APP.'+String(i+1).padStart(2,'0')})));
const stage = document.querySelector('#stage');
const status = document.querySelector('#status');
const menu = document.querySelector('#menu');
const links = document.querySelector('#links');
const explore = document.querySelector('#explore');
const labBody = document.querySelector('#lab-body');
const labNav = document.querySelector('#lab-nav');
const returnButton = document.querySelector('#menu-return');
const portraitMedia=matchMedia('(max-width:860px) and (orientation:portrait)');
const portraitFrame=document.querySelector('#portrait-frame');
const portraitProgress=document.querySelector('#portrait-progress');
const portraitTopic=document.querySelector('[data-story-explore]');
document.querySelector('#portrait-author').textContent=TIMELINE.presenter;
let current = 0, lastMain = 0, generation = 0, menuIndex = 0;
let leaveLab = ()=>{}, timerWindow = null;
let visibleProgress = 1, portraitMotion = null;
let buyPending = false;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sceneContent = (index,p) => scenes[beats[index].scene](p);
const artwork = (index,p) => storyArtwork(beats[index].scene,p);
const stageBackdrop = index => definitions+substrate()+frame(beats[index],index<mainCount?(index+1)/mainCount:null);
const svgContent = (index,p) => stageBackdrop(index)+artwork(index,p)+sceneContent(index,p);

function transitionDuration(from,to) {
  if(from<0 || to<0 || from>=mainCount || to>=mainCount || Math.abs(from-to)!==1) return 0;
  return Math.max(from,to)<=2?1.05:.40;
}
function transitionContent(from,to,t,sourceProgress,targetProgress) {
  const q=ease(t), direction=Math.sign(to-from);
  const shared=storyArtTransition(beats[from].scene,beats[to].scene,q,sourceProgress);
  const out=1-phase(t,0,.43), incoming=phase(t,.52,1);
  const layer=(index,p,opacity,offset)=>opacity>.001?
    move((shared===null?artwork(index,p):'')+sceneContent(index,p),offset,0,opacity):'';
  return stageBackdrop(to)+(shared??'')+
    layer(from,sourceProgress,out,-direction*q*12)+
    layer(to,targetProgress,incoming,direction*(1-q)*12);
}
function showTransition(from,to,t,sourceProgress,targetProgress) {
  stage.innerHTML=transitionContent(from,to,t,sourceProgress,targetProgress);
  stage.setAttribute('aria-label',beats[to].name);
  stage.dataset.transitionFrom=beats[from].scene;
  stage.dataset.transitionTo=beats[to].scene;
  visibleProgress=targetProgress;
}

function show(index,p=1) {
  const beat=beats[index];
  visibleProgress=p;
  delete stage.dataset.transitionFrom;
  delete stage.dataset.transitionTo;
  if(portraitMedia.matches && !document.body.classList.contains('capturing')) {
    const view=portraitViews[beat.scene];
    if(p===1 || view) {
      portraitFrame.innerHTML=`<h1>${esc(beat.name)}</h1>`+
        (view?view(p):portraitAppendix(beat.scene));
    }
    return;
  }
  stage.innerHTML = svgContent(index,clamp(p));
  stage.setAttribute('aria-label',beat.name);
}
function go(index,animate=true,withTransition=false,triggerBuy=false) {
  document.body.classList.remove('capturing');
  portraitMotion?.cancel();
  const from=current, sourceProgress=visibleProgress;
  const next=Math.max(0,Math.min(beats.length-1,index));
  if(current!==next) {
    projectedScenario='weak';
    if(portraitMedia.matches) window.scrollTo(0,0);
  }
  current=next;
  if(current<mainCount) lastMain=current;
  const fragment='#slide/'+beats[current].scene;
  if(location.hash!==fragment) history.replaceState(null,'',fragment);
  const {name,motion,chapter,scene}=beats[current];
  buyPending=scene==='market' && !triggerBuy && (animate || next!==from);
  const run=++generation;
  document.title=`${name} · ${TIMELINE.title}`;
  status.textContent=`${chapter===null?'Discussion appendix':TIMELINE.chapters[chapter].name} · ${name}`;
  document.querySelector('#portrait-act').textContent=chapter===null?'Discussion appendix':
    TIMELINE.chapters[chapter].act+' · '+TIMELINE.chapters[chapter].name;
  portraitProgress.max=mainCount;
  portraitProgress.value=chapter===null?0:current+1;
  document.querySelector('[data-story-prev]').disabled=current===0;
  document.querySelector('[data-story-next]').disabled=current===beats.length-1;
  document.querySelector('[data-story-next]').textContent=current===mainCount-1?'Discussion':'Next';
  portraitTopic.textContent=scene==='close'||!topicByScene[scene]?'Explore':'Explore · '+exploreTopics[topicByScene[scene]];
  if(buyPending && (!withTransition || reduceMotion || portraitMedia.matches)) {
    show(current,0);
    return;
  }
  if(reduceMotion) {
    show(current);
    return;
  }
  const duration=withTransition?transitionDuration(from,next):0;
  const portrait=portraitMedia.matches;
  const lead=portrait?0:duration;
  const revealTime=animate&&!buyPending?motion:0;
  if(lead+revealTime===0) {
    show(current);
    if(duration && portrait) animatePortrait(from,next);
    return;
  }
  const start=performance.now();
  function draw(now) {
    if(run!==generation) return;
    const elapsed=(now-start)/1000;
    if(elapsed<lead) {
      showTransition(from,next,elapsed/lead,sourceProgress,revealTime||buyPending?0:1);
      requestAnimationFrame(draw);
      return;
    }
    const p=revealTime?clamp((elapsed-lead)/revealTime):Number(!buyPending);
    show(current,p);
    if(p<1) requestAnimationFrame(draw);
  }
  draw(start);
  if(duration && portrait) animatePortrait(from,next);
}
function animatePortrait(from,to) {
  portraitMotion=portraitFrame.animate([
    {opacity:.45,transform:`translateY(${to>from?10:-10}px)`},
    {opacity:1,transform:'translateY(0)'}
  ],{duration:270,easing:'ease-out'});
}
const topicByScene = {
  compress:'exposure',instrument:'exposure',diversification:'diversification','concentration-live':'exposure',
  risk:'decline',crowd:'fund-data','stock-market':'fund-data',discovery:'market','basket-impact':'market',membership:'price',
  price:'price',zero:'price',replace:'price',orders:'price',sampling:'sampling',
  premium:'arbitrage',create:'arbitrage',redeem:'arbitrage',transfer:'arbitrage',
  engine:'engine',compounding:'fees',pulse:'market',comparison:'market',depth:'market',evidence:'market',
  references:'sources',references2:'sources'
};
document.querySelector('#explore-author').textContent=TIMELINE.presenter;
labNav.innerHTML=Object.entries(exploreTopics).map(([key,name])=>
  `<a href="#explore/${key}">${esc(name)}</a>`).join('');
function showExplore(topic) {
  generation++;
  leaveLab();
  document.body.classList.add('exploring');
  explore.hidden=false;
  const fragment='#explore/'+topic;
  if(location.hash!==fragment) history.replaceState(null,'',fragment);
  document.title=`${exploreTopics[topic]} · ${TIMELINE.title}`;
  document.querySelector('#back-to-talk').href='#slide/'+beats[current].scene;
  for(const a of labNav.children) {
    if(a.hash==='#explore/'+topic) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  const activeTopic=labNav.querySelector('[aria-current]');
  labNav.scrollLeft=activeTopic.offsetLeft-labNav.firstElementChild.offsetLeft;
  if(topic==='sources') {
    labBody.innerHTML=`<h2 tabindex="-1">Sources</h2><ul class="explore-sources">${Object.entries(REFERENCES).map(([id,r])=>
      `<li><strong>${id}</strong> · ${esc(r.citation)} <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.label)}</a></li>`).join('')}</ul>`;
    leaveLab=()=>{};
  } else if(topic==='slides') {
    const groups=TIMELINE.chapters.map((chapter,i)=>[chapter.act+' · '+chapter.name,beats.filter(b=>b.chapter===i)]);
    groups.push(['Discussion appendix',beats.slice(mainCount)]);
    labBody.innerHTML=`<h2 tabindex="-1">Slides and discussion</h2><div class="explore-library">${groups.map(([name,slides])=>
      `<section><h3>${esc(name)}</h3><ul>${slides.map(b=>`<li><a href="#slide/${b.scene}">${esc(b.name)}</a></li>`).join('')}</ul></section>`).join('')}</div>`;
    leaveLab=()=>{};
  } else {
    leaveLab=exploreHandlers[topic](labBody)??(()=>{});
  }
  window.scrollTo(0,0);
  labBody.querySelector('h2').focus({preventScroll:true});
}
function openExplore() {
  if(menu.open) menu.close();
  showExplore(topicByScene[beats[current].scene]??'slides');
}
function showTalk(index,animate=true) {
  leaveLab();
  leaveLab=()=>{};
  explore.hidden=true;
  document.body.classList.remove('exploring');
  go(index,animate);
}
function route() {
  const [mode,key]=location.hash.slice(1).split('/');
  if(mode==='explore' && Object.hasOwn(exploreTopics,key)){showExplore(key);return;}
  const scene=Object.hasOwn(TIMELINE.slide_aliases,key)?TIMELINE.slide_aliases[key]:key;
  const index=mode==='slide'?beats.findIndex(b=>b.scene===scene):-1;
  if(index>=0){showTalk(index);return;}
  showTalk(0);
}
function openTimer() {
  const opened=window.open('about:blank','trillions-presenter-timer','popup,width=410,height=270');
  if(!opened) return;
  if(timerWindow===opened){opened.focus();return;}
  timerWindow=opened;
  const doc=opened.document;
  doc.title='Presenter timer';
  doc.body.style.cssText='background:#080f1d;color:#f1f5f9;font:18px system-ui;padding:18px';
  doc.body.innerHTML='<h1>Presenter timer</h1><p id="clock"></p><p id="where"></p><button id="reset">Reset</button>';
  let start=performance.now();
  doc.querySelector('#reset').onclick=()=>{start=performance.now();};
  const update=()=>{
    const t=Math.floor((performance.now()-start)/1000);
    doc.querySelector('#clock').textContent=`${Math.floor(t/60)}:${String(t%60).padStart(2,'0')} · target 9:00 + 1:00 reserve`;
    doc.querySelector('#where').textContent=beats[current].name;
  };
  update();
  const interval=setInterval(()=>{if(opened.closed) clearInterval(interval);else update();},250);
}
document.querySelector('#mode-entry').onclick=openExplore;
document.querySelector('#menu-explore').onclick=openExplore;
document.querySelector('#menu-timer').onclick=()=>{menu.close();openTimer();};
returnButton.onclick=()=>{menu.close();go(lastMain,false);};
function advance() {
  if(buyPending) go(current,true,false,true);
  else if(current!==mainCount-1) go(current+1,true,true);
}
document.addEventListener('click',event=>{
  if(buyPending && event.target.closest('[data-buy]')) advance();
});
document.querySelector('[data-story-prev]').onclick=()=>{window.scrollTo(0,0);go(current-1,false,true);};
document.querySelector('[data-story-next]').onclick=()=>{
  if(current===mainCount-1) toggleMenu(true);
  else {window.scrollTo(0,0);advance();}
};
document.querySelector('[data-story-replay]').onclick=()=>{window.scrollTo(0,0);go(current);};
document.querySelector('[data-story-menu]').onclick=()=>toggleMenu();
portraitTopic.onclick=openExplore;
portraitMedia.addEventListener('change',()=>{if(explore.hidden){generation++;show(current,buyPending?0:1);}});
window.addEventListener('hashchange',route);
const destinations = TIMELINE.chapters.map((chapter,i) =>
  [beats.findIndex(b=>b.chapter===i),chapter.name]).concat(
  TIMELINE.appendix.map(([,name],i)=>[mainCount+i,name]));
destinations.forEach(([index,name]) => {
  const button=document.createElement('button');
  button.textContent=name;
  button.addEventListener('click',()=>{menu.close();go(index);});
  links.append(button);
});
function toggleMenu(appendix=false) {
  if(menu.open){menu.close();return;}
  menuIndex=appendix?TIMELINE.chapters.length:Math.max(0,destinations.findIndex(
    ([index],i)=>index<=current && (i===destinations.length-1 || destinations[i+1][0]>current)));
  menu.showModal();
  returnButton.hidden=current<mainCount;
  links.children[menuIndex].focus();
}
document.addEventListener('keydown',async event=>{
  if(event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  const key=event.key.toLowerCase();
  if(!explore.hidden) return;
  if(menu.open) {
    if(key==='m' || key==='a' || key==='escape') menu.close();
    if((key==='enter'||key===' ') && document.activeElement?.tagName==='BUTTON') {
      event.preventDefault();
      document.activeElement.click();
    }
    if(['arrowdown','arrowup','arrowleft','arrowright'].includes(key)) {
      event.preventDefault();
      menuIndex=(menuIndex+(['arrowdown','arrowright'].includes(key)?1:-1)+destinations.length)%destinations.length;
      links.children[menuIndex].focus();
    }
    return;
  }
  if(key==='e') {
    openExplore();
  } else if(key==='p' && beats[current].scene==='comparison') {
    const presets=Object.keys(marketPresets).filter(name=>name!=='strong');
    projectedScenario=presets[(presets.indexOf(projectedScenario)+1)%presets.length];
    go(current);
  } else if(key==='0' && beats[current].scene==='comparison') {
    projectedScenario='weak';
    go(current,false);
  } else if(key==='l' && current>=mainCount) {
    go(lastMain,false);
  } else if((key==='enter'||key===' ') && event.target.closest('[data-buy]')) {
    event.preventDefault();
    if(buyPending) advance();
  } else if(key==='arrowright' || key===' ' || key==='pagedown') {
    if(key===' ' && event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
    advance();
  } else if(key==='arrowleft' || key==='pageup') {
    event.preventDefault();
    go(current-1,false,true);
  } else if(key==='r') {
    go(current);
  } else if(key==='f') {
    event.preventDefault();
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } else if(key==='m' || key==='a') {
    toggleMenu(key==='a');
  } else if(key==='home') {
    event.preventDefault();
    go(0);
  } else if(key==='end') {
    event.preventDefault();
    go(mainCount-1,false);
  }
});
document.querySelector('#menu-close').onclick=()=>menu.close();
window.presentation = {
  beats, mainCount, current:()=>current,
  frame(index,p=1) {generation++;document.body.classList.add('capturing');show(index,p);},
  videoMotion(index) {return transitionDuration(index-1,index)+beats[index].motion;},
  videoFrame(index,elapsed) {
    generation++;
    document.body.classList.add('capturing');
    const lead=transitionDuration(index-1,index);
    if(elapsed<lead) showTransition(index-1,index,elapsed/lead,1,0);
    else show(index,clamp((elapsed-lead)/beats[index].motion));
  },
  pdf() {
    document.body.className='print';
    document.body.innerHTML=beats.map((beat,i)=>
      `<section class="page" aria-label="${esc(beat.name)}"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">${svgContent(i,1)}</svg></section>`).join('');
    for(const element of document.querySelectorAll('.page [opacity]')) {
      if(Number(element.getAttribute('opacity'))<.01) element.remove();
    }
  },
  geometry(index,p=1) {
    this.frame(index,p);
    return [...stage.querySelectorAll('text')].filter(e=>{
      let n=e;
      while(n!==stage) {
        if(n.hasAttribute('opacity') && Number(n.getAttribute('opacity'))<.24) return false;
        n=n.parentElement;
      }
      return true;
    }).map(e=>{
      const r=e.getBoundingClientRect(),s=stage.getBoundingClientRect(),scale=s.width/1600;
      return {text:e.textContent,x:(r.left-s.left)/scale,y:(r.top-s.top)/scale,
        w:r.width/scale,h:r.height/scale};
    });
  }
};
route();
