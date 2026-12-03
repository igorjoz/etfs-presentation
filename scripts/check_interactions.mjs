import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { browser } from './browser.mjs';

const root='build/validation';
const file='dist/presentation.html';
await mkdir(root,{recursive:true});
const instance=await browser({width:1920,height:1080});
const results=[];
const check=(name,value)=>{assert(value,name);results.push(name);};
try {
  const tab=await instance.tab(file);
  const run=expression=>tab.evalJS(expression);
  await run('document.fonts.ready.then(() => true)');
  check('The locally embedded Montserrat face loaded',await run(
    '[...document.fonts].some(face=>face.family==="Montserrat" && face.status==="loaded")'));
  const route=async fragment=>{
    await run(`location.hash=${JSON.stringify(fragment)}`);
    const [mode,key]=fragment.split('/');
    const ready=mode==='slide'?
      `document.querySelector('#explore').hidden && beats[presentation.current()].scene===${JSON.stringify(key)}`:
      `!document.querySelector('#explore').hidden && document.querySelector('#lab-nav [aria-current]')?.hash===${JSON.stringify('#'+fragment)}`;
    for(let i=0;i<60;i++) {
      if(await run(`location.hash===${JSON.stringify('#'+fragment)} && (${ready})`)) return;
      await delay(25);
    }
    throw new Error('Route did not settle: '+fragment+' from '+await run('location.hash'));
  };
  const change=(name,value)=>run(`(() => {const e=document.querySelector('[name="'+${JSON.stringify(name)}+'"]');
    e.value=${JSON.stringify(String(value))};e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  const click=selector=>run(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const tap=async selector=>{
    const point=await run(`(() => {const e=document.querySelector(${JSON.stringify(selector)});
      const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
    await tab.call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await tab.call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await delay(50);
  };
  const output=()=>run(`document.querySelector('#lab-body').innerText`);
  const shot=async(name)=>{
    const r=await tab.call('Page.captureScreenshot',{format:'png'});
    await writeFile(`${root}/${name}.png`,Buffer.from(r.data,'base64'));
  };
  await route('slide/market');
  await run('go(0)');
  await run("document.querySelector('#stage [data-buy]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
  check('A pointer click triggers Buy and remains on the opening slide',await run(
    'presentation.current()===0 && !buyPending'));
  await run('go(0,false)');
  await tab.key('ArrowRight','ArrowRight',39);
  check('Live Buy-to-title navigation keeps the same illustrated company tiles on stage',
    await run(`document.querySelector('#stage').dataset.transitionFrom==='market' &&
      document.querySelectorAll('#stage [data-exposure-tile]').length===504`));
  const shared=await run(`(() => {
    const tile=()=>{
      const el=document.querySelector('#stage [data-exposure-tile="0"] rect');
      return [...['x','y','width','height'].map(name=>Number(el.getAttribute(name)))];
    };
    presentation.frame(0,1);const opening=tile();
    presentation.videoFrame(1,0);const first=tile();
    presentation.videoFrame(1,.43);const middle=tile();
    presentation.frame(1,1);const title=tile();
    presentation.videoFrame(2,.43);const morph=tile();
    return {opening,first,middle,title,morph};
  })()`);
  assert.deepEqual(shared.opening,shared.first);
  check('The video opens its title transition on the exact previous tile positions and keeps the tiles square',
    shared.middle[0]>shared.opening[0] && shared.middle[0]<shared.title[0] && shared.middle[2]===shared.middle[3]);
  check('The title tiles visibly change into the weighted VOO treemap',
    shared.morph[1]!==shared.title[1] && shared.morph[2]>shared.title[2]);
  check('Treemap areas equal published weights and tiles never overlap',await run(`Object.keys(treemaps).every(scene=>{
    const b=treemapBounds[scene], layout=treemaps[scene];
    return layout.every((g,i)=>Math.abs(g.w*g.h/(b.w*b.h)-exposureTiles[i].weight)<1e-10 &&
      g.x>=b.x-1e-6&&g.y>=b.y-1e-6&&g.x+g.w<=b.x+b.w+1e-6&&g.y+g.h<=b.y+b.h+1e-6 &&
      layout.slice(i+1).every(r=>Math.min(g.x+g.w,r.x+r.w)-Math.max(g.x,r.x)<1e-6 ||
        Math.min(g.y+g.h,r.y+r.h)-Math.max(g.y,r.y)<1e-6));
  })`));
  await run('presentation.videoFrame(1,.47)');
  await shot('transition-buy-to-title');
  await run('presentation.videoFrame(2,.52)');
  await shot('transition-title-to-voo');
  await route('slide/instrument');
  await run("go(current,false)");
  await tab.key('ArrowRight','ArrowRight',39);
  check('Other adjacent slides also animate on forward navigation',
    await run("document.querySelector('#stage').dataset.transitionTo==='transfer'"));
  await route('slide/price');
  await tab.key('ArrowRight','ArrowRight',39);
  await tab.key('ArrowLeft','ArrowLeft',37);
  await delay(450);
  check('Interrupting the reveal returns to the intact unanswered prediction',
    await run(`document.querySelector('#stage').textContent.includes('How much stock') &&
      !document.querySelector('#stage').textContent.includes('TRADES REQUIRED')`));
  await route('slide/comparison');
  await tab.key('p','KeyP',80);
  check('Presentation scenario shortcut selects a prepared counterfactual',
    await run("projectedScenario==='zero'"));
  await tab.key('0','Digit0',48);
  check('Presentation scenario reset restores the default',await run("projectedScenario==='weak'"));
  await tab.key('a','KeyA',65);
  await tab.key('Enter','Enter',13);
  await tab.key('l','KeyL',76);
  check('Appendix returns to the exact previous main slide',await run("beats[presentation.current()].scene==='price'"));
  await run("location.hash='slide/question'");
  await delay(100);
  check('Merged checkpoints preserve their legacy URLs',await run("location.hash==='#slide/scale'"));
  await route('slide/sampling');
  check('Moved sampling and simulation deep links open the appendix',await run(
    "beats[presentation.current()].chapter===null && beats.find(b=>b.scene==='comparison').chapter===null"));
  await route('slide/references');
  check('Appendix citations link to original HTTPS publications',
    await run(`Array.from(document.querySelectorAll('#stage a')).length===8`));
  await route('explore/price');
  await click('[data-preset]');
  check('Repricing at +25% shows zero orders, a $1.1m fund and updated weights',
    /Trades required: 0/.test(await output())&&/1,100,000/.test(await output())&&/45.45%/.test(await output()));
  await change('case','rules');
  check('The reconstitution view shows matching buy and sell orders',
    (await output()).includes('−$100,000')&&(await output()).includes('+$100,000'));
  await click('[data-reset]');
  check('Price experiment reset restores starting fund and zero orders',
    /1,000,000/.test(await output())&&/Trades required: 0/.test(await output()));
  await route('explore/arbitrage');
  for(const [preset,expected] of [
    ['premium','Creation incentive'],['discount','Redemption incentive'],
    ['fair','No positive spread after costs'],['costly','−$25,000']
  ]) {
    await change('preset',preset);
    check('Arbitrage preset: '+preset,(await output()).includes(expected));
  }
  await change('unit',0);
  check('Invalid creation unit suppresses results',(await output()).includes('Check the input ranges'));
  await click('[data-reset]');
  check('Arbitrage reset restores the $100,000 example',(await output()).includes('$100,000'));
  await route('explore/fees');
  check('Fee lab reproduces both 30-year values',/97,651/.test(await output())&&/63,944/.test(await output()));
  await change('feeB',.1);
  check('Identical fees produce a zero final value gap',(await output()).includes('Final value gap\n$0'));
  await click('[data-reset]');
  await route('explore/sampling');
  await change('representatives',4);
  check('Sampling options show actual Python-generated results for a different candidate count',
    (await output()).includes('Selected candidates\n24'));
  await click('[data-reset]');
  check('Sampling reset returns to 18 candidates',(await output()).includes('Selected candidates\n18'));
  await route('explore/engine');
  await click('[data-demo]');
  check('Invalid quote blocks the order in the engine demo',(await output()).includes('No order was generated'));
  await click('[data-demo]');
  await route('explore/market');
  const initial=()=>run("document.querySelector('[data-status]').textContent");
  await click('[data-next]');
  check('Market replay advances by one step',(await initial()).startsWith('Step 1 '));
  await click('[data-prev]');
  check('Market replay can step backward',(await initial()).startsWith('Step 0 '));
  await run("document.querySelector('[data-speed]').value='4'");
  await click('[data-play]');
  await delay(460);
  await click('[data-play]');
  const paused=await initial();
  await delay(230);
  check('Market replay can change speed and pause',paused===await initial()&&!paused.startsWith('Step 0 '));
  await click('[data-rewind]');
  check('Market playback resets to step zero',(await initial()).startsWith('Step 0 '));
  await change('assets','all');
  await change('scale','common');
  check('Market lab shows all four companies on a shared scale',
    (await initial()).includes('shared Y scales')&&await run("document.querySelectorAll('.lab-chart').length===4"));
  await change('preset','shallow');
  await click('[data-next]');
  check('Halving D depth shows a 2% initial flow term',
    await run(`Array.from(document.querySelectorAll('tbody tr')).at(-1).innerText.includes('+2.00%')`));
  await change('preset','ownership');
  check('Ownership-only preset displays 80% without changing prices',
    await run(`document.querySelector('[name=ownership]').value==='80' &&
      JSON.stringify(Labs.simulate(DATA.experiments.ownership.config).prices)===
      JSON.stringify(Labs.simulate(DATA.experiments.strong.config).prices)`));
  await change('preset','slow');
  check('Stress test reports nonconvergence',(await output()).includes('Beyond step 24'));
  await click('[data-reset]');
  await route('explore/sources');
  check('Explore links all 15 original sources',
    await run(`document.querySelectorAll('.explore-sources a[href^="https:"]').length===15`));
  await route('explore/exposure');
  await change('initial',2000);
  check('VOO exposure uses the dated weights for a changed amount',
    /167\.60/.test(await output())&&/8\.3800%/.test(await output()));
  await run("document.querySelector('.lab-treemap [data-exposure-tile=\"1\"] rect').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
  check('Clicking the Apple tile updates the selection and estimated exposure',
    /147\.39/.test(await output())&&/AAPL/.test(await output()));
  await click('[type=reset]');
  check('VOO exposure reset restores the $1,000 example',/83\.80/.test(await output()));
  await route('explore/fund-data');
  check('Explore keeps the monthly release separate from four annual observations',
    await run("document.querySelectorAll('#lab-body tbody tr').length===4")&&
      /54\.1%/.test(await output())&&/total 99%/.test(await output()));
  await route('explore/diversification');
  check('Default diversification experiment shows $500 and $950',
    /\$500/.test(await output())&&/\$950/.test(await output()));
  await change('change',50);
  check('The winner contributes less to the diversified portfolio',
    /\$1,500/.test(await output())&&/\$1,050/.test(await output()));
  await change('affected','B');
  check('Changing company B leaves the single-A holding unchanged',
    /\$1,000/.test(await output())&&/\$1,050/.test(await output()));
  await route('explore/decline');
  await change('decline',30);
  check('A 30% decline leaves $7,000 in each aligned portfolio',/\$7,000/.test(await output()));
  await route('explore/ownership-mix');
  await change('passive',80);
  check('Changing ownership updates only the mix and discussion',
    /80%/.test(await output())&&/20%/.test(await output())&&
      await run("!document.querySelector('#lab-body svg')"));

  const main=await run('presentation.mainCount');
  for(const [width,height] of [[1920,1080],[1600,900],[1366,768],[1280,720],[820,1180],[390,844]]) {
    await tab.call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700,screenWidth:width,screenHeight:height});
    await route('slide/market');
    const fits=await run(`Array.from({length:${main}},(_,i)=>{
      const bounds=presentation.geometry(i);
      const r=document.querySelector('#stage').getBoundingClientRect();
      return r.left>=-1 && r.top>=-1 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 &&
        bounds.every(b=>b.x>=72 && b.y>=38 && b.x+b.w<=1528 && b.y+b.h<=861);
    }).every(Boolean)`);
    check(`All main slides fit the projector canvas at ${width} × ${height}`,fits);
    await route('explore/market');
    await shot('explore-market-'+width);
    for(const topic of ['market','price','arbitrage','fees','sampling','engine','slides','sources',
      'exposure','fund-data','diversification','decline','ownership-mix']) {
      await route('explore/'+topic);
      check(`Explore ${topic} has no page overflow at ${width} × ${height}`,
        await run(`document.documentElement.scrollWidth<=${width} &&
          [...document.querySelectorAll('#explore :is(input,select,button,svg)')].every(e=>{
            const r=e.getBoundingClientRect();return r.width===0||(r.left>=0&&r.right<=${width});
          })`));
      if(width===390&&topic!=='market') await shot('explore-'+topic+'-'+width);
    }
  }
  await run("location.hash=''");
  await delay(120);
  check('Mobile portrait opens the introduction and not the market lab',
    await run(`location.hash==='#slide/market' && document.querySelector('#explore').hidden &&
      document.querySelector('#portrait-frame h1').textContent.includes('press Buy')`));
  await tab.call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await route('explore/exposure');
  await run("document.querySelector('.lab-treemap').scrollIntoView({block:'center'})");
  await tap('.lab-treemap [data-exposure-tile="1"] rect');
  check('Touch selects a holding directly on the mobile treemap',/AAPL/.test(await output())&&/73\.69/.test(await output()));
  await shot('explore-exposure-selection-390');
  await route('slide/market');
  await run("go(0)");
  await shot('portrait-opening-390');
  await tap('#portrait-frame [data-buy]');
  check('Touch Buy starts the illustration on the opening slide',await run('current===0 && !buyPending'));
  await tap('[data-story-next]');
  check('Touch Next advances the portrait slide',await run("beats[presentation.current()].scene==='scale'"));
  await tap('[data-story-prev]');
  check('Touch Previous returns to the original slide',await run("beats[presentation.current()].scene==='market'"));
  await tap('[data-story-replay]');
  check('Touch Replay resets the opening to the interactive Buy button',
    await run("buyPending && !!document.querySelector('#portrait-frame [data-buy]')"));
  await tap('[data-story-menu]');
  check('Touch Chapters opens the slide menu',await run("document.querySelector('#menu').open"));
  await tab.key('Escape','Escape',27);
  check('All 21 portrait slides fit and retain the author credit',await run(`beats.slice(0,mainCount).every((beat,i)=>{
    go(i,false);
    return document.documentElement.scrollWidth<=390 &&
      document.querySelector('#portrait-frame h1').textContent===beat.name &&
      document.querySelector('#portrait-author').textContent===TIMELINE.presenter;
  })`));
  for(const scene of ['scale','compress','strategies','diversification','concentration-live','zero','compounding',
    'risk','crowd','stock-market','basket-impact','loop','close']) {
    await route('slide/'+scene);
    await run("go(current,false)");
    check('Portrait layout fits '+scene,await run(
      "document.documentElement.scrollWidth<=390 && document.querySelector('#portrait-frame').clientWidth<=390"));
    await shot('portrait-'+scene+'-390');
  }
  await route('slide/risk');
  await tap('[data-story-explore]');
  check('Touch Explore opens the corresponding experiment',await run("location.hash==='#explore/decline'"));
  await route('explore/market');
  await click('.lab-parameters summary');
  check('Expanded mobile market parameters all fit the screen',
    await run(`[...document.querySelectorAll('.lab-parameter-fields input')].every(e=>{
      const r=e.getBoundingClientRect();return r.width>0 && r.left>=0 && r.right<=390;
    })`));
  await click('.lab-parameters summary');
  await click('[data-next]');
  await run("document.querySelector('.lab-chart-grid').scrollIntoView()");
  await shot('explore-market-charts-390');
  check('Mobile results reflow without horizontal table scrolling',
    await run("document.querySelector('.lab-table').scrollWidth===document.querySelector('.lab-table').clientWidth"));
  await run("document.querySelector('.lab-table').scrollIntoView()");
  await shot('explore-market-results-390');
  await tab.call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await tab.call('Page.reload',{ignoreCache:true});
  await delay(400);
  await route('slide/close');
  check('Reduced motion immediately displays the final closing state',
    await run(`reduceMotion && document.querySelector('#portrait-frame').textContent.includes('Thank you. Questions?') &&
      [...document.querySelectorAll('#portrait-frame [style^=opacity]')].every(e=>e.style.opacity==='1')`));
  await tap('[data-story-prev]');
  check('Reduced motion also bypasses transitions on navigation',
    await run(`document.querySelector('#portrait-frame').getAnimations().length===0 &&
      beats[presentation.current()].scene==='loop'`));
  check('Mode changes and experiments work with browser networking offline',
    !tab.requests.some(url=>/^https?:/.test(url)));
  await writeFile(`${root}/interactions.json`,JSON.stringify({results},null,2));
  console.log(`${results.length} interactive and responsive checks passed.`);
} finally {
  await instance.close();
}
