const priceScenario=M.new_price[0]/M.price[0]-1;
scenes.price = p => title('A’s share price rises '+pct(priceScenario),'The benchmark rules stay the same.')+
  positions.map((x,i)=>asset(x,410,M.radii[i],ids[i])+
    number(x,578,money(i===0?lerp(M.price[i],M.new_price[i],phase(p,.13,.61)):M.price[i]),
      {size:48,align:'middle',color:i===0?C.cyan:C.paper})).join('')+
  reveal(label(315,275,money(M.price[0])+' → '+money(M.new_price[0])+' PER SHARE',
    {color:C.cyan,align:'middle',size:23}),p,.08,.54)+
  reveal(heading(800,716,'How much stock does the ETF need to buy?',
    {size:49,align:'middle',color:C.paper}),p,.45,.93);
scenes.zero = p => {
  const q=phase(p,.06,.65);
  const r=Labs.reprice(M,priceScenario*q);
  const count=r.trades.filter(x=>Math.abs(x)>1e-8).length;
  return title('The weights move together','The same quantities are worth more when A’s price rises.')+
    reveal(label(90,315,'Benchmark',{size:27})+label(90,463,'Fund weights',{size:27})+
      bar(315,263,1177,78,r.weights,ids,1,2)+bar(315,411,1177,78,r.fundWeights,ids,1,2),p,.03,.35)+
    group(positions.map((x,i)=>asset(lerp(x,315+(i+.5)*294,phase(p,0,.25)),
      lerp(410,302,phase(p,0,.25)),M.radii[i]*(1-.42*phase(p,0,.25)),ids[i])).join(''),1-phase(p,.07,.29))+
    reveal(number(84,697,'ZERO.',{color:C.teal,size:139})+
      heading(610,686,'Trades required: '+count,{size:39,weight:730}),p,.70,1)+
    footer('Full replication · fixed membership and eligible shares · no flows or trading costs');
};
scenes.replace = p => {
  const q=phase(p,.2,.81);
  return title('The index replaces D with E','The price changed without a trade. What happens when the rules change?')+
    positions.slice(0,3).map((x,i)=>asset(x,365,M.radii[i],ids[i])).join('')+
    move(asset(1275,365,M.radii[3],'D',{color:C.rose,fill:'#422437'}),0,92*q,1-q)+
    move(asset(1275,365,M.radii[3],'E'),0,92*(q-1),q)+
    label(90,553,'CURRENT FUND',{size:22})+bar(315,520,1177,54,M.w,ids)+
    reveal(label(90,628,'NEW TARGET',{size:22,color:C.violet})+bar(315,595,1177,54,M.replacement_w,ids),p,.36,.83)+
    reveal(heading(800,736,'Which positions need to change?',{size:37,align:'middle'}),p,.65,.95)+
    footer('Starting prices restored · E has the same float-adjusted capitalization as D');
};
scenes.orders = p => {
  const steps=['Index update','Target portfolio','Position differences','Execute orders','Reconcile holdings'];
  return title('A rule change generates orders','Convert target positions into executable instructions.')+
    heading(800,306,'ΔHᵢ = V × wᵢ(target) − Hᵢ(current)',{size:45,align:'middle',color:C.violet})+
    steps.map((s,i)=>reveal(box(90+i*292,386,252,95,'#101D30',C.grid,11)+
      heading(216+i*292,443,s,{size:25,align:'middle'})+
      (i<4?line(350+i*292,435,370+i*292,435,C.cyan,2,'',true):''),p,.04+i*.1,.33+i*.1)).join('')+
    reveal(node(470,660,513,131,'SELL D  '+money(-M.replacement[3]),money(M.initial[3])+' held → $0 target',C.rose)+
      line(736,660,864,660,C.teal,3,'',true)+node(1130,660,513,131,'BUY E  '+money(M.replacement[4]),
      '$0 held → '+money(M.replacement[4])+' target',C.teal),p,.53,.98)+
    footer('Reconcile against the target after execution · dollar amounts match in this zero-cost model');
};

