// The renderer uses a common 1600 × 900 coordinate system for live and print.
const W = 1600, H = 900;
const C = {
  bg:'#080F1D', panel:'#101A2D', paper:'#F8FAFC', muted:'#A5B5CB', grid:'#27394F',
  cyan:'#38BDF8', amber:'#FBBF24', violet:'#A78BFA', teal:'#2DD4BF', rose:'#FB7185'
};
const esc = value => String(value).replace(/[&<>"']/g, ch =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const clamp = x => Math.max(0, Math.min(1, x));
const lerp = (a,b,t) => a+(b-a)*t;
const ease = x => { const t=clamp(x); return t*t*(3-2*t); };
const phase = (p,a,b) => ease((p-a)/(b-a));
const money = x => (x<0 ? '−' : '')+'$'+Math.round(Math.abs(x)).toLocaleString('en-US');
const pct = (x, places=0) => (100*x).toFixed(places)+'%';
const heading = (x,y,s,o={}) => txt(x,y,s,{size:35,weight:700,...o});
const label = (x,y,s,o={}) => txt(x,y,s,{size:22,weight:480,color:C.muted,...o});
const number = (x,y,s,o={}) => txt(x,y,s,{size:58,weight:830,...o});
function txt(x,y,s,{size=32,color=C.paper,weight=450,align='start',spacing=0}={}) {
  return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${align}" letter-spacing="${spacing}">${esc(s)}</text>`;
}
function lines(x,y,rows,opts={}) {
  return rows.map((s,i)=>txt(x,y+i*(opts.leading||48),s,opts)).join('');
}
const group = (s,opacity=1,transform='') => `<g opacity="${clamp(opacity)}" transform="${transform}">${s}</g>`;
const move = (s,x,y,opacity=1) => group(s,opacity,`translate(${x} ${y})`);
const box = (x,y,w,h,fill=C.panel,stroke=C.grid,r=10,sw=1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const circle = (x,y,r,fill,stroke='none',sw=1) =>
  `<circle cx="${x}" cy="${y}" r="${Math.max(0,r)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const path = (d,color=C.grid,sw=2,dash='',arrow=false) =>
  `<path d="${d}" stroke="${color}" stroke-width="${sw}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${dash?'stroke-dasharray="'+dash+'"':''} ${arrow?'marker-end="url(#arrow)"':''}/>`;
const line = (x,y,ex,ey,color=C.grid,sw=2,dash='',arrow=false) =>
  path(`M${x},${y} L${ex},${ey}`,color,sw,dash,arrow);
const reveal = (s,p,a=0,b=0.35) => group(s,phase(p,a,b));
const definitions = `<defs>
  <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto" markerUnits="strokeWidth"><path d="M1 1L6 4L1 7" fill="none" stroke="context-stroke" stroke-linecap="round" stroke-width="1.25"/></marker>
  <pattern id="grid" width="56" height="56" patternUnits="userSpaceOnUse"><path d="M56 0H0V56" fill="none" stroke="#283A50" stroke-opacity=".38" stroke-width="1"/></pattern>
  <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#F1F5F9" stroke-opacity=".26" stroke-width="2"/></pattern>
  <radialGradient id="wash" cx="75%" cy="25%" r="80%"><stop stop-color="#122238"/><stop offset="1" stop-color="#080F1D"/></radialGradient>
</defs>`;
function substrate() {
  return box(0,0,W,H,'url(#wash)','none',0);
}
function frame(beat,progress) {
  const c=beat.chapter;
  const nav = c === null ? 'DISCUSSION APPENDIX' : TIMELINE.chapters[c].act.toUpperCase();
  const left=88, right=1512, baseline=817;
  const fill=progress===null ? '' :
    `<g data-progress-fill="${progress}">${line(left,baseline,lerp(left,right,progress),baseline,C.cyan,3)}</g>`;
  return label(88,65,nav,{size:17,spacing:1.75})+
    line(left,baseline,right,baseline,C.grid,3)+fill+
    txt(right,846,TIMELINE.presenter,{align:'end',size:20,color:C.muted});
}
const title = (s,sub='') => heading(88,153,s,{size:Math.min(59,2520/s.length),weight:780,spacing:-.9})+
  (sub?txt(90,202,sub,{color:C.muted,size:Math.min(27,2430/sub.length)}):'');
const footer = (s,color=C.muted) => label(90,789,s,{size:18,color});
function asset(x,y,r,id,{color=C.cyan,fill='#12334A',show=true}={}) {
  return circle(x,y,r,fill,color,2)+
    (show ? txt(x,y+Math.min(r*.32,15),id,{size:Math.min(r*1.35,47),align:'middle',weight:700,color}) : '');
}
function tokens(x,y,s=1,ids='ABCD',type='basket') {
  if(type==='share') return move(group(box(-36,-20,72,40,'#102E41',C.cyan,5,2)+
    label(0,7,'ETF',{align:'middle',size:18,color:C.cyan}),1,`scale(${s})`),x,y);
  return move(group([...ids].map((id,i)=>asset((i-(ids.length-1)/2)*29,0,13,id)).join(''),
    1,`scale(${s})`),x,y);
}
function node(x,y,w,h,name,sub,color=C.cyan) {
  return box(x-w/2,y-h/2,w,h,'#101D30',C.grid,11)+line(x-w/2+13,y-h/2,x+w/2-13,y-h/2,color,3)+
    heading(x,y-1,name,{size:31,align:'middle'})+
    (sub ? txt(x,y+36,sub,{size:23,color:C.muted,align:'middle'}) : '');
}
function bar(x,y,w,h,weights,ids,op=1,places=0,showValues=true) {
  let left=x;
  return group(weights.map((v,i)=>{
    const width=w*v;
    if(width < 1) return '';
    const color=i%2===0?'#184B65':'#13374D';
    const text=ids[i]+(showValues&&width>83?'  '+pct(v,places):'');
    const size=Math.min(29,h*.52,(width-12)/(Math.max(1,text.length)*.56));
    const part=box(left,y,width,h,color,C.bg,3,2)+
      (i%2===1?box(left,y,width,h,'url(#hatch)','none',3):'')+
      (text && width>48 ? txt(left+width/2,y+h/2+size*.34,text,{size,align:'middle',weight:650}) : '');
    left+=width;
    return part;
  }).join(''),op);
}
function universeLayout(i,kind='orbit') {
  if(kind==='grid') return [188+(i%18)*70,300+Math.floor(i/18)*62];
  const angle=i*2.3999632297-.7, r=Math.sqrt((i+.5)/108);
  return [1000+Math.cos(angle)*r*486,458+Math.sin(angle)*r*299];
}
function marketNodes(p,{from='orbit',to='orbit',highlight=[],center=null,scale=1,connect=false}={}) {
  const list=DATA.sampling.universe;
  return list.map((item,i)=>{
    const [ax,ay]=universeLayout(i,from),[bx,by]=universeLayout(i,to);
    const q=phase(p,(i%17)*.018,.63+(i%17)*.018);
    const x=lerp(ax,bx,q),y=lerp(ay,by,q);
    const base=center||[x,y];
    const px=lerp(base[0],x,scale),py=lerp(base[1],y,scale);
    const active=highlight.includes(i);
    const r=active?12:3.2+Math.sqrt(item.cap)*.95;
    const visible=i===0?1:phase(p,.05+(i%19)*.012,.26+(i%19)*.020);
    const spoke=connect&&i%5===0?line(px,py,1045,484,C.grid,1):'';
    return group(spoke+asset(px,py,r,item.id,{show:false,color:active?C.cyan:'#425B74',
      fill:active?'#154361':'#172B40'}),visible);
  }).join('');
}
function plot({x,y,w,h,series,min,max,xTicks,yTicks,xTitle,yTitle,progress=1}) {
  const toY=v=>y+h-(v-min)/(max-min)*h;
  const n=series.find(s=>!s.reference).values.length-1;
  const toX=i=>x+i*w/n;
  let result=yTicks.map(([v,s])=>line(x,toY(v),x+w,toY(v),C.grid,1)+
    label(x-13,toY(v)+6,s,{align:'end',size:20})).join('');
  result+=line(x,y+h,x+w,y+h,C.muted,1)+line(x,y,x,y+h,C.muted,1);
  result+=xTicks.map(([v,s])=>line(toX(v),y+h,toX(v),y+h+7,C.muted,1)+
    label(toX(v),y+h+28,s,{align:'middle',size:20})).join('');
  result+=label(x,y-16,yTitle,{size:19})+label(x+w,y+h+53,xTitle,{size:18,align:'end'});
  series.forEach(s=>{
    if(s.reference) {
      result+=line(x,toY(s.value),x+w,toY(s.value),s.color,2,'8 8');
      return;
    }
    const end=progress*n, whole=Math.floor(end);
    const coords=s.values.slice(0,whole+1).map((v,i)=>[toX(i),toY(v)]);
    if(end>whole) coords.push([toX(end),toY(lerp(s.values[whole],s.values[whole+1],end-whole))]);
    result+=path(coords.map(([a,b],i)=>(i?'L':'M')+a+','+b).join(' '),s.color,4,s.dash||'');
    const [ex,ey]=coords.at(-1);
    result+=s.square?box(ex-5,ey-5,10,10,s.color,C.bg,1):circle(ex,ey,6,s.color,C.bg,1);
  });
  return result;
}
function key(x,y,items) {
  return items.map(({text,color,dash},i)=>line(x,y+i*36-7,x+40,y+i*36-7,color,3,dash||'')+
    txt(x+53,y+i*36,text,{size:23,color:C.muted})).join('');
}
const dataRow = (x,y,key,value,color=C.paper,w=520) =>
  line(x,y+16,x+w,y+16,C.grid)+txt(x,y,key,{size:27,color:C.muted})+
  txt(x+w,y,value,{size:29,color,align:'end',weight:650,mono:true});
