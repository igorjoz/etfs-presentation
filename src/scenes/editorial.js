// Editorial comparisons share the same color semantics and source data in both layouts.
const fundHistory=DATA.statistics.fund_history;
const marketOwnership=DATA.statistics.stock_ownership;
const latestYear=fundHistory.observations.at(-1);
const marketRounding=100-marketOwnership.index-marketOwnership.active-marketOwnership.other;
const comparisonPlot={x:355,y:563,w:630,h:58};

function shareBand(x,y,w,h,shares,colors) {
  let left=x;
  return shares.map((share,i)=>{
    const segment=w*share/100;
    const rect=box(left,y,segment,h,colors[i],'none',0);
    left+=segment;
    return rect;
  }).join('');
}
function ownershipBand(p) {
  const q=phase(p,.08,.72);
  const a=comparisonPlot;
  const shares=[lerp(latestYear.index,marketOwnership.index,q),
    lerp(latestYear.active,marketOwnership.active,q),marketOwnership.other*q,marketRounding*q];
  return shareBand(lerp(a.x,90,q),lerp(a.y,430,q),lerp(a.w,1420,q),lerp(a.h,102,q),
    shares,[C.cyan,C.amber,'#41546E','url(#hatch)']);
}
function strategyIllustration(p) {
  const layout=[...M.w];
  const active=[.18,.26,.12,.44];
  const q=phase(p,.26,.69);
  const sizes=[49,43,35,27];
  return [active,layout].map((target,side)=>{
    const x=side?800:0, color=side?C.cyan:C.amber;
    const fill=side?'#1D6389':'#896415';
    const weights=target.map((w,i)=>lerp(.25,w,q));
    let offset=0;
    return weights.map((weight,i)=>{
      const start={x:x+33+i*106-sizes[i]/2,y:26-sizes[i]/2,w:sizes[i],h:sizes[i]};
      const end={x:x+offset,y:105,w:weight*407,h:60};
      offset+=end.w;
      const g=mixTile(start,end,q);
      return box(g.x,g.y,g.w,g.h,fill,color,lerp(11,2,q),1.2)+
        txt(g.x+g.w/2,g.y+g.h/2+6,ids[i],{size:18,weight:730,align:'middle'});
    }).join('');
  });
}
scenes.strategies = p => {
  const diagrams=strategyIllustration(p);
  return title('Two strategies. Same market.','Both portfolios start with the same four fictional companies.')+
    heading(102,315,'Active investing',{size:42,color:C.amber})+
    heading(902,315,'Passive investing',{size:42,color:C.cyan})+
    move(diagrams[0],102,369)+move(diagrams[1],102,369)+
    reveal(lines(102,584,['Choose holdings and weights.','Often aims to outperform a benchmark.'],
      {size:28,color:C.muted,leading:40}),p,.25,.68)+
    reveal(lines(902,584,['Follow predefined index rules.','Aims to track a benchmark.'],
      {size:28,color:C.muted,leading:40}),p,.25,.68)+
    reveal(heading(800,727,'Different objectives. Both can use algorithms.',
      {size:41,align:'middle'}),p,.65,.95)+
    footer('Illustration · the passive example weights companies by market value.');
};

scenes.crowd = p => {
  const {x,y,w,h}=comparisonPlot;
  return title('The rise of passive investing','Share of net assets in U.S. long-term mutual funds and ETFs.')+
    fundHistory.observations.map((ob,i)=>{
      const rowY=y+(i-3)*91;
      const show=phase(p,i*.145,.29+i*.145);
      return group(heading(89,rowY+39,String(ob.year),{size:29})+
        shareBand(x,rowY,w,h,[ob.index,ob.active],[C.cyan,C.amber])+
        heading(x+15,rowY+39,ob.index+'%',{size:26,color:C.bg})+
        heading(x+w-16,rowY+39,ob.active+'%',{size:26,color:C.bg,align:'end'})+
        txt(x+w+28,rowY+37,'$'+ob.assets_trillion.toFixed(1)+'T total',{size:24,color:C.muted}),show);
    }).join('')+
    reveal(number(1174,474,latestYear.index+'%',{size:125,color:C.cyan})+
      lines(1179,525,['Index share','at year-end 2025'],{size:23,leading:32,color:C.muted}),p,.6,.96)+
    label(355,256,'Index funds',{size:21,color:C.cyan,weight:650})+
    label(985,256,'Active funds',{size:21,color:C.amber,weight:650,align:'end'})+
    reveal(heading(90,718,'$'+fundHistory.index_assets_2025_trillion.toFixed(1)+' trillion in index funds at year-end 2025.',{size:37}),p,.59,.98)+
    footer('Year-end observations · excludes money market funds and commodity ETFs · ICI 2026 Fact Book, Figure 2.5  [S13]');
};

