const X=Object.fromEntries(Object.entries(DATA.experiments).map(([name,{config}])=>[name,Labs.simulate(config)]));
const strong=X.strong, weak=X.weak;
const axisSteps=[0,6,12,18,24].map(i=>[i,String(i)]);
let projectedScenario='weak';
const responsePlot=(i,p,x,y,w,h,min,max,ticks,compared)=>plot({
  x,y,w,h,min,max,xTicks:axisSteps,yTicks:ticks.map(v=>[v,v.toFixed(2)]),
  xTitle:'SIMULATION STEP',yTitle:'NORMALIZED PRICE',progress:p,
  series:[{reference:true,value:strong.reference[i],color:C.violet},
    {values:strong.prices.map(row=>row[i]),color:C.amber},
    {values:compared.prices.map(row=>row[i]),color:C.paper,dash:'10 8',square:true}]
});
const toleranceText = (m,horizon) => m.first_within===null ? 'Beyond step '+horizon : 'Step '+m.first_within;
scenes.discovery = p => {
  const q=phase(p,.18,.72);
  return title('How information reaches prices','Price discovery is the process by which trading incorporates new information.')+
    node(280,403,334,122,'New information','A reports better results',C.amber)+
    node(800,403,334,122,'Orders','Traders act on the news',C.amber)+
    node(1320,403,334,122,'Market price','A’s trades set new quotes',C.teal)+
    line(456,403,621,403,C.amber,3,'6 7',true)+line(976,403,1141,403,C.amber,3,'6 7',true)+
    group(circle(lerp(470,607,q),403,8,C.amber)+circle(lerp(990,1126,q),403,8,C.amber),Math.sin(Math.PI*q))+
    reveal(tokens(1320,535,1.4,'A')+heading(800,663,'How quickly does the price adjust?',
      {align:'middle',size:48,color:C.amber})+footer('Hold the information shock fixed. Change how strongly prices respond.'),p,.39,.91);
};
scenes.pulse = p => {
  const q=phase(p,.14,.82);
  const expected=strong.reference[0].toFixed(2);
  return title('One news shock, one basket pulse','The shock changes A’s reference value. Basket pressure is distributed across all four stocks.')+
    heading(790,300,money(strong.config.pulse)+' in effective underlying order pressure',{color:C.cyan,align:'middle',size:33})+
    positions.map((x,i)=>{
      const on=i===0;
      return reveal(path(`M790,320 C790,365 ${x},345 ${x},421`,C.cyan,2,'5 7',true),p,.05,.6)+
        group(circle(lerp(790,x,q),lerp(328,431,q),6,C.cyan),Math.sin(Math.PI*q))+
        asset(x,470,40,ids[i])+reveal(number(x,575,money(strong.flow[0][i]),{size:40,color:C.cyan,align:'middle'}),
          p,.4,.85)+
        label(x,630,'REFERENCE  '+(on?expected:'1.00'),{align:'middle',size:21,color:C.violet});
    }).join('')+
    reveal(heading(800,719,'pᵢ(t+1) = pᵢ(t) + kᵢ [vᵢ(t) − pᵢ(t)] + Fᵢ(t)/Dᵢ',
      {size:42,align:'middle',color:C.violet}),p,.55,.98)+footer('Reduced-form toy model · one order-pressure pulse · k is adjustment per step');
};
scenes.comparison = p => {
  const q=phase(p,.05,.83), h=strong.config.steps;
  const compared=X[projectedScenario];
  const isDefault=compared===weak;
  const values=compared.prices.map(row=>row[3]);
  const maxD=isDefault?1.013:Math.max(1.013,Math.max(...values)+.004);
  return title(isDefault?'Change one parameter':'Compare prepared scenarios',
    isDefault?'Same starting prices, news shock, basket pressure and depths.':'Baseline versus '+marketPresets[projectedScenario].toLowerCase()+'.')+
    heading(146,267,'A · news + basket pressure',{size:33})+
    heading(867,267,'D · basket pressure only',{size:33})+
    responsePlot(0,q,147,329,595,288,.985,1.115,[1,1.05,1.10],compared)+
    responsePlot(3,q,868,329,595,288,.997,maxD,isDefault?[1,1.01]:[1,Math.floor(maxD*100)/100],compared)+
    key(150,717,[{text:'Baseline (k = '+strong.config.k+')',color:C.amber},
      {text:marketPresets[projectedScenario]+' (k = '+compared.config.k+')',color:C.paper,dash:'10 8'}])+
    reveal(dataRow(868,717,'A within 0.005',
      toleranceText(strong.metrics[0],h)+' / '+toleranceText(compared.metrics[0],h),C.teal,595),p,.69,.97)+
    footer('Dashed violet: modeled reference · panels use different Y scales');
};
scenes.depth = p => {
  const q=phase(p,.16,.8);
  return title('Dollar flow meets market depth','At the starting prices, depth is proportional to capitalization weight.')+
    label(113,325,'ASSET')+label(441,325,'ORDER PRESSURE',{align:'middle'})+
    label(813,325,'DEPTH · USD / PRICE UNIT',{align:'middle'})+
    label(1261,325,'FLOW / DEPTH',{align:'middle'})+
    positions.map((_,i)=>{
      const y=390+i*78;
      return reveal(line(91,y+34,1489,y+34,C.grid)+asset(139,y-5,24,ids[i])+
        number(441,y+8,money(strong.flow[0][i]),{size:35,align:'middle',color:C.cyan})+
        number(813,y+8,money(strong.config.depth[i]),{size:35,align:'middle'})+
        number(1261,y+8,pct(strong.impact[0][i],1),{size:35,align:'middle',color:C.teal}),
        q,i*.13,i*.13+.45);
    }).join('')+footer('The common +1.0% is the basket-pressure term alone. The news term moves A by an additional amount.');
};
scenes.evidence = p => title('What the experiment explains','A synthetic mechanism alongside evidence from real markets')+
  reveal(node(405,399,600,133,'Shock transmission','Basket trading can move securities together.',C.rose)+
    node(1195,399,600,133,'Price discovery','ETF trading can also reveal information.',C.teal),p,0,.62)+
  reveal(lines(800,584,['A 2018 study linked ETF ownership to stock volatility in its U.S. sample.',
    'Outcomes depend on liquidity, incentives and which market participants trade.'],
    {align:'middle',size:30,weight:560,leading:57}),p,.39,.91)+
  footer('The model is uncalibrated and cannot infer how passive ownership changes k.  [S4–S7]');

