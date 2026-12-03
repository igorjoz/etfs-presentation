function detail(headingText, rows, note='', rowGap=107) {
  return title(headingText)+rows.map(([name,description],i)=>{
    const y=276+i*rowGap;
    const reference=REFERENCES[name.match(/^S\d+/)?.[0]];
    const compact=rowGap<82;
    const label=heading(91,y,name,{size:compact?26:31,color:C.cyan});
    return (reference?`<a href="${esc(reference.url)}" target="_blank" rel="noopener" aria-label="${esc(name)}">${label}</a>`:label)+
      txt(91,y+(compact?29:41),description,{size:compact?21:27})+
      line(91,y+(compact?41:61),1497,y+(compact?41:61),C.grid);
  }).join('')+(note?footer(note):'');
}
scenes.tracking = () => {
  const [steady,variable]=DATA.tracking_examples;
  return title('Tracking error and tracking difference','Benchmark returns are 0% in each of four periods.')+
    heading(91,285,'Fund-minus-benchmark returns by period',{size:33})+
    dataRow(91,351,'Steady lag','−0.10%   −0.10%   −0.10%   −0.10%',C.paper,1350)+
    dataRow(91,422,'Variable gap','−0.10%   +0.10%   −0.10%   +0.10%',C.paper,1350)+
    dataRow(91,534,'Sample standard deviation',pct(steady.error,2)+'  /  '+pct(variable.error,2),C.cyan,1350)+
    dataRow(91,611,'Cumulative return difference',pct(steady.difference,4)+'  /  '+pct(variable.difference,4),C.violet,1350)+
    footer('Tracking error measures dispersion. Tracking difference compares compounded period-end returns.');
};
scenes.optimization = () => title('Inside the sampling optimizer','Illustrative fixed-support, long-only portfolio optimization.')+
  heading(91,304,'minₓ   (x − w)ᵀ Σ (x − w) + λ Σᵢ |xᵢ − xᵢ(previous)|',{size:42,color:C.violet})+
  heading(91,385,'xᵢ ≥ 0     Σᵢ xᵢ = 1     xᵢ = 0 outside the selected subset',{size:35})+
  dataRow(91,473,'Selection','3 largest caps per sector',C.cyan,1360)+
  dataRow(91,541,'Covariance estimation',DATA.sampling.train_days+' synthetic trading days',C.paper,1360)+
  dataRow(91,609,'Evaluation',DATA.sampling.test_days+' independent test days',C.paper,1360)+
  dataRow(91,677,'Daily tracking error',pct(DATA.sampling.error,3),C.cyan,1360)+
  footer('Σ is the sample covariance of returns. λ penalizes turnover. Future covariances can change.');
scenes.proof = () => detail('Why the weights move together',[
  ['Eligible index shares','Let qᵢ = Qᵢ fᵢ. Then wᵢ = Pᵢ qᵢ / Σⱼ Pⱼ qⱼ.'],
  ['Full replication','If holdings are hᵢ = c qᵢ for the same constant c, their values are Pᵢ c qᵢ.'],
  ['The constant cancels','Fund weights are Pᵢ c qᵢ / Σⱼ Pⱼ c qⱼ = wᵢ for any positive price vector.'],
  ['The invariant can break','New membership, float changes, cash, costs, flows, dividends and sampling can require trades.']
]);
scenes.accounting = () => title('Creation and redemption accounting','Hypothetical block of '+E.unit.toLocaleString('en-US')+' shares. Values are in USD.')+
  dataRow(92,299,'Creation: basket in / shares out',money(E.creation.basket)+'  /  '+money(E.creation.etf),C.paper,1370)+
  dataRow(92,370,'Redemption: shares in / basket out',money(E.redemption.etf)+'  /  '+money(E.redemption.basket),C.paper,1370)+
  dataRow(92,441,'Gross spread in either case',money(E.creation.gross),C.cyan,1370)+
  E.cost_examples.map((e,i)=>dataRow(92,529+i*66,'Creation: '+money(e.fees)+' fees + '+money(e.execution)+' other costs',
    money(e.net),e.net<0?C.rose:C.teal,1370)).join('')+
  footer('Unhedged price moves, financing and operational constraints can erode implementable returns.  [S2]');
scenes.ownership = () => detail('Ownership and trading activity',[
  ['Ownership is a stock','It measures how many shares a group holds at an instant.'],
  ['Activity is a flow','Order timing, trade direction, information and liquidity determine which orders can move quotes.'],
  ['ETF turnover and fund flows differ','Exchange trades transfer ETF shares. Net creations and redemptions change outstanding shares.'],
  ['Basket transfers and executions differ','APs can use existing holdings or hedges. Effective underlying pressure depends on execution.']
]);
scenes.assumptions = () => title('The simulation contract','Discrete time · four assets · one initial shock and flow pulse · 24 updates')+
  heading(91,287,'pᵢ⁺ = pᵢ + kᵢ(vᵢ − pᵢ) + Fᵢ/Dᵢ',{size:37,color:C.violet})+
  heading(91,357,'wᵢ = mᵢpᵢ / Σⱼ mⱼpⱼ        Fᵢ = F(total) × wᵢ',{size:36,color:C.cyan})+
  dataRow(91,434,'Start prices → post-shock references','1.00 each → [1.10, 1, 1, 1]',C.violet,1370)+
  dataRow(91,503,'Depth in USD per normalized price unit','$4m / $3m / $2m / $1m',C.paper,1370)+
  dataRow(91,572,'Pressure in USD per step','$100k at step 0, then $0',C.cyan,1370)+
  dataRow(91,641,'Adjust simultaneously using current prices','k = 0.45 or 0.12',C.amber,1370)+
  dataRow(91,710,'First entry within absolute deviation','≤ 0.005 price units',C.paper,1370)+
  footer('Fixed references after the shock. No order book, strategic agents, feedback on parameters or calibration.');