scenes['stock-market'] = p => {
  const q=phase(p,.33,.79);
  return title('The denominator changes','A fund industry statistic and a stock ownership statistic answer different questions.')+
    group(heading(90,329,latestYear.index+'% of U.S. long-term fund assets',{size:46,color:C.cyan}),1-phase(p,.10,.44))+
    reveal(number(85,377,marketOwnership.index+'%',{size:137,color:C.cyan})+
      lines(431,300,['of U.S. stock market value was held by','domestic equity index mutual funds and ETFs.'],
        {size:33,weight:680,leading:49}),p,.33,.79)+
    ownershipBand(p)+
    group([[90,marketOwnership.index,'Index domestic equity'],[503,marketOwnership.active,'Active domestic equity'],
      [925,marketOwnership.other,'Other investors']].map(([x,share,name],i)=>
      number(x,632,share+'%',{size:61,color:[C.cyan,C.amber,C.paper][i]})+
      label(x,671,name,{size:23})+
      (i===2?label(x,702,'Includes institutions and individuals',{size:19}):
        label(x,702,'Mutual funds and ETFs',{size:19}))).join(''),q)+
    footer('U.S. stock market capitalization · year-end 2025 · reported shares total 99% due to rounding · ICI, Figure 2.6  [S14]');
};

const basketEffect=X.strong;
scenes['basket-impact'] = p => {
  const news=phase(p,.12,.33), flow=phase(p,.37,.67), effects=phase(p,.60,.92);
  return title('Can trading one basket move several stocks?','A hypothetical trade reaches four companies at once.')+
    reveal(heading(110,281,'Company A gets good news',{size:30,color:C.amber})+
      line(248,303,248,361,C.amber,3,'',true),p,.08,.34)+
    [0,1,2,3].map(i=>{
      const x=248+i*368;
      return asset(x,432,62,ids[i],{color:i===0&&news>.02?C.amber:C.cyan,fill:C.panel})+
        group(line(x,565,x,513,C.cyan,3,'',true)+circle(x,lerp(560,515,flow),7,C.cyan),flow)+
        reveal(number(x,583,'+'+pct(basketEffect.impact[0][i]*effects,1),{size:41,align:'middle',color:C.cyan}),
          p,.64,.92);
    }).join('')+
    reveal(line(247,614,1352,614,C.cyan,2)+heading(800,661,'Temporary price effect from basket buying',
      {size:31,align:'middle',color:C.cyan}),p,.46,.74)+
    reveal(label(1352,325,'D gets no news',{size:25,align:'middle'})+
      heading(800,732,'Trading pressure alone can temporarily move D.',{size:34,align:'middle'}),p,.70,1)+
    footer('Illustrative first-step price effects · the model assumes a basket trade reaches all four stocks.  [S4, S5]');
};

scenes.loop = p => {
  const bend=phase(p,.02,.56), link=phase(p,.47,.86);
  return title('The market is an adaptive system')+pipeline(bend,link)+
    reveal(lines(800,451,['The algorithm watches','a market it can help shape.'],
      {size:38,align:'middle',weight:750,leading:49}),p,.48,.96)+
    reveal(path('M962,701 H1032 V741 H1083',C.teal,2,'6 7',true)+
      label(1104,749,'NO ORDERS · STOP',{color:C.teal,size:19}),p,.53,.88)+
    footer('Feedback may stabilize, amplify or have little effect. Informed trading can counter some mispricing.  [S4, S5, S8]');
};