const loopLabels=[['Market prices','Company A–D quotes'],['Index rules','Compute weights'],
  ['Portfolio allocations','Compare target and holdings'],['Order execution','Only when orders are needed']];
const flat=[[251,476],[617,476],[983,476],[1349,476]];
const cyc=[[800,270],[1242,490],[800,701],[358,490]];
function pipeline(q,connect=0) {
  const lift=phase(q,0,.31), shift=phase(q,.29,.80), settle=phase(q,.78,1);
  const lifted=[270,476,701,592];
  const xy=flat.map(([x,y],i)=>[lerp(x,cyc[i][0],shift),
    lerp(lerp(y,lifted[i],lift),cyc[i][1],settle)]);
  const topology=[
    [[166,0],[0,-61],[222,0],[0,-112]],
    [[0,61],[166,0],[0,117],[222,0]],
    [[-166,0],[0,61],[-222,0],[0,117]]
  ];
  const point=([x,y],[dx,dy],[ex,ey])=>[x+lerp(dx,ex,q),y+lerp(dy,ey,q)].join(',');
  let geometry=topology.map(([a,b,c,d],i)=>path(
    `M${point(xy[i],[163,0],a)} C${point(xy[i],[178,0],c)} ${point(xy[i+1],[-178,0],d)} ${point(xy[i+1],[-163,0],b)}`,
    C.cyan,3,'',true)).join('');
  geometry+=group(path('M358,429 C358,317 412,270 634,270',C.teal,3,'8 8',true)+
    label(402,351,'POTENTIAL PRICE IMPACT',{size:18,color:C.teal}),connect);
  geometry+=xy.map(([x,y],i)=>node(x,y,314,104,...loopLabels[i],i===0?C.violet:C.cyan)).join('');
  return geometry;
}
scenes.pipeline = p => title('A one-way pipeline?','Follow the same four companies from market prices to a trading decision.')+
  reveal(pipeline(0),p,0,.64)+reveal(tokens(251,598,1.55),p,.19,.68)+
  reveal(path('M983,535 V618 H1324',C.teal,2,'6 7',true)+
    label(1324,657,'NO ORDERS  ·  STOP BEFORE EXECUTION',{align:'end',color:C.teal}),p,.44,.92);
scenes.loop = p => {
  const bend=phase(p,.02,.57),link=phase(p,.45,.83),news=phase(p,.71,1);
  return title('An adaptive system')+pipeline(bend,link)+
    reveal(heading(800,467,'AN ADAPTIVE SYSTEM',{size:42,align:'middle'})+
      heading(800,520,'Information · capital · liquidity',{size:26,color:C.muted,align:'middle'}),p,.35,.76)+
    group(line(462,588,554,588,C.amber,2,'7 7',true)+
      circle(lerp(459,540,news),588,9,C.amber)+circle(567,588,7,C.bg,C.rose,2)+
      label(583,593,'MISPRICING CAN REWARD RESEARCH AND TRADING',{color:C.amber,size:19}),
      news)+reveal(path('M966,703 H1031 V742 H1085',C.teal,2,'6 7',true)+
        label(1100,750,'NO ORDERS · STOP',{color:C.teal,size:19}),p,.57,.88)+
      footer('Feedback may stabilize, amplify or have little effect.  [S4, S5, S8]');
};
scenes.lessons = p => {
  const messages=[
    ['Infrastructure','Passive investing turns a benchmark into an operational system.'],
    ['Alignment','Efficient tracking connects holdings, prices and market participants.'],
    ['Feedback','At scale, the resulting trades may affect the market being tracked.']
  ];
  return title('Three conclusions')+messages.map(([name,desc],i)=>{
    const y=339+i*166;
    const symbol=i===0?tokens(224,y-14,1.3):i===1?
      bar(163,y-36,122,34,M.w,ids,1,0,false):path(`M178,${y+4} C144,${y-64} 291,${y-64} 277,${y+4}`,C.teal,3,'8 6',true);
    return reveal(line(90,y+54,1495,y+54,C.grid)+symbol+heading(346,y-14,name,{size:36,color:C.cyan})+
      txt(346,y+31,desc,{size:31}),p,i*.26,i*.26+.39);
  }).join('');
};
scenes.close = p => heroMarket()+
  reveal(heading(88,360,'An algorithm can follow a market.',{size:64}),p,0,.35)+
  reveal(heading(88,446,'At scale, it can also help shape it.',{size:64,color:C.cyan}),p,.27,.68)+
  reveal(heading(90,616,'Thank you. Questions?',{size:35}),p,.64,.99);
