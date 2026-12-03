// Shared story assumptions and computations used by both slide layouts and Explore.
const storyInputs={
  initial:fund.example_usd, companies:[...'ABCDEFGHIJ'], shocked:0, shock:-.5,
  riskInitial:DATA.fees.initial, decline:-.2, ownership:[.25,.60]
};
const storyDate=new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(fund.as_of));
const storyFee=Labs.fees(DATA.fees.initial,DATA.fees.gross,DATA.fees.annual,DATA.fees.years);
const etfTrillions=DATA.statistics.etf_assets_usd_billions/1000;
const buyCard=(x,y,p=0,interactive=false)=>{
  const clicked=phase(p,0,.24);
  const button=box(x,y+249,424,65,C.cyan,'none',12)+
    heading(x+212,y+292,clicked>.45?'ETF share acquired':'Buy',{align:'middle',size:28,color:C.bg,weight:790});
  return txt(x,y,'FICTIONAL INVESTING APP',{size:17,color:C.muted,weight:600,spacing:2})+
    txt(x,y+49,'Available balance',{size:26,color:C.muted})+
    number(x-4,y+154,money(storyInputs.initial),{size:102})+
    heading(x,y+218,'Broad-market ETF',{size:32})+
    (interactive?'<g data-buy role="button" aria-label="Buy in the illustration" tabindex="0">'+button+'</g>':
      group(button,1-.34*clicked));
};
scenes.market = p => {
  const pulse=phase(p,0,.42), q=phase(p,.18,.76);
  return lines(88,174,['What happens after','you press Buy?'],{size:69,weight:820,leading:84,spacing:-2})+
    move(buyCard(96,347,p,p===0),-12*q,48*q)+
    group(path('M523,629 C642,629 638,488 756,488',C.cyan,2,'6 9',true),Math.sin(Math.PI*pulse))+
    reveal(heading(768,749,'Exposure to hundreds of companies',{size:34,color:C.cyan}),p,.62,.97)+
    footer('Illustration · the ETF share gives you economic exposure to the fund’s holdings.');
};

scenes.scale = p => reveal(lines(88,217,['When Algorithms','Manage Trillions'],{size:87,weight:880,leading:107,spacing:-3}),p,0,.33)+
  reveal(lines(92,377,['The Technology Behind Passive Investing','and Its Impact on Financial Markets'],
    {size:28,color:C.muted,leading:37}),p,.10,.46)+
  reveal(lines(92,497,['Can an algorithm designed to follow the market','eventually change the market itself?'],
    {size:33,color:C.cyan,weight:680,leading:45}),p,.23,.7)+
  reveal(number(84,681,'$'+(etfTrillions*phase(p,.36,.91)).toFixed(1),{size:131})+
    heading(514,681,'trillion',{size:57,weight:760})+
    txt(92,743,'Net assets in U.S.-registered ETFs · active and passive',{size:25,color:C.muted}),p,.36,.73)+
  footer('Year-end 2025 · $'+etfTrillions.toFixed(3)+' trillion · ICI 2026 Fact Book, Figure 2.1  [S1]');

scenes.compress = p => title('One investment. Hundreds of companies.','Vanguard S&P 500 ETF (VOO) · each tile’s area represents its share of fund net assets.')+
  reveal(label(1222,282,'INVESTMENT',{size:17,spacing:1.6})+number(1219,347,money(storyInputs.initial),{size:58})+
    featuredTiles.map((tile,i)=>{
      const y=412+i*72;
      return label(1222,y,tile.label,{size:20})+
        number(1220,y+33,usd.format(storyInputs.initial*tile.weight),{size:30,color:C.cyan});
    }).join(''),p,.13,.67)+
  footer(storyDate+' · U.S. equities in the Vanguard 500 Index Fund · SEC Form N-PORT  [S12]');

scenes.instrument = p => {
  const cells=[
    ['Market','Companies people trade'],['S&P 500','Rules for a benchmark'],
    ['Fund','Vanguard holds the assets'],['ETF share','What you trade']
  ];
  return title('What did you actually buy?','An ETF share gives you an interest in a fund.')+
    cells.map(([name,detail],i)=>{
      const x=235+i*376, y=459, color=i===1?C.violet:C.cyan;
      const illustrated=[tokens(x,y-103,1.35),bar(x-63,y-117,126,29,M.w,ids,1,0,false),
        tokens(x,y-103,1.5),tokens(x,y-103,1.35,'','share')];
      return reveal(illustrated[i]+heading(x,y,name,{size:35,color,align:'middle'})+
        txt(x,y+47,detail,{size:22,color:C.muted,align:'middle'})+
        (i<3?line(x+151,y,x+220,y,C.cyan,2,'',true):''),p,i*.13,.43+i*.14);
    }).join('')+
    reveal(heading(800,663,'ETF describes the structure. Passive describes the strategy.',
      {size:40,align:'middle'}),p,.53,.9)+
    footer('Funds may be active or passive, broad or narrowly focused.  [S2, S11]');
};

