import { spawn } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

export async function chromePath() {
  const cache=process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA,'ms-playwright');
  const cached=cache && existsSync(cache) ? (await readdir(cache)).filter(n=>n.startsWith('chromium_headless_shell-'))
    .sort().reverse().map(n=>join(cache,n,'chrome-headless-shell-win64','chrome-headless-shell.exe')) : [];
  return [process.env.CHROME_BIN,...cached,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
}

export async function browser({width=1600,height=900}={}) {
  const executable=await chromePath();
  if(!executable) throw new Error('Set CHROME_BIN to a Chromium or Chrome executable.');
  const build=resolve('build');
  const profile=await mkdtemp(join(build,'browser-'));
  const flags=['--headless','--disable-background-networking','--disable-extensions',
    '--disable-sync','--no-default-browser-check','--no-first-run','--disable-gpu',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost','--remote-debugging-port=0',
    '--autoplay-policy=no-user-gesture-required','--no-sandbox','--disable-dev-shm-usage',
    '--mute-audio',`--user-data-dir=${profile}`,'about:blank'];
  const child=spawn(executable,flags,{stdio:'ignore',windowsHide:true});
  let socket, launchError;
  child.on('error',e=>{launchError=e;});
  const exited=new Promise(done=>child.once('close',done));
  async function close() {
    socket?.close();
    child.kill();
    await Promise.race([exited,delay(1500)]);
    if(dirname(resolve(profile))===build) {
      await rm(profile,{recursive:true,force:true,maxRetries:1}).catch(()=>{});
    }
  }
  try {
    const portFile=join(profile,'DevToolsActivePort');
    for(let i=0;i<180&&!existsSync(portFile)&&child.exitCode===null&&!launchError;i++) await delay(50);
    if(launchError) throw launchError;
    if(!existsSync(portFile)) throw new Error('Chromium did not expose a DevTools port.');
    const [port,path]=(await readFile(portFile,'utf8')).trim().split(/\r?\n/);
    socket=new WebSocket('ws://127.0.0.1:'+port+path);
    await new Promise((ok,fail)=>{
      socket.addEventListener('open',ok,{once:true});
      socket.addEventListener('error',fail,{once:true});
    });
    const pending=new Map(), listeners=[];
    let msgId=0;
    socket.addEventListener('message',e=>{
      const m=JSON.parse(e.data);
      if(m.id) {
        const request=pending.get(m.id);
        pending.delete(m.id);
        if(m.error) request.reject(new Error(m.error.message));
        else request.resolve(m.result);
      } else {
        for(const listen of listeners) listen(m);
      }
    });
    const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
      const id=++msgId;
      pending.set(id,{resolve,reject});
      socket.send(JSON.stringify({id,method,params,sessionId}));
    });
    async function tab(file) {
      const {targetId}=await send('Target.createTarget',{url:'about:blank'});
      const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
      const call=(method,params)=>send(method,params,sessionId);
      const evalJS=async expression=>{
        const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
        if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
        return r.result.value;
      };
      const key=async (key,code=key,virtual=0)=>{
        for(const type of ['keyDown','keyUp']) {
          await call('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:virtual});
        }
      };
      await call('Page.enable');
      await call('Network.enable');
      const requests=[];
      listeners.push(m=>{
        if(m.sessionId===sessionId && m.method==='Network.requestWillBeSent') requests.push(m.params.request.url);
      });
      await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
      await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
      const loaded=new Promise(done=>listeners.push(m=>{
        if(m.sessionId===sessionId && m.method==='Page.loadEventFired') done();
      }));
      const navigation=await call('Page.navigate',{url:pathToFileURL(resolve(file)).href});
      if(navigation.errorText) throw new Error(navigation.errorText);
      await loaded;
      return {call,evalJS,key,requests,close:()=>send('Target.closeTarget',{targetId})};
    }
    return {tab,close};
  } catch(e) {
    await close();
    throw e;
  }
}