const E=DATA.etf;
scenes.premium = p => {
  const q=phase(p,.2,.95), x=lerp(318,1060,q);
  return title('Two prices. One fund.','Why can the trading price and the value of the holdings get closer?')+
    heading(322,332,'Estimated basket value',{align:'middle'})+
    number(322,451,money(E.basket_per_share),{color:C.violet,align:'middle',size:105})+
    tokens(322,526,1.35)+label(322,586,'VALUE PER ETF SHARE',{align:'middle',size:21})+
    reveal(heading(1166,332,'ETF market price',{align:'middle'})+
      number(1166,451,money(E.premium_price),{color:C.rose,align:'middle',size:105})+
      tokens(1166,526,1.35,'','share')+label(1166,586,'MARKET PRICE',{align:'middle',size:21}),p,.13,.77)+
    group(line(540,482,Math.max(542,x),482,C.rose,2,'8 8',true)+
      label(801,453,'+$'+(E.premium_price-E.basket_per_share)+' PREMIUM',{align:'middle',color:C.rose,size:22}),q)+
    footer('Official Net Asset Value (NAV) is measured at the fund’s valuation point.  [S2]');
};
const venue = (x,tag,name,detail,color) =>
  label(x,282,tag,{align:'middle',size:19,spacing:1.2,color})+node(x,362,406,115,name,detail,color);
function exchange(p,reverse=false) {
  const ledger=Labs.arbitrage(E.basket_per_share,reverse?E.discount_price:E.premium_price,E.unit,0);
  const shown=phase(p,.63,.94);
  const start=151,end=1447;
  const source=reverse?phase(p,.73,.96):phase(p,.02,.28);
  const deposit=reverse?phase(p,.06,.37):phase(p,.27,.54);
  const receive=reverse?phase(p,.37,.73):phase(p,.53,.80);
  const align=phase(p,.72,.98);
  const primary=(reverse?'ETF shares → fund':'Basket → fund');
  const returning=(reverse?'Basket → AP':'ETF shares → AP');
  const beltY=497,returnY=592;
  const mid=800;
  return venue(305,'UNDERLYING SECURITIES','Securities market','Source, hold or dispose',C.violet)+
    venue(800,'CONTRACTUAL ACCESS','Authorized Participant','Sources, hedges and exchanges',C.teal)+
    venue(1295,'PRIMARY MARKET','ETF fund',reverse?'Cancels ETF shares':'Issues ETF shares',C.cyan)+
    reveal((reverse?line(744,beltY,307,beltY,C.violet,3,'6 7',true):line(302,beltY,744,beltY,C.violet,3,'6 7',true))+
      label(523,476,reverse?'Basket can be sold':'AP sources the basket',{align:'middle',size:20,color:C.violet}),
      p,reverse?.68:.02,reverse?.9:.23)+
    group(tokens(lerp(reverse?744:302,reverse?302:744,source),beltY,1,'ABCD'),Math.sin(Math.PI*source))+
    reveal(line(mid+61,beltY,1316,beltY,reverse?C.cyan:C.violet,3,reverse?'':'6 7',true)+
      label(1085,476,primary,{align:'middle',size:21,color:reverse?C.cyan:C.violet}),p,reverse?.12:.25,reverse?.29:.46)+
    group(tokens(lerp(mid+66,1310,deposit),beltY,1,'ABCD',reverse?'share':'basket'), Math.sin(Math.PI*deposit))+
    reveal(line(1316,returnY,mid+79,returnY,reverse?C.violet:C.cyan,3,reverse?'6 7':'',true)+
      label(1085,572,returning,{align:'middle',size:21,color:reverse?C.violet:C.cyan}),p,.40,.65)+
    group(tokens(lerp(1316,mid+79,receive),returnY,1,'ABCD',reverse?'basket':'share'),Math.sin(Math.PI*receive))+
    reveal(box(89,545,659,91,'none',C.grid,10)+
      label(start,578,'SECONDARY ETF MARKET',{size:19,color:C.cyan})+
      txt(start,614,reverse?'AP acquires discounted ETF shares':'AP can sell the new ETF shares',{size:25}),
      p,reverse?0:.62,reverse?.12:.83)+
    group(label(800,645,'ILLUSTRATIVE GAP NARROWS',{color:C.teal,size:18})+
      line(1150,639,1405,639,C.grid,2)+circle(1280,639,6,C.violet)+
      box(lerp(reverse?1160:1390,reverse?1250:1310,align)-7,632,14,14,C.rose,C.bg,2),align)+
    line(91,665,end,665,C.grid,1)+
    group(label(91,698,'SECURITIES BASKET',{size:18})+number(91,746,money(ledger.basketValue),{size:39,color:C.violet})+
      label(557,698,E.unit.toLocaleString('en-US')+' ETF SHARES',{size:18})+
      number(557,746,money(ledger.etfValue),{size:39,color:C.cyan})+
      label(1057,698,'GROSS POTENTIAL SPREAD',{size:18})+
      number(1057,746,money(ledger.gross),{size:39,color:C.teal}),shown);
}
scenes.create = p => title('Creation at a premium','When the spread covers costs, creating shares can help narrow the gap.')+
  exchange(p)+footer('Hypothetical in-kind creation · before fees, financing, spreads, impact and execution risk  [S2]');
