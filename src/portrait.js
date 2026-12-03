// Portrait slides reflow the story and share its computed quantities with the stage.
const portraitResults=entries=>`<dl class="portrait-results">${entries.map(([key,value])=>
  `<div><dt>${esc(key)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
const portraitSteps=items=>`<ol class="portrait-steps">${items.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`;
const portraitHero=message=>`<p class="portrait-hero">${esc(message)}</p>`;
const portraitNote=message=>`<p class="portrait-note">${esc(message)}</p>`;
const portraitBuild=(html,progress)=>`<div style="opacity:${clamp(progress)}">${html}</div>`;
const portraitBuy=(p=1,interactive=false)=>`<div class="portrait-buy"><small>Fictional investing app</small>
  ${portraitResults([['Available balance',money(storyInputs.initial)],['Investment','Broad-market ETF']])}
  ${interactive?'<button data-buy type="button">Buy</button>':'<strong>'+(p>.18?'ETF share acquired':'Buy')+'</strong>'}</div>`;
const portraitMosaic=p=>`<svg class="portrait-graphic" viewBox="755 270 723 455" aria-hidden="true">
  ${exposureGrid(exposureLayouts.market,p)}</svg>`;
const portraitTreemap=(scene,emphasis=0,progress=1)=>{
  const {x,y,w,h}=treemapBounds[scene];
  const step=Math.min((w-10)/28,(h-10)/18);
  const mosaic={x:x+(w-28*step)/2,y:y+(h-18*step)/2,step,tile:step*.8};
  const artwork=progress===1?renderTreemap(treemaps[scene],1,emphasis):fieldToTreemap(mosaic,treemaps[scene],progress);
  return `<svg class="portrait-graphic" viewBox="${x} ${y} ${w} ${h}" role="img"
    aria-label="VOO holdings by weight">${artwork}</svg>`;
};
const portraitViews={
  market:p=>portraitNote('Imagine you have '+money(storyInputs.initial)+' and want exposure to the stock market.')+
    portraitBuy(p,p===0)+(p>0?portraitMosaic(phase(p,.12,.88))+
      portraitBuild(portraitHero('Economic exposure to hundreds of companies'),phase(p,.52,.9)):'')+
    portraitNote('This illustration shows exposure to the fund’s holdings.'),
  scale:p=>portraitNote(TIMELINE.subtitle)+portraitHero('Can an algorithm designed to follow the market eventually change the market itself?')+
    portraitBuild('<p class="portrait-stat">$'+(etfTrillions*phase(p,.36,.91)).toFixed(1)+'T</p>'+
      portraitNote('U.S.-registered ETF net assets. Active and passive combined. Year-end 2025.')+
      `<a href="${esc(REFERENCES.S1.url)}" target="_blank" rel="noopener">ICI Fact Book · Figure 2.1</a>`,phase(p,.27,.87))+
    portraitMosaic(1),
  compress:p=>portraitNote(fund.fund_name+' · '+storyDate)+portraitTreemap('compress',0,phase(p,0,.67))+
    portraitResults([['Example investment',money(storyInputs.initial)]].concat(
      featuredTiles.map(row=>[row.label,usd.format(storyInputs.initial*row.weight)])))+
    `<a href="${esc(voo.source_url)}" target="_blank" rel="noopener">SEC Form N-PORT snapshot</a>`,
  strategies:p=>portraitNote('Both strategies start with the same four fictional companies.')+
    strategyIllustration(p).map((graphic,i)=>`<h2 class="portrait-strategy" style="color:${i?C.cyan:C.amber}">
      ${i?'Passive investing':'Active investing'}</h2><svg class="portrait-graphic" viewBox="${i?795:-5} -4 417 178"
      role="img" aria-label="${i?'Index':'Discretionary example'} portfolio weights">${graphic}</svg>`+
        portraitNote(i?'Follow index rules to track a benchmark.':'Choose holdings and weights, often to outperform a benchmark.')).join('')+
    portraitHero('Different objectives. Both can use algorithms.'),
  instrument:p=>portraitNote('An ETF share gives you an interest in a fund.')+
    portraitSteps(['Market: listed companies','Index: the benchmark rules','Fund: owns the portfolio','ETF share: what you trade']
      .slice(0,Math.max(1,Math.ceil(4*phase(p,0,.92)))))+
    portraitHero('ETF describes a structure. Passive describes a strategy.')+
    portraitNote('Funds can be active or passive, broad or narrowly focused.'),
  transfer:p=>portraitSteps(['Investor 1 sells an existing ETF share','Investor 2 buys that share','The ETF’s holdings and shares outstanding stay the same']
    .slice(0,Math.max(1,Math.ceil(3*phase(p,0,.85)))))+
    portraitNote('The trade can happen on an exchange without the fund buying shares of the underlying companies.'),
  diversification:p=>{
    const r=Labs.diversified(storyInputs.initial,storyInputs.companies.length,storyInputs.shocked,0,storyInputs.shock*phase(p,.49,.79));
    return portraitNote('Can you keep picking the winners? Try two ways to invest '+money(storyInputs.initial)+'.')+
      portraitResults([['All in Company A',money(r.single)],['Ten equal positions',money(r.spread)]])+
      portraitBuild(portraitHero('A falls '+pct(-storyInputs.shock)+'. Every other price stays flat.'),phase(p,.2,.56))+
      portraitNote('Fictional example. Spreading investments reduces exposure to a single company. The whole market can still fall.');
  },
  'concentration-live':p=>portraitNote('VOO · '+storyDate)+portraitTreemap('concentration-live',phase(p,.15,.65))+
    portraitBuild('<p class="portrait-stat">'+pct(featuredShare,1)+'</p>'+
      portraitNote('Share of VOO in NVIDIA, Apple, Microsoft and Amazon.'),phase(p,.30,.87)),
  price:p=>portraitResults([['A’s starting price',money(M.price[0])],['A’s new price',money(M.new_price[0])]])+
    portraitBuild(portraitHero('How much stock does the ETF need to buy?'),phase(p,.25,.82)),
  zero:p=>{
    const r=Labs.reprice(M,priceScenario*phase(p,.06,.65));
    return portraitResults([['Price of A',money(r.prices[0])],['Market value of A',r.caps[0].toFixed(1)+' units'],
      ['A’s existing position',money(r.holdings[0])],['Weight of A in both portfolios',pct(r.weights[0],2)]])+
      portraitBuild(portraitHero('ZERO. Trades required: '+r.trades.filter(x=>Math.abs(x)>1e-8).length),phase(p,.7,.98))+
      portraitNote('Full replication. Fixed index membership and eligible shares. No flows or trading costs.');
  },
  membership:p=>portraitNote('Start from the original prices. The index removes D and adds a company of the same size.')+
    portraitBuild(portraitResults([['Sell D',money(-M.replacement[3])],['Buy E',money(M.replacement[4])]]),phase(p,.56,.97)),
  premium:p=>portraitResults([['Estimated basket value per ETF share',money(E.basket_per_share)],
    ['ETF market price',money(E.premium_price)]])+
    portraitBuild(portraitHero('Why can these two prices get closer?'),phase(p,.4,.9)),
  create:p=>portraitSteps(['An Authorized Participant delivers a basket to the fund','The fund creates a block of ETF shares',
    'The new shares can be sold on the exchange'].slice(0,Math.max(1,Math.ceil(3*phase(p,0,.76)))))+
    portraitBuild(portraitHero(money(E.premium_price-E.basket_per_share)+' potential gross spread per share'),phase(p,.52,.93))+
    portraitNote('Illustrative quotes. Costs and execution risk can erase the spread.'),
  compounding:p=>portraitNote(money(storyFee.initial)+' invested · '+pct(storyFee.gross)+' hypothetical annual gross return · '+storyFee.years+' years')+
    labChart([{values:storyFee.curves[0],color:C.cyan},{values:storyFee.curves[1],color:C.paper,dash:'10 8',square:true}],
      {axis:'YEAR',moneyAxis:true,progress:phase(p,.08,.85),labelText:'Portfolio value under the two fee assumptions'})+
    portraitBuild(portraitResults(storyFee.curves.map((curve,i)=>
      [pct(storyFee.annual[i],2)+' annual fee',money(curve.at(-1))]))+'<p class="portrait-stat">'+money(storyFee.gap)+'</p>'+portraitNote('Final value gap'),phase(p,.53,.98)),
  risk:p=>{
    const r=Labs.decline(storyInputs.riskInitial,storyInputs.decline);
    return portraitNote('The benchmark falls '+pct(-storyInputs.decline)+'. The ideal tracker follows it.')+
      labChart([{values:r.benchmark,color:C.violet},{values:r.tracker,color:C.cyan,dash:'10 8',square:true}],
        {axis:'PERIOD',moneyAxis:true,progress:phase(p,.08,.76),labelText:'Benchmark and ideal tracker overlap'})+
      portraitBuild(portraitResults([['Both start at',money(storyInputs.riskInitial)],['Both end at',money(r.end)]])+
      portraitHero('The algorithm is working exactly as intended.'),phase(p,.57,.99))+
      portraitNote('Illustrative perfect tracking. Actual returns can differ.');
  },
  crowd:p=>portraitNote('Share of net assets in U.S. long-term mutual funds and ETFs.')+
    fundHistory.observations.map((ob,i)=>portraitBuild(
      '<strong>'+ob.year+'</strong><svg class="portrait-graphic" viewBox="0 0 350 22" aria-hidden="true">'+
      shareBand(0,0,350,22,[ob.index,ob.active],[C.cyan,C.amber])+'</svg>'+
      '<p class="portrait-band-label">'+ob.index+'% index · '+ob.active+'% active · $'+ob.assets_trillion.toFixed(1)+'T total</p>',
      phase(p,i*.145,.29+i*.145))).join('')+
    `<a href="${esc(REFERENCES.S13.url)}">ICI Fact Book · Figure 2.5</a>`,
  'stock-market':p=>portraitNote('U.S. stock market capitalization · year-end 2025')+
    portraitBuild('<p class="portrait-stat">'+marketOwnership.index+'%</p>'+
      portraitHero('Held by index domestic equity mutual funds and ETFs')+
      '<svg class="portrait-graphic" viewBox="0 0 350 22" aria-hidden="true">'+definitions+
      shareBand(0,0,350,22,[marketOwnership.index,marketOwnership.active,marketOwnership.other,marketRounding],
        [C.cyan,C.amber,'#41546E','url(#hatch)'])+'</svg>'+
      portraitResults([['Active domestic equity funds',marketOwnership.active+'%'],['Other investors',marketOwnership.other+'%']])+
      portraitNote(marketOwnership.rounding)+`<a href="${esc(REFERENCES.S14.url)}">ICI Fact Book · Figure 2.6</a>`,phase(p,.10,.9)),
  'basket-impact':p=>portraitNote('Company A gets positive news. A separate basket trade reaches all four stocks.')+
    portraitBuild(portraitResults(basketEffect.impact[0].map((v,i)=>[
      'Company '+ids[i]+(i===3?' · no news':''),'+'+pct(v,1)]))+
      portraitHero('Trading pressure alone can temporarily move D.'),phase(p,.53,.9))+
    portraitNote('Hypothetical first-step price effects from basket buying.'),
  discovery:p=>portraitSteps(['Company A reports better results than expected','Investors and trading systems react',
    'Orders meet and the market price changes','Index weights update and tracking funds observe']
    .slice(0,Math.max(1,Math.ceil(4*phase(p,0,.94)))))+
    portraitNote('Many kinds of traders help new information become reflected in prices.'),
  loop:p=>portraitSteps(['Market prices','Index rules','Portfolio allocations','Trade only if the portfolio needs to change',
    'Executed orders can affect the next market prices'].slice(0,Math.max(1,Math.ceil(5*phase(p,0,.86)))))+
    portraitNote('Feedback can dampen or amplify disturbances. Research and trading may help correct some price gaps.'),
  close:p=>portraitHero('An algorithm can follow a market.')+
    portraitBuild(portraitHero('At scale, it can also help shape it.'),phase(p,.2,.69))+
    portraitBuild(portraitBuy()+portraitNote('Thank you. Questions?'),phase(p,.48,.92))
};
function portraitAppendix(scene) {
  const parsed=new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${scenes[scene](1)}</svg>`,'image/svg+xml');
  const visible=[...parsed.querySelectorAll('text')].filter(el=>{
    for(let n=el;n;n=n.parentElement) if(n.hasAttribute('opacity')&&Number(n.getAttribute('opacity'))<.01) return false;
    return true;
  });
  return `<ul class="portrait-appendix">${visible.slice(1).map(text=>{
    const link=text.closest('a')?.getAttribute('href');
    return `<li>${link?`<a href="${esc(link)}" target="_blank" rel="noopener">${esc(text.textContent)}</a>`:esc(text.textContent)}</li>`;
  }).join('')}</ul>`;
}