scenes.diversification = p => {
  const {initial,companies,shocked,shock}=storyInputs;
  const q=phase(p,.49,.79);
  const outcome=Labs.diversified(initial,companies.length,shocked,0,shock*q);
  const affected=C.rose;
  const square=(x,y,size,id,i)=>{
    const ratio=i===shocked?1+shock*q:1;
    return box(x,y,size,size,C.panel,C.grid,4)+
      box(x,y+size*(1-ratio),size,size*ratio,i===shocked&&q>.01?'#71394B':'#1D506C',C.bg,3)+
      heading(x+size/2,y+size*.60,id,{size:size*.30,align:'middle'});
  };
  return title('What if you pick the wrong winner?','Two ways to invest '+money(initial)+' in a fictional market.')+
    heading(100,299,'Only Company A',{size:30})+heading(824,299,'Ten equally weighted companies',{size:30})+
    square(100,342,216,'A',shocked)+
    companies.map((id,i)=>square(825+i%5*99,342+Math.floor(i/5)*103,90,id,i)).join('')+
    reveal(heading(800,616,'Company A falls 50%. All other prices stay flat.',
      {size:34,align:'middle',color:affected}),p,.19,.38)+
    number(100,720,money(outcome.single),{size:84,color:q>.01?affected:C.paper})+
    number(823,720,money(outcome.spread),{size:84,color:q>.01?C.cyan:C.paper})+
    footer('Diversification spreads exposure to individual gains and losses. It leaves broad market risk.');
};

scenes['concentration-live'] = p => title('Hundreds of companies. Unequal weights.','The same VOO portfolio, with four familiar holdings highlighted.')+
  reveal(number(1062,401,pct(featuredShare,1),{size:118,color:C.cyan})+
    lines(1074,470,['NVIDIA, Apple,','Microsoft and Amazon'],{size:28,weight:660,leading:38})+
    lines(1074,602,['About one dollar in four','is exposed to these','four companies.'],{size:27,color:C.muted,leading:37}),p,.31,.89)+
  footer(storyDate+' · percent of Vanguard 500 Index Fund net assets · SEC Form N-PORT  [S12]');

scenes.membership = p => {
  const q=phase(p,.15,.65), y=438;
  return title('The index replaces D with E','When the list changes, the fund may need to trade.')+
    positions.slice(0,3).map((x,i)=>asset(x,y,M.radii[i]*.78,ids[i])).join('')+
    move(asset(1275,y,M.radii[3]*.78,'D',{color:C.rose,fill:'#452737'}),0,100*q,1-q)+
    move(asset(1275,y,M.radii[3]*.78,'E'),0,100*(q-1),q)+
    reveal(heading(565,666,'Sell D   '+money(-M.replacement[3]),{size:40,align:'middle',color:C.rose})+
      line(777,653,844,653,C.teal,3,'',true)+
      heading(1085,666,'Buy E   '+money(M.replacement[4]),{size:40,align:'middle',color:C.teal}),p,.59,.97)+
    footer('Fictional example · starting prices restored · equal-sized replacement · no trading costs');
};

scenes.create = p => {
  const spread=E.premium_price-E.basket_per_share;
  const basket=phase(p,.12,.43), shares=phase(p,.43,.75);
  const nodes=[['Authorized Participant','Sources the securities',C.violet],
    ['Fund','Issues a block of ETF shares',C.cyan],['Exchange','New shares can be sold',C.cyan]];
  return title('Why the gap can narrow','When ETF shares trade above the basket estimate, creating shares can be worthwhile.')+
    nodes.map(([name,detail,color],i)=>{
      const x=306+i*494;
      return reveal(heading(x,321,name,{size:32,align:'middle',color})+
        txt(x,363,detail,{size:22,color:C.muted,align:'middle'}),p,i*.19,.28+i*.19);
    }).join('')+
    reveal(line(307,441,796,441,C.violet,3,'',true),p,.05,.22)+
    reveal(line(802,441,1290,441,C.cyan,3,'',true),p,.39,.62)+
    group(tokens(lerp(306,800,basket),441,1.55),1-phase(p,.42,.49))+
    reveal(tokens(lerp(800,1294,shares),441,1.55,'','share'),p,.40,.48)+
    reveal(number(792,652,money(spread),{size:128,align:'middle',color:C.teal})+
      heading(800,710,'Potential gross spread per share',{size:32,align:'middle'}),p,.70,1)+
    footer('Hypothetical quotes · before costs and execution risk · additional supply can help narrow the gap  [S2]');
};