scenes.redeem = p => title('Redemption at a discount',
  'Buy ETF shares at '+money(E.discount_price)+' against an estimated basket value of '+money(E.basket_per_share)+' per share.')+
  exchange(p,true)+footer('Hypothetical in-kind redemption · a fund may also use cash under its terms  [S2]');
scenes.transfer = p => {
  const q=phase(p,.14,.67);
  return title('An existing share changes hands','An exchange trade transfers ownership between two investors.')+
    node(341,410,323,101,'Investor 1','Seller',C.cyan)+node(1259,410,323,101,'Investor 2','Buyer',C.cyan)+
    line(519,410,1080,410,C.cyan,3,'',true)+tokens(lerp(544,1053,q),410,1.4,'','share')+
    reveal(node(800,619,564,124,'ETF holdings unchanged','Outstanding shares: '+E.transfer[2].toLocaleString('en-US'),
      C.teal),p,.54,.91)+footer('ETF volume · net creations/redemptions · underlying trades · effective pressure are distinct.  [S2]');
};
scenes.engine = p => {
  const steps=['Validate data','Optimize portfolio','Generate orders','Check risk',
    'Execute','Reconcile','Monitor'];
  const positions=[[200,384],[595,384],[990,384],[1385,384],[1385,606],[990,606],[595,606]];
  return title('Reuse the tracking system','Illustrative architecture for an index-tracking fund')+
    label(91,266,'MARKET DATA  +  INDEX DATA  +  FUND HOLDINGS',{size:26,color:C.cyan})+
    line(200,280,200,326,C.cyan,2,'',true)+
    steps.map((name,i)=>{
      const [x,y]=positions[i];
      let arrow='';
      if(i<steps.length-1){
        const [nx,ny]=positions[i+1];
        arrow=y===ny?line(x+146*Math.sign(nx-x),y,nx-156*Math.sign(nx-x),ny,C.cyan,3,'',true):
          line(x,y+54,nx,ny-63,C.cyan,3,'',true);
      }
      return reveal(box(x-141,y-50,282,100,C.panel,C.grid,9)+
        heading(x,y+10,name,{size:29,align:'middle',color:i===0||i===3||i===5?C.teal:C.paper})+arrow,
      p,i*.085,.26+i*.105);
    }).join('')+
    footer('Automation and scale can lower some costs. Execution, custody, data and oversight still matter.');
};
scenes.compounding = p => {
  const input=DATA.fees, F=Labs.fees(input.initial,input.gross,input.annual,input.years);
  const q=phase(p,.04,.84), last=F.curves.map(c=>c.at(-1));
  return title('Fees compound over time',money(F.initial)+' initial value · '+pct(F.gross)+
    ' gross every year · '+F.years+' years')+
    plot({x:192,y:305,w:866,h:361,series:[{values:F.curves[0],color:C.cyan},
      {values:F.curves[1],color:C.paper,dash:'11 9',square:true}],min:0,max:110000,
      xTicks:[[0,'0'],[10,'10'],[20,'20'],[30,'30']],
      yTicks:[0,25000,50000,75000,100000].map(v=>[v,money(v)]),
      xTitle:'YEAR',yTitle:'PORTFOLIO VALUE (USD)',progress:q})+
    reveal(label(1157,329,pct(F.annual[0],2)+' ANNUAL FEE',{color:C.cyan,size:22})+
      number(1157,382,money(last[0]),{color:C.cyan,size:53})+
      label(1157,457,pct(F.annual[1],2)+' ANNUAL FEE',{size:22})+
      number(1157,510,money(last[1]),{size:53})+
      label(1157,585,'FINAL VALUE GAP',{size:22})+
      number(1157,638,money(F.gap),{color:C.teal,size:53}),p,.59,.98)+
    heading(192,745,'V(T) = V(0) × [(1 + r)(1 − f)]ᵀ',{size:30,color:C.violet})+
    footer('Illustrative constant-return scenario. Annual fee deducted after growth. Taxes and inflation omitted.');
};
