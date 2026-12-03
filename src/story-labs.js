function exploreExposure(container) {
  const bounds={x:0,y:0,w:900,h:470};
  const layout=squarifiedTreemap(exposureTiles,bounds);
  const options=Object.fromEntries(exposureTiles.map(tile=>[tile.index,
    tile.name+(tile.ticker?' · '+tile.ticker:'')]));
  const lab=mountLab(container,'Explore VOO’s holdings',
    'Select a tile or choose a holding. Each tile represents its share of net assets on '+storyDate+'.',
    labNumber('initial','Investment (USD)',storyInputs.initial,100,100000,.01)+
    labSelect('holding','Company or holding',options)+'<button type="reset">Reset</button>',
    formula('What the amounts mean','Each amount is your hypothetical investment multiplied by the reported weight. The fund holds the securities. You own an interest in the fund.')+
    formula('How to read this snapshot',voo.limitations),
    ({num,val})=>{
      const selected=exposureTiles[Number(val('holding'))];
      const rect=layout[selected.index];
      const map=renderTreemap(layout,1,0,true)+
        box(rect.x,rect.y,rect.w,rect.h,'none',C.paper,0,3);
      return {message:selected.name+' · '+usd.format(num('initial')*selected.weight)+' approximate exposure',
        html:'<svg class="lab-treemap" viewBox="0 0 900 470" role="img" aria-label="VOO holdings treemap. Use the company selector for a keyboard-accessible view.">'+map+'</svg>'+
          labTotals([['Holding',selected.name+(selected.ticker?' ('+selected.ticker+')':'')],
          ['Weight',pct(selected.weight,4)],['Exposure',usd.format(num('initial')*selected.weight)]])+
          `<p><a href="${esc(voo.source_url)}" target="_blank" rel="noopener">SEC Form N-PORT</a> ·
          <a href="${esc(fund.source_url)}" target="_blank" rel="noopener">Vanguard fact sheet</a></p>`};
    });
  container.onclick=event=>{
    const tile=event.target.closest('.lab-treemap [data-exposure-tile]');
    if(!tile) return;
    lab.input('holding').value=tile.dataset.exposureTile;
    lab.update();
  };
  lab.form.onreset=()=>queueMicrotask(lab.update);
  lab.update();
  return ()=>{container.onclick=null;};
}

function exploreFundData(container) {
  const m=DATA.statistics.monthly_snapshot;
  container.innerHTML=`<h2 tabindex="-1">Fund assets and stock ownership</h2>
    <p>U.S. long-term mutual funds and ETFs at each year-end. Excludes money market funds and commodity ETFs.</p>`+
    labTable(['Year','Index share','Active share','Total net assets'],fundHistory.observations.map(o=>
      [o.year,o.index+'%',o.active+'%','$'+o.assets_trillion.toFixed(1)+' trillion']),'U.S. long-term fund assets')+
    `<h3>U.S. stock market capitalization · year-end 2025</h3>`+
    labTotals([['Index domestic equity funds',marketOwnership.index+'%'],
      ['Active domestic equity funds',marketOwnership.active+'%'],['Other investors',marketOwnership.other+'%']])+
    `<p>${esc(marketOwnership.rounding)} The fund categories cover mutual funds and ETFs.</p>
    <p><a href="${esc(REFERENCES.S13.url)}">ICI Fact Book, Figure 2.5</a> · <a href="${esc(REFERENCES.S14.url)}">Figure 2.6</a></p>
    <h3>Separate monthly release · October 2026</h3><p>U.S. long-term mutual funds and ETFs.
      Excludes funds that invest primarily in other mutual funds.</p>`+
    labTotals([['Index funds','$'+(m.index_usd_billions/1000).toFixed(2)+' trillion'],
      ['Active funds','$'+(m.active_usd_billions/1000).toFixed(2)+' trillion'],['Index share',m.index_pct+'%']])+
    `<p><a href="${esc(m.source_url)}">ICI monthly release, November 30, 2026</a></p>`;
}

