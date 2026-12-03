import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { browser } from './browser.mjs';

const options=Object.fromEntries(process.argv.slice(2).map(x=>{
  const [key,...value]=x.replace(/^--/,'').split('=');
  return [key,value.join('=')||true];
}));
const profiles={draft:[854,480,15],review:[1280,720,30],final:[1920,1080,30]};
const profile=options.profile||'review';
if(!profiles[profile]) throw new Error('Use draft, review or final.');
const [width,height,fps]=profiles[profile];
const ffmpeg=process.env.FFMPEG_BIN||'ffmpeg';
const file='dist/presentation.html';
const browserProcess=await browser({width,height});
const tab=await browserProcess.tab(file);
await tab.evalJS('document.fonts.ready.then(() => document.fonts.check("850 60px Montserrat"))');
const beats=await tab.evalJS('presentation.beats');
const mainCount=await tab.evalJS('presentation.mainCount');
const reserve=await tab.evalJS('TIMELINE.reserve_seconds');
const directory=`build/renders/${profile}`;
const jobs=Number(options.jobs||2);

function ffmpegTask(args,stdin=false) {
  const child=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y',...args],{
    windowsHide:true,stdio:[stdin?'pipe':'ignore','ignore','pipe']
  });
  let error='';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data',s=>{error+=s;});
  child.stdin?.on('error',()=>{});
  const done=new Promise((ok,fail)=>{
    child.once('error',fail);
    child.once('close',code=>code===0?ok():fail(new Error(error||'FFmpeg exited '+code)));
  });
  return {child,done};
}
async function frame(view,index,p,format='png',video=false) {
  await view.evalJS(`presentation.${video?'videoFrame':'frame'}(${index},${p})`);
  const image=await view.call('Page.captureScreenshot',{format,quality:format==='jpeg'?91:undefined,
    fromSurface:true,optimizeForSpeed:format==='jpeg'});
  return Buffer.from(image.data,'base64');
}
async function pdf() {
  await tab.evalJS('presentation.pdf()');
  await tab.evalJS('document.fonts.ready.then(() => true)');
  const document=await tab.call('Page.printToPDF',{preferCSSPageSize:true,printBackground:true});
  await writeFile('dist/presentation.pdf',Buffer.from(document.data,'base64'));
}
async function review() {
  await mkdir('build/previews',{recursive:true});
  await mkdir('build/validation',{recursive:true});
  const geometry=[];
  const phases=options.slice?[0,.25,.5,.75,1]:[0,.25,.55,.80,1];
  for(let i=0;i<beats.length;i++) {
    const b=beats[i];
    if(options.slice && !['concentration-live','price','zero'].includes(b.scene)) continue;
    const samples=i<mainCount?phases:[1];
    for(let j=0;j<samples.length;j++) {
      const p=samples[j];
      const boxes=await tab.evalJS(`presentation.geometry(${i},${p})`);
      geometry.push({id:b.id,scene:b.scene,p,boxes});
      await writeFile(`build/previews/${b.id}-${j}.png`,await frame(tab,i,p));
    }
  }
  await writeFile('build/validation/geometry.json',JSON.stringify(geometry));
  console.log(`Captured ${geometry.length} browser frames.`);
}
async function verify() {
  const results=[];
  const check=(name,test)=>{assert(test,name);results.push(name);};
  const state=()=>tab.evalJS('presentation.current()');
  const progress=()=>tab.evalJS(`document.querySelector('#stage [data-progress-fill]')?.getAttribute('data-progress-fill') ?? null`);
  check('Opened the actual file:// export at the first checkpoint',await state()===0);
  const firstProgress=await progress();
  await delay(4000);
  check('Opening animation holds for presenter input',await state()===0);
  await tab.key('ArrowRight','ArrowRight',39);
  check('The first advance triggers the illustrative Buy',await state()===0 &&
    await tab.evalJS('!buyPending'));
  await tab.key('ArrowRight','ArrowRight',39);
  check('Right arrow advances one checkpoint',await state()===1);
  await tab.key(' ','Space',32);
  check('Space advances one checkpoint',await state()===2);
  const forwardProgress=await progress();
  await tab.key('ArrowLeft','ArrowLeft',37);
  await delay(1150);
  check('Left arrow returns to the previous final state',await state()===1 &&
    /trillion/i.test(await tab.evalJS('document.querySelector("#stage").textContent')));
  check('The solid progress line responds to forward and backward navigation',
    Number(firstProgress)===1/mainCount && Number(forwardProgress)===3/mainCount &&
    Number(await progress())===2/mainCount);
  await tab.key('r','KeyR',82);
  check('Replay redraws the current beat',await state()===1);
  await tab.key('f','KeyF',70);
  await delay(200);
  check('F enters fullscreen',await tab.evalJS('Boolean(document.fullscreenElement)'));
  await tab.key('f','KeyF',70);
  await delay(200);
  check('F exits fullscreen',!await tab.evalJS('Boolean(document.fullscreenElement)'));
  await tab.key('End','End',35);
  await tab.key('ArrowRight','ArrowRight',39);
  check('The closing frame holds before discussion',await state()===mainCount-1);
  check('The closing frame fills the progress line',Number(await progress())===1);
  await tab.key('a','KeyA',65);
  check('A opens the appendix menu and focuses its first slide',await tab.evalJS(
    'document.querySelector("#menu").open && document.activeElement===document.querySelector("#links").children[8]'));
  await tab.key('Enter','Enter',13);
  check('Enter opens the selected appendix slide',await state()===mainCount);
  check('The appendix uses the neutral divider',await progress()===null);
  await tab.key('ArrowRight','ArrowRight',39);
  check('Right arrow advances within the appendix',await state()===mainCount+1);
  await tab.key('m','KeyM',77);
  check('M exposes every chapter and appendix slide',await tab.evalJS(
    'document.querySelector("#links").children.length')===8+beats.length-mainCount);
  await tab.key('Escape','Escape',27);
  check('Escape closes the chapter menu',!await tab.evalJS('document.querySelector("#menu").open'));
  const destinations=await tab.evalJS(`[...document.querySelector('#links').children].map(button=>{
    button.click(); return presentation.current();
  })`);
  const chapterStarts=[...new Set(beats.slice(0,mainCount).map(b=>b.chapter))]
    .map(c=>beats.findIndex(b=>b.chapter===c));
  const appendixSlides=beats.slice(mainCount).map((_,i)=>mainCount+i);
  assert.deepEqual(destinations,[...chapterStarts,...appendixSlides]);
  check('Every chapter and appendix destination reaches its expected checkpoint',true);
  await tab.key('Home','Home',36);
  check('Home returns to the beginning',await state()===0);
  const slideText=await tab.evalJS(`presentation.beats.map((beat,index)=>{
    presentation.frame(index);
    return [...document.querySelectorAll('#stage text')].map(text=>text.textContent);
  })`);
  check('Every slide credits Igor Józefowicz exactly once',
    slideText.every(slide=>slide.filter(text=>text==='Igor Józefowicz').length===1));
  const internalCode=/\b(?:C\d{2}|APP)\.\d{2}\b/;
  check('Slides and accessibility announcements omit checkpoint codes',
    !slideText.flat().some(text=>internalCode.test(text)) &&
    !internalCode.test(await tab.evalJS('document.querySelector("#status").textContent')));
  const holdings=slideText[beats.findIndex(b=>b.scene==='compress')];
  check('The dated VOO slide displays the calculated $1,000 allocation',
    ['NVIDIA','Apple','Microsoft','Amazon','$83.80','$73.69','$57.75','$37.08'].every(text=>holdings.includes(text)) &&
    holdings.some(text=>text.includes('September 30, 2026')));
  check('Browser network was offline and made no HTTP(S) requests',!tab.requests.some(x=>/^https?:/.test(x)));
  check('Slide markup contains no speaker notes',!await tab.evalJS(
    'document.documentElement.outerHTML.includes("[ADVANCE") || document.documentElement.outerHTML.includes("OPTIONAL IF TIME ALLOWS")'));
  await mkdir('build/validation',{recursive:true});
  await writeFile('build/validation/browser.json',JSON.stringify({results,requests:tab.requests.map(
    url=>url.startsWith('file:')?'file:// presentation.html':url)},null,2));
  console.log(results.join('\n'));
}