scenes.compounding = p => {
  const f=storyFee, last=f.curves.map(c=>c.at(-1)), q=phase(p,.20,.83);
  const x=195,y=327,w=813,h=339;
  const toY=v=>y+h-v/110000*h;
  const end=q*f.years, index=Math.floor(end);
  const trace=values=>values.slice(0,index+1).map((v,i)=>[x+w*i/f.years,toY(v)]).concat(
    end>index?[[x+w*q,toY(lerp(values[index],values[index+1],end-index))]]:[]);
  const band=trace(f.curves[0]).concat(trace(f.curves[1]).reverse());
  return title('Small fees. Massive consequences.',money(f.initial)+' invested · '+pct(f.gross)+' hypothetical annual gross return · '+f.years+' years')+
    ['Predefined rules','Portfolio automation','Economies of scale','Potentially lower costs'].map((step,i)=>
      reveal(label(90+i*350,262,step,{size:22,color:i===3?C.teal:C.muted})+
        (i<3?line(388+i*350,254,420+i*350,254,C.grid,2,'',true):''),p,i*.032,.12+i*.048)).join('')+
    '<polygon points="'+band.map(v=>v.join(',')).join(' ')+'" fill="#38BDF8" opacity=".18"/>'+
    plot({x,y,w,h,min:0,max:110000,xTicks:[[0,'0'],[10,'10'],[20,'20'],[30,'30']],
      yTicks:[0,25000,50000,75000,100000].map(v=>[v,money(v)]),xTitle:'YEAR',yTitle:'PORTFOLIO VALUE (USD)',progress:q,
      series:[{values:f.curves[0],color:C.cyan},{values:f.curves[1],color:C.paper,dash:'11 9',square:true}]})+
    label(1064,321,'YEAR '+Math.round(end),{size:17,spacing:2})+
    reveal(last.map((value,i)=>label(1061,362+i*86,pct(f.annual[i],2)+' fee  ·  '+money(value),{size:29,color:i?C.paper:C.cyan})).join('')+
      label(1064,549,'FINAL VALUE GAP',{size:17,spacing:2})+number(1047,653,money(f.gap),{size:98,color:C.teal}),p,.62,.99)+
    footer('Fixed returns and annual fee deductions are hypothetical. Research, turnover and competition also matter.  [S1]');
};

scenes.risk = p => {
  const r=Labs.decline(storyInputs.riskInitial,storyInputs.decline), q=phase(p,.19,.76);
  return title('Efficient does not mean safe','An ideal tracker mirrors the benchmark. What happens when prices fall?')+
    plot({x:190,y:312,w:872,h:357,min:7400,max:10400,xTicks:[[0,'Start'],[9,'End']],
      yTicks:[8000,9000,10000].map(v=>[v,money(v)]),xTitle:'ILLUSTRATIVE PERIOD',yTitle:'VALUE (USD)',progress:q,
      series:[{values:r.benchmark,color:C.violet},{values:r.tracker,color:C.cyan,dash:'9 11',square:true}]})+
    key(1121,364,[{text:'Benchmark',color:C.violet},{text:'Ideal tracker',color:C.cyan,dash:'9 11'}])+
    reveal(number(1121,530,money(r.end),{size:69,color:C.rose})+
      txt(1121,586,money(storyInputs.riskInitial)+' → '+money(r.end),{size:25,color:C.muted})+
      lines(1121,653,['The algorithm is working','exactly as intended.'],{size:28,weight:650,leading:38}),p,.58,.98)+
    footer('Perfect-tracking illustration · actual fund returns can differ from their benchmark');
};

scenes.discovery = p => {
  const q=phase(p,.18,.84), x=129+1340*q, y=454;
  const events=[['A surprises','Strong earnings',C.amber],['Traders react','Orders reach the market',C.amber],
    ['Orders meet','The price changes',C.paper],['Weights update','The index uses the price',C.cyan]];
  return title('Who discovers the price?','Suppose Company A reports stronger earnings than investors expected.')+
    line(216,y,1384,y,C.grid,4)+line(216,y,Math.max(216,Math.min(x,1384)),y,C.amber,4)+
    events.map(([name,sub,color],i)=>{
      const cx=216+i*389;
      return reveal(asset(cx,y,38,i===0?'A':String(i+1),{color,fill:C.panel})+
        heading(cx,545,name,{size:31,align:'middle',color})+
        txt(cx,587,sub,{size:22,align:'middle',color:C.muted}),p,.09+i*.15,.27+i*.15);
    }).join('')+
    group(circle(x,y,8,C.amber),Math.sin(Math.PI*q))+
    reveal(heading(800,704,'If an algorithm follows prices, whose trades move them?',
      {size:38,align:'middle'}),p,.63,.95)+
    footer('Informed investors, market makers and automated systems can all help prices reflect new information.  [S4, S8]');
};

scenes.close = p => group(buyCard(1115,518,1),.68,'translate(315 148) scale(.71)')+
  reveal(lines(88,260,['An algorithm can','follow a market.'],{size:72,weight:810,leading:85,spacing:-2}),p,0,.36)+
  reveal(lines(88,475,['At scale, it can also','help shape it.'],{size:91,color:C.cyan,weight:870,leading:102,spacing:-3}),p,.26,.73)+
  reveal(heading(91,709,'Thank you. Questions?',{size:38})+
    txt(91,756,'Explore the presentation · E',{size:25,color:C.muted}),p,.64,.99);