function exploreDiversification(container) {
  const {initial,companies,shock}=storyInputs;
  const symbols=Object.fromEntries(companies.map(id=>[id,'Company '+id]));
  const lab=mountLab(container,'Diversification experiment',
    'The first portfolio holds only A. The second divides the same $1,000 equally among ten fictional companies.',
    labSelect('affected','Company with a price change',symbols)+
    labNumber('change','Company return (%)',shock*100,-100,300)+
    '<button type="reset">Reset</button>',
    formula('Why the outcomes differ','The ten-company portfolio begins with $100 in each company. The chosen return applies only to the selected company. Spreading exposure can cushion a single loss and reduce participation in a single gain. A broad decline can still hurt both portfolios.'),
    ({num,val})=>{
      const affected=companies.indexOf(val('affected'));
      const r=Labs.diversified(initial,companies.length,affected,0,num('change')/100);
      return {message:'Fictional example. The other nine prices remain unchanged.',
        html:labTotals([['All in A',money(r.single)],['Ten equal positions',money(r.spread)]])+
          labTable(['Company','Ending position'],companies.map((id,i)=>[id,usd.format(r.positions[i])]),'Diversified positions')};
    });
  lab.form.onreset=()=>queueMicrotask(lab.update);
  lab.update();
}

function exploreDecline(container) {
  const lab=mountLab(container,'Market-decline experiment',
    'An ideal tracker follows the benchmark on the way down. Adjust the magnitude of the hypothetical decline.',
    labNumber('decline','Benchmark decline (%)',-storyInputs.decline*100,0,100,.1)+
    '<button type="reset">Reset</button>',
    formula('Perfect tracking in this example','The benchmark and portfolio follow exactly the same path here. Costs, cash, execution and other tracking differences can cause real fund returns to differ. The path is illustrative.'),
    ({num})=>{
      const r=Labs.decline(storyInputs.riskInitial,-num('decline')/100);
      return {message:'The two lines overlap by design.',
        html:labTotals([['Starting value',money(storyInputs.riskInitial)],['Ending value of both',money(r.end)],['Change',money(r.loss)]])+
          labChart([{values:r.benchmark,color:C.violet},{values:r.tracker,color:C.cyan,dash:'10 8',square:true}],
            {axis:'ILLUSTRATIVE PERIOD',labelText:'The benchmark and ideal tracker follow the same path',moneyAxis:true})};
    });
  lab.form.onreset=()=>queueMicrotask(lab.update);
  lab.update();
}

function exploreOwnership(container) {
  const lab=mountLab(container,'Who owns the market?',
    'Change the hypothetical share of assets held passively. The slider changes the mix of ownership only.',
    `<label class="lab-field">Passive ownership (%)<input type="range" name="passive" min="0" max="100" value="${100*storyInputs.ownership[1]}"></label>
    <button type="reset">Reset</button>`,
    formula('Ownership and trading are different','Ownership is who holds assets at a point in time. Trading is who places orders. Fund flows, trades in underlying securities and informed trading depend on additional decisions and market conditions.'),
    ({num})=>{
      const o=Labs.ownership(num('passive')/100);
      const prompt=o.passive>=.5?'If most assets are passively held, who might still be placing orders on a given day?':
        'If most assets are actively held, can that fact tell you how much they actually trade?';
      return {message:prompt,html:labTotals([['Passive ownership',pct(o.passive)],['Active ownership',pct(o.active)]])+
        `<div class="ownership-meter" aria-hidden="true"><div style="width:${100*o.passive}%"></div></div>
        <p>What additional evidence would let you tell whether prices now reflect new information?</p>`};
    });
  lab.form.onreset=()=>queueMicrotask(lab.update);
  lab.update();
}

Object.assign(exploreHandlers,{exposure:exploreExposure,'fund-data':exploreFundData,diversification:exploreDiversification,
  decline:exploreDecline,'ownership-mix':exploreOwnership});