scenes.sensitivity = () => title('Counterfactuals','Compare each change with the stronger-response baseline.')+
  label(92,261,'SCENARIO')+label(1050,261,'D: FIRST IMPACT',{align:'end'})+
  label(1470,261,'A: FIRST WITHIN 0.005',{align:'end'})+
  [['strong','Baseline, k = 0.45'],['zero','Remove the basket pulse'],['shallow','Halve D depth'],
    ['large','Triple the pulse'],['ownership','Label ownership 80%, unchanged behavior'],
    ['distributed','Reallocate pressure weights to 10/20/30/40'],
    ['slow','Stress test, k = 0.02']].map(([id,name],i)=>{
    const y=320+i*63,s=X[id];
    return dataRow(92,y,name,toleranceText(s.metrics[0],s.config.steps),C.teal,1378)+
      txt(1050,y,pct(s.impact[0][3],1),{size:28,mono:true,align:'end',color:C.cyan});
  }).join('')+footer('Ownership metadata never enters the update equation.');
scenes.concentration = () => title('Concentration in a cap-weighted index','Bigger float caps receive bigger dollar weights.')+
  bar(150,299,1300,91,M.w,ids)+
  dataRow(150,500,'Herfindahl index  Σᵢ wᵢ²',M.hhi.toFixed(2),C.violet,1300)+
  dataRow(150,593,'Effective number of holdings  1/HHI',(1/M.hhi).toFixed(2),C.cyan,1300)+
  footer('Index concentration measures exposure. Causal price effects require a separate identification strategy.');
scenes.incentives = () => detail('Can passive investing become too large?',[
  ['Prices reward some information gathering','When research is costly, traders need opportunities that can pay for acquiring useful information.'],
  ['A potential countervailing force','Less informative prices may create opportunities that attract informed trading.'],
  ['Participation responds to incentives','Research costs, market depth, trading technology and fund structure all matter.'],
  ['The threshold is an open question','There is no established universal passive ownership share at which markets cease to function.']
], 'Grossman & Stiglitz provide a theoretical incentive argument.  [S8]');
scenes.research = () => detail('What the evidence supports',[
  ['Empirical finding in a specific setting','Ben-David et al. link ETF ownership and underlying-stock volatility in their study design.'],
  ['Mechanisms work in both directions','Basket activity can transmit shocks. ETF trading can also reveal information.'],
  ['Financial stability depends on the channel','The Fed review discusses weaker redemption pressure and other possible changes in risk.'],
  ['The model is illustrative','Its adjustment, flow and depth values are assumptions. Passive ownership does not determine k.']
], 'BIS, Federal Reserve, Journal of Finance and NBER  [S4–S7]');
scenes.references = () => detail('References · institutions',[
  ['S1 · Investment Company Institute (2026)','Investment Company Fact Book. ETF assets, Figure 2.1, p. 13.'],
  ['S2 · U.S. SEC Office of Investor Education and Advocacy','Updated Investor Bulletin: Exchange-Traded Funds (ETFs).'],
  ['S3 · S&P Dow Jones Indices','Index Mathematics Methodology. Float-adjusted weighting and index divisor.'],
  ['S11 · Vanguard (September 30, 2026)','Vanguard S&P 500 ETF (VOO) fact sheet. Holdings as a share of net assets, p. 2.']
  ,['S12 · Vanguard 500 Index Fund (September 30, 2026)','SEC Form N-PORT. Equity positions and share of the fund series’ net assets.'],
  ['S13 · Investment Company Institute (2026)','Index and active long-term fund assets. Figure 2.5, p. 18.'],
  ['S14 · Investment Company Institute (2026)','Ownership of the U.S. stock market. Figure 2.6, p. 19.'],
  ['S15 · Investment Company Institute (November 30, 2026)','October 2026 active and index fund assets. Separate monthly release.']
], 'Full citations and URLs appear in Explore and in the research notes.',65);
scenes.references2 = () => detail('References · research and disclosures',[
  ['S4 · Sushko and Turner (2018), BIS Quarterly Review','The implications of passive investing for securities markets.'],
  ['S5 · Anadu, Kruttli, McCabe and Osambela (2020)','The Shift from Active to Passive Investing: Potential Risks to Financial Stability?'],
  ['S6 · Ben-David, Franzoni and Moussawi (2018)','Do ETFs Increase Volatility? Journal of Finance 73(6), 2471–2535.'],
  ['S7 · Ben-David, Franzoni and Moussawi (2016)','Exchange-Traded Funds (ETFs). NBER Working Paper 22829.'],
  ['S8 · Grossman and Stiglitz (1980)','On the Impossibility of Informationally Efficient Markets. AER 70(3), 393–408.'],
  ['S9 · AQR Funds et al. (2018), SEC EDGAR','ETF exemptive application. Representative sampling disclosure.'],
  ['S10 · Buckle, Chen, Guo and Tong (2018)','Do ETFs lead the price moves? International Review of Financial Analysis 58, 91–103.']
], 'Full citations and URLs appear in Explore and in the research notes.',70);
