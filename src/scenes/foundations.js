const M = DATA.market;
const fund = DATA.fund;
const ids = M.assets.join('');
const positions = [315,635,955,1275];
const scenes = {};
const heroMarket = () => group(marketNodes(1,{highlight:[0,1,2,3],connect:true}),.78,
  'translate(850 100) scale(.45 .75)');

scenes.market = p => {
  const gather=phase(p,.5,.88);
  const field=group(marketNodes(p,{highlight:[0,1,2,3],connect:true}),1-.28*gather,
    `translate(${850*gather} ${100*gather}) scale(${lerp(1,.45,gather)} ${lerp(1,.75,gather)})`);
  const lone=asset(lerp(815,universeLayout(0)[0],phase(p,.08,.56)),
    lerp(439,universeLayout(0)[1],phase(p,.08,.56)),lerp(22,12,phase(p,.07,.5)),'',{show:false});
  return group(field,phase(p,.20,.45))+group(lone,1-phase(p,.37,.45))+
    reveal(lines(88,318,['What if you could buy','an entire market','with a single trade?'],{size:65,weight:685,leading:87}),p,.31,.76)+
    reveal(tokens(1305,626,1.3,'','share')+
      heading(1305,681,'ONE INSTRUMENT',{size:23,align:'middle',color:C.cyan}),p,.68,.99);
};
scenes.scale = p => {
  const stat=DATA.statistics;
  return heroMarket()+tokens(1305,626,1.3,'','share')+
    move(number(88,402,'$'+(stat.etf_assets_usd_billions/1000).toFixed(1),
      {size:158,color:C.cyan})+heading(95,513,'TRILLION',{size:64,spacing:4})+
      heading(95,576,'U.S. exchange-traded funds (ETFs)',{size:37})+
      txt(95,625,'Net assets across active and passive funds',{size:31,color:C.muted}),
      0,26*(1-phase(p,0,.7)),phase(p,0,.7))+
    footer(stat.snapshot+' · '+stat.source+' · $'+(stat.etf_assets_usd_billions/1000).toFixed(3)+' trillion');
};
scenes.question = p => heroMarket()+
  reveal(lines(88,271,['WHEN ALGORITHMS','MANAGE TRILLIONS'],{size:87,weight:720,leading:119,spacing:1}),p,0,.44)+
  reveal(lines(92,463,['The Technology Behind Passive Investing','and Its Impact on Financial Markets'],
    {size:33,color:C.muted,leading:42}),p,.13,.55)+
  reveal(lines(93,590,['Can an algorithm designed to follow the market','eventually change the market itself?'],
    {size:39,weight:650,color:C.cyan,leading:53}),p,.43,.89);