async function concatenate(paths,output,list) {
  const quoted=p=>resolve(p).replaceAll('\\','/').replaceAll("'", "'\\''");
  await writeFile(list,paths.map(p=>"file '"+quoted(p)+"'").join('\n')+'\n');
  await ffmpegTask(['-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',output]).done;
}
async function encode(view,index) {
  const b=beats[index];
  const hold=b.hold+(index===mainCount-1?reserve:0);
  const motion=await view.evalJS(`presentation.videoMotion(${index})`);
  const count=Math.ceil(motion*fps)+1;
  const path=`${directory}/${b.id}.mp4`;
  const filters='scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,'+
    `tpad=stop_mode=clone:stop=${hold*fps-count}`;
  const task=ffmpegTask(['-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-an','-vf',filters,'-c:v','libx264','-preset','veryfast',
    '-threads','4','-filter_threads','1','-crf','17','-pix_fmt','yuv420p','-profile:v','high',
    '-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-movflags','+faststart',path],true);
  task.done.catch(()=>{});
  try {
    for(let f=0;f<count;f++){
      const image=await frame(view,index,motion*f/(count-1),'jpeg',true);
      if(!task.child.stdin.write(image)) await Promise.race([once(task.child.stdin,'drain'),task.done]);
    }
    task.child.stdin.end();
    await task.done;
  } catch(e) {
    task.child.kill();
    throw e;
  }
  console.log(`${b.id} · ${b.name} · ${hold} s`);
}
async function video() {
  await mkdir(directory,{recursive:true});
  await mkdir('dist/chapters',{recursive:true});
  const all=beats.slice(0,mainCount).map((b,i)=>({...b,index:i}));
  const chapter=options.chapter ? Number(options.chapter)-1 : null;
  if(chapter!==null && !all.some(b=>b.chapter===chapter)) throw new Error('Chapter must be 1 through 8.');
  const selected=chapter===null?all:all.filter(b=>b.chapter===chapter);
  const views=await Promise.all(Array.from({length:jobs},()=>browserProcess.tab(file)));
  await Promise.all(views.map(view=>view.evalJS('document.fonts.ready.then(() => true)')));
  let next=0;
  await Promise.all(views.map(async view=>{
    while(next<selected.length) await encode(view,selected[next++].index);
    await view.close();
  }));
  const clips=[];
  for(const c of new Set(selected.map(b=>b.chapter))) {
    const n=String(c+1).padStart(2,'0');
    const output=profile==='final'?`dist/chapters/${n}.mp4`:`${directory}/chapter-${n}.mp4`;
    await concatenate(selected.filter(b=>b.chapter===c).map(b=>`${directory}/${b.id}.mp4`),
      output,`${directory}/chapter-${n}.txt`);
    clips.push(output);
  }
  if(chapter===null) await concatenate(clips,profile==='final'?'dist/presentation.mp4':`${directory}/presentation.mp4`,
    `${directory}/full.txt`);
}

try {
  if(options.verify) await verify();
  else if(options.pdf) await pdf();
  else if(options.video) await video();
  else await review();
} finally {
  await browserProcess.close();
}