scenes.objectives = p => {
  const side=(x,color,tag,main,sub,out)=>label(x,314,tag,{color,align:'middle',spacing:2})+
    line(x,340,x,380,color,2,'5 7',true)+node(x,467,454,119,main,sub,color)+
    line(x,532,x,588,color,2,'5 7',true)+heading(x,648,out,{size:31,align:'middle'});
  return title('Two investment objectives','Both can use algorithms and both require oversight.')+
    side(420,C.amber,'SECURITY-SPECIFIC SIGNALS','Active investing','Choose which exposures to take','Often seeks outperformance')+
    reveal(side(1180,C.cyan,'MARKET INPUTS + RULES','Passive investing','Compute and maintain target weights','Seeks to track a benchmark'),p,.14,.7)+
    line(800,272,800,686,C.grid,1,'4 10');
};
scenes.compress = p => {
  const date=new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(fund.as_of));
  const left=550, width=795, totalWidth=1422;
  const partition=bar(90,249,totalWidth,37,fund.exposure.map(h=>h.weight),['','','','',''],1,0,false);
  let start=90;
  const rows=fund.exposure.map((holding,i)=>{
    const y=378+77*i;
    const q=phase(p,.26+.085*i,.56+.10*i);
    const end=left+width*holding.weight*q;
    const color=holding.ticker?C.cyan:C.muted;
    const center=start+totalWidth*holding.weight/2;
    start+=totalWidth*holding.weight;
    return group(circle(lerp(center,left,q),lerp(267,y-11,q),6,color),Math.sin(Math.PI*q))+
      group(
      heading(90,y,holding.name,{size:35})+
      (holding.ticker ? label(395,y,holding.ticker,{size:22,color}) : '')+
      line(left,y-11,left+width,y-11,C.grid,2)+line(left,y-11,end,y-11,color,5)+
      circle(end,y-11,6,color)+
      number(1512,y,money(holding.usd),{size:34,align:'end',color}),q);
  }).join('');
  return title('What '+money(fund.example_usd)+' in '+fund.fund_ticker+' represents',
    fund.fund_name+' · approximate exposure as of '+date)+
    reveal(partition,p,.04,.32)+
    label(90,327,'HOLDING',{size:21,spacing:1.2})+
    label(1512,327,'ESTIMATED EXPOSURE',{size:21,align:'end',spacing:1.2})+
    rows+footer(fund.source+' · Share of fund net assets · USD  [S11]');
};
scenes.instrument = p => {
  const tickerList=x=>fund.selected_holdings.map(({ticker},i)=>
    label(x+(i%2===0?-59:59),494+Math.floor(i/2)*37,ticker,{align:'middle',size:24,color:C.cyan})).join('');
  const steps=[
    [235,'MARKET','Listed companies',tickerList(235)+label(235,567,'+ other companies',{align:'middle',size:18})],
    [611,'INDEX','Benchmark rules',heading(611,514,fund.benchmark,{align:'middle',size:42,color:C.violet})],
    [990,'FUND','Portfolio holdings',tickerList(990)+label(990,567,'+ other holdings',{align:'middle',size:18})],
    [1360,'ETF SHARE','Traded on an exchange',heading(1360,514,fund.fund_ticker,{align:'middle',size:46,color:C.cyan})]
  ];
  const diagram=steps.map(([x,headingText,detail,body],i)=>{
    const color=i===1?C.violet:C.cyan;
    const arrow=i===steps.length-1?'':line(x+151,478,steps[i+1][0]-151,478,C.cyan,2,'',true);
    return reveal(box(x-140,333,280,269,'none',i===3?C.cyan:C.grid,14,2)+
      line(x-121,333,x+121,333,color,2)+heading(x,389,headingText,{size:31,align:'middle'})+
      txt(x,432,detail,{size:23,color:C.muted,align:'middle'})+body+arrow,p,i*.13,i*.13+.43);
  }).join('');
  return title('From rules to a tradable share','ETF is a fund structure. Passive is an investment strategy.')+diagram+
    reveal(heading(800,695,'The index sets the target. An ETF share is an interest in the fund.',
      {size:32,align:'middle'}),p,.61,.96)+footer('SEC ETF bulletin and Vanguard VOO fact sheet  [S2, S11]');
};
scenes.caps = p => {
  const q=phase(p,.05,.79);
  return title('Measure the investable market','Four fictional companies. The same weighting rule.')+
    positions.map((x,i)=>asset(lerp(800,x,q),443,M.radii[i]*lerp(.22,1,q),ids[i])+
      reveal(number(x,612,M.caps[i],{size:43,align:'middle'}),p,.41,.83)).join('')+
    reveal(heading(800,704,'Mᵢ = Pᵢ × Qᵢ × fᵢ',{size:47,align:'middle',color:C.violet})+
      footer('M: float-adjusted cap    P: share price    Q: shares outstanding    f: free-float factor'),p,.44,.89);
};
scenes.weights = p => {
  const q=phase(p,.05,.79);
  let left=171;
  const centers=M.w.map(weight=>{
    const width=1258*weight;
    const center=left+width/2;
    left+=width;
    return center;
  });
  return title('Turn market value into weights','Each constituent gets its share of total float-adjusted market value.')+
    positions.map((x,i)=>group(asset(lerp(x,centers[i],q),lerp(443,485,q),M.radii[i]*lerp(1,.17,q),
      ids[i]),1-phase(p,.53,.9))).join('')+
    reveal(bar(171,441,1258,88,M.w,ids)+heading(800,649,'wᵢ = Mᵢ / Σⱼ Mⱼ',
      {size:52,align:'middle',color:C.violet})+footer('Total capitalization: '+M.totals[0]+' units'),p,.35,.85);
};
scenes.portfolio = p => {
  const columns=[151,430,758,1071,1390];
  const header=['COMPANY','INDEX WEIGHT','POSITION VALUE','SHARE PRICE','SHARES HELD'];
  const rows=M.w.map((weight,i)=>{
    const y=380+i*75;
    const allocation=phase(p,.18+.07*i,.48+.065*i);
    const quantities=phase(p,.42+.075*i,.72+.075*i);
    return line(91,y+35,1511,y+35,C.grid)+asset(columns[0],y-10,23,ids[i])+
      number(columns[1],y,pct(weight),{size:34,align:'middle',color:C.violet})+
      group(number(columns[2],y,money(M.initial[i]),{size:38,align:'middle',color:C.cyan}),allocation)+
      group(number(columns[3],y,money(M.price[i]),{size:34,align:'middle'})+
        number(columns[4],y,M.shares[i].toLocaleString('en-US'),{size:35,align:'middle',color:C.teal}),quantities);
  }).join('');
  return title('Allocate '+money(M.value),'Full replication gives the fund the benchmark’s weights.')+
    bar(92,226,1418,51,M.w,ids)+
    header.map((name,i)=>label(columns[i],326,name,{size:20,align:'middle'})).join('')+rows+
    reveal(heading(800,735,'Position = fund value × weight   ·   Shares = position ÷ share price',
      {size:33,align:'middle',color:C.violet}),p,.44,.81)+
    footer('Idealized portfolio · fractional shares permitted · cash and costs omitted');
};
scenes.sampling = p => {
  const S=DATA.sampling;
  const chosen=new Set(S.subset);
  const grouped=phase(p,.08,.28), selection=phase(p,.29,.45), weighted=phase(p,.61,.77);
  const color=['#9baec7','#a78bfa','#38bdf8','#2dd4bf','#becbe0','#83a9bf'];
  const stages=['1 · Investment universe','2 · Group by sector','3 · Select representative names',
    '4 · Estimate training covariance','5 · Optimize candidate weights','6 · Test on held-out days'];
  const stage=p<.08?0:p<.28?1:p<.43?2:p<.61?3:p<.76?4:5;
  const matrix=S.universe.map((a,i)=>{
    const on=chosen.has(i);
    const x=lerp(103+(i%18)*27,111+Math.floor(i/S.sectors)*27,grouped);
    const y=lerp(358+Math.floor(i/18)*37,358+a.sector*37,grouped);
    const radius=4.8+3*selection*Number(on)+Math.sqrt(S.weights[i])*13*weighted;
    const ink=grouped>.5?color[a.sector]:'#7893ac';
    return group(circle(x,y,radius,on&&selection>.5?ink:C.bg,ink,1.8),on?1:1-.72*selection);
  }).join('');
  const values=[...S.benchmark_curve,...S.sampled_curve];
  const low=Math.floor(Math.min(...values)*20)/20,high=Math.ceil(Math.max(...values)*20)/20;
  const positive=S.weights.filter(w=>w>0).length;
  return title('Hold fewer securities','Synthetic sample · selection, optimization and independent evaluation')+
    heading(88,273,S.universe.length+' assets → '+S.subset.length+' candidates',{size:34})+
    label(88,313,stages[stage],{size:21,color:C.cyan})+matrix+
    reveal(label(88,606,S.sectors+' SECTORS · '+S.representatives+' CANDIDATES PER SECTOR',{size:20}),p,.24,.50)+
    reveal(label(88,650,positive+' COMPANIES WITH POSITIVE WEIGHTS',{size:20,color:C.teal}),p,.60,.83)+
    reveal(label(88,695,S.train_days+' TRAIN DAYS · '+S.test_days+' TEST DAYS',{size:20}),p,.42,.71)+
    reveal(plot({x:691,y:323,w:778,h:312,min:low,max:high,xTicks:[[0,'0'],[50,'50'],[100,'100']],
      yTicks:[low,(low+high)/2,high].map(v=>[v,v.toFixed(2)]),xTitle:'HELD-OUT DAY',yTitle:'VALUE PER $1',
      progress:phase(p,.75,.98),series:[{values:S.benchmark_curve,color:C.violet},
      {values:S.sampled_curve,color:C.cyan,dash:'10 8',square:true}]})+
      key(715,727,[{text:'Benchmark',color:C.violet},{text:'Sampled portfolio',color:C.cyan,dash:'8 7'}]),p,.73,.89)+
    reveal(dataRow(88,747,'Daily tracking error',pct(S.error,2),C.cyan,490),p,.77,.98)+
    footer('Tracking error measures how much the fund’s returns deviate from the benchmark’s returns over time.');
};
