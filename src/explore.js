const marketPresets = {
  strong:'Baseline',weak:'Weaker information response',zero:'No basket pressure',
  shallow:'Lower liquidity in D',large:'Larger basket pressure',
  distributed:'Alternative pressure allocation',slow:'Stress test',ownership:'Ownership label only'
};
const exploreTopics = {
  exposure:'VOO exposure','fund-data':'U.S. fund data',diversification:'Diversification','ownership-mix':'Ownership mix',
  decline:'Market decline',price:'Price and rebalancing',arbitrage:'ETF arbitrage',
  fees:'Fee comparison',market:'Market laboratory',sampling:'Sampling optimizer',engine:'Portfolio engine',
  slides:'Slides and discussion',sources:'Sources'
};
const labOptions = options => Object.entries(options).map(([v,s])=>`<option value="${v}">${esc(s)}</option>`).join('');
const labNumber = (name,labelText,value,min,max,step=1) =>
  `<label class="lab-field">${esc(labelText)}<input name="${name}" type="number" value="${value}" min="${min}" max="${max}" step="${step}" required></label>`;
const labSelect = (name,labelText,options) =>
  `<label class="lab-field">${esc(labelText)}<select name="${name}">${labOptions(options)}</select></label>`;
const labTable = (headers,rows,caption) => `<div class="lab-table" tabindex="0" role="region" aria-label="${esc(caption)}"><table role="table">
  <thead role="rowgroup"><tr role="row">${headers.map(h=>`<th scope="col" role="columnheader">${esc(h)}</th>`).join('')}</tr></thead>
  <tbody role="rowgroup">${rows.map(([name,...cells])=>`<tr role="row"><th scope="row" role="rowheader">${esc(name)}</th>
    ${cells.map((x,i)=>`<td role="cell"><span class="lab-cell-label" aria-hidden="true">${esc(headers[i+1])}</span>${esc(x)}</td>`).join('')}
  </tr>`).join('')}</tbody></table></div>`;
const labTotals = entries => `<dl class="lab-totals">${entries.map(([key,val])=>`<div><dt>${esc(key)}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl>`;
const formula = (summary,explanation) => `<details class="explore-detail"><summary>${esc(summary)}</summary><p>${esc(explanation)}</p></details>`;
const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
const compactUsd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
const decimal = x => x.toLocaleString('en-US',{maximumFractionDigits:3});
const signed = (x,format) => x>0?'+'+format(x):format(x);

function labChart(series,{domain,progress=1,axis='STEP',labelText='Model trajectories',moneyAxis=false}={}) {
  const values=series.flatMap(s=>s.reference?[s.value]:s.values);
  const [lo,hi]=domain??[Math.min(...values),Math.max(...values)];
  const extent=Math.max(hi-lo,.004), min=lo-extent*.09,max=hi+extent*.09;
  const length=series.find(s=>!s.reference).values.length-1;
  const ticks=[...new Set([0,Math.round(length/2),length])].map(i=>[i,String(i)]);
  const yTicks=[min,(min+max)/2,max].map(v=>[v,moneyAxis?compactUsd.format(v):v.toFixed(extent<.03?3:2)]);
  return `<svg class="lab-chart" viewBox="0 0 560 282" role="img" aria-label="${esc(labelText)}">${definitions}
    ${plot({x:100,y:34,w:438,h:171,min,max,xTicks:ticks,yTicks,xTitle:axis,
      yTitle:moneyAxis?'PORTFOLIO VALUE (USD)':'NORMALIZED VALUE',series,progress})}</svg>`;
}
function mountLab(container,titleText,intro,controls,details,render) {
  container.innerHTML=`<h2 tabindex="-1">${esc(titleText)}</h2><p>${esc(intro)}</p>
    <div class="lab-layout"><form class="lab-controls" autocomplete="off">${controls}</form>
    <div><p class="lab-status" data-status role="status"></p><div data-output></div>${details}</div></div>`;
  const form=container.querySelector('form'), output=container.querySelector('[data-output]');
  form.addEventListener('submit',e=>e.preventDefault());
  const input=name=>form.elements.namedItem(name);
  const val=name=>input(name).value;
  const num=name=>input(name).valueAsNumber;
  const status=container.querySelector('[data-status]');
  const update=()=>{
    try {
      if([...form.elements].some(control=>control.validity && !control.validity.valid)) {
        throw new RangeError('Check the input ranges to calculate a new result.');
      }
      const {html,message}=render({input,val,num});
      status.classList.remove('error');
      if(status.textContent!==message) status.textContent=message;
      output.innerHTML=html;
    } catch(error) {
      if(!(error instanceof RangeError)) throw error;
      status.classList.add('error');
      status.textContent=error.message;
      output.replaceChildren();
    }
  };
  form.oninput=update;
  return {form,input,val,num,update};
}

function explorePrice(container) {
  const lab=mountLab(container,exploreTopics.price,
    'Move company A’s price or change the index membership. The fund begins with $1 million and fully replicates the index.',
    `${labSelect('case','Experiment',{price:'Price movement',rules:'Replace D with E'})}
     <label class="lab-field">A share price change (%)<input name="change" type="number" value="0" min="-90" max="300" required></label>
     <label class="lab-field">Adjust price<input name="slider" type="range" min="-90" max="300" value="0"></label>
     <div class="lab-actions"><button type="button" data-preset>+25% scenario</button><button type="button" data-reset>Reset</button></div>`,
    formula('Why weights move together','Fund quantities are proportional to float-adjusted shares in the index. Repricing multiplies both the index and the fund positions by the same security prices. Trading costs, cash and flows are excluded.'),
    ({val,num,input})=>{
      input('change').disabled=val('case')==='rules';
      input('slider').disabled=input('change').disabled;
      if(val('case')==='rules') return {
        message:'Membership change moves the target. Sell D and buy E.',
        html:labTable(['Company','Current value','Target value','Order'],M.assets.map((id,i)=>{
          const current=M.initial[i]??0, delta=M.replacement[i];
          return [id,money(current),money(current+delta),Math.abs(delta)<1e-8?'—':signed(delta,money)];
        }),'Reconstitution orders')
      };
      const r=Labs.reprice(M,num('change')/100);
      return {message:`Trades required: ${r.trades.filter(x=>Math.abs(x)>1e-8).length}`,
        html:labTotals([['Fund value',money(r.total)],['A share price',usd.format(r.prices[0])]])+
          labTable(['Company','Price','Index weight','Fund weight','Position','Shares'],
            r.prices.map((price,i)=>[M.assets[i],usd.format(price),pct(r.weights[i],2),
              pct(r.fundWeights[i],2),money(r.holdings[i]),decimal(M.shares[i])]),'Price and position results')};
    });
  lab.form.querySelector('[data-preset]').onclick=()=>{
    lab.input('case').value='price'; lab.input('change').value=25; lab.input('slider').value=25; lab.update();
  };
  lab.input('slider').addEventListener('input',()=>{lab.input('change').value=lab.val('slider');});
  lab.input('change').addEventListener('input',()=>{if(lab.input('change').validity.valid) lab.input('slider').value=lab.val('change');});
  lab.form.querySelector('[data-reset]').onclick=()=>{lab.form.reset();lab.update();};
  lab.update();
}

function exploreArbitrage(container) {
  const e=DATA.etf;
  const lab=mountLab(container,exploreTopics.arbitrage,
    'Compare the ETF quote with an estimated basket value per ETF share. Official Net Asset Value (NAV) is measured at the fund’s valuation point.',
    labSelect('preset','Scenario',{premium:'Premium',discount:'Discount',fair:'At estimated basket value',costly:'High transaction costs'})+
    labNumber('price','ETF price (USD)',e.premium_price,.01,100000,.01)+
    labNumber('basket','Basket per share (USD)',e.basket_per_share,.01,100000,.01)+
    labNumber('unit','Creation unit (shares)',e.unit,1,1e7)+labNumber('cost','Transaction costs (USD)',0,0,1e9,.01)+
    '<button type="button" data-reset>Reset</button>',
    formula('Gross and estimated net spread','The gross spread is the absolute price difference multiplied by the number of shares. Estimated net spread subtracts the entered costs. Quotes, prices, financing and execution can change. Authorized participants can use inventory or hedge their trades.'),
    ({num})=>{
      const r=Labs.arbitrage(num('basket'),num('price'),num('unit'),num('cost'));
      return {message:r.direction,html:labTotals([
        ['Premium / discount',signed(r.premium,x=>pct(x,2))],['Gross potential spread',money(r.gross)],
        ['Estimated net spread',money(r.net)],['Basket value',money(r.basketValue)],['ETF unit value',money(r.etfValue)]])};
    });
  lab.input('preset').addEventListener('input',()=>{
    const preset=lab.val('preset');
    lab.input('basket').value=e.basket_per_share;
    lab.input('price').value=preset==='discount'?e.discount_price:preset==='fair'?e.basket_per_share:e.premium_price;
    lab.input('cost').value=preset==='costly'?e.creation.gross*1.25:0;
    lab.input('unit').value=e.unit;
  });
  lab.form.querySelector('[data-reset]').onclick=()=>{lab.form.reset();lab.update();};
  lab.update();
}

function exploreFees(container) {
  const f=DATA.fees;
  const lab=mountLab(container,exploreTopics.fees,
    'Change the assumptions and compare both portfolios under the same hypothetical gross return.',
    labNumber('initial','Initial investment (USD)',f.initial,0,1e8)+labNumber('gross','Annual gross return (%)',f.gross*100,-90,50,.01)+
    labNumber('feeA','First annual fee (%)',f.annual[0]*100,0,20,.01)+labNumber('feeB','Second annual fee (%)',f.annual[1]*100,0,20,.01)+
    labNumber('years','Years',f.years,1,60)+
    '<button type="button" data-reset>Reset</button>',
    formula('Compounding formula','V(T) = V(0) × [(1 + r)(1 − f)]ᵀ. The model deducts each annual fee after gross growth. It assumes a fixed return and excludes taxes, inflation and contributions.'),
    ({num})=>{
      const r=Labs.fees(num('initial'),num('gross')/100,[num('feeA')/100,num('feeB')/100],num('years'));
      return {message:'Hypothetical scenario. Prices and returns are not forecast here.',
        html:labTotals([[pct(r.annual[0],2)+' fee',money(r.curves[0].at(-1))],
          [pct(r.annual[1],2)+' fee',money(r.curves[1].at(-1))],['Final value gap',money(r.gap)]])+
          labChart([{values:r.curves[0],color:C.cyan},{values:r.curves[1],color:C.paper,dash:'10 8',square:true}],
            {axis:'YEAR',moneyAxis:true,labelText:'Portfolio value under the two fee assumptions'})+
          '<p class="experiment-note">First fee uses the solid cyan line. Second fee uses the dashed white line.</p>'};
    });
  lab.form.querySelector('[data-reset]').onclick=()=>{lab.form.reset();lab.update();};
  lab.update();
}

function exploreSampling(container) {
  const s=DATA.sampling;
  const lab=mountLab(container,exploreTopics.sampling,
    `Seed ${s.seed} generates ${s.universe.length} synthetic assets in ${s.sectors} sectors. Choose the number of candidates per sector.`,
    labSelect('representatives','Largest caps per sector',{2:'2 per sector',3:'3 per sector',4:'4 per sector'})+
    '<button type="button" data-reset>Reset</button>',
    formula('Training and evaluation',
      `Fit covariance on ${s.train_days} training days. Select each sector’s largest caps. The previous portfolio is the benchmark renormalized on those candidates. Minimize tracking variance with a turnover penalty λ = ${s.penalty}, nonnegative weights and weights summing to one. Evaluate on the next ${s.test_days} days.`),
    ({val})=>{
      const r=DATA.sampling_options[val('representatives')];
      return {message:'Synthetic data. Tracking error is the sample standard deviation of daily fund-minus-benchmark returns.',
        html:labTotals([['Selected candidates',r.subset.length],['Positive final weights',r.weights.filter(w=>w>0).length],
          ['Daily tracking error',pct(r.error,3)],['Cumulative difference',signed(r.difference,x=>pct(x,2))]])+
          labChart([{values:s.benchmark_curve,color:C.violet},{values:r.sampled_curve,color:C.cyan,dash:'10 8',square:true}],
            {axis:'HELD-OUT DAY',labelText:'Benchmark and optimized portfolio in independent evaluation'})+
          '<p class="experiment-note">Benchmark is solid violet. The optimized portfolio is dashed cyan.</p>'};
    });
  lab.input('representatives').value=s.representatives;
  lab.form.querySelector('[data-reset]').onclick=()=>{lab.input('representatives').value=s.representatives;lab.update();};
  lab.update();
}

function exploreMarket(container) {
  const scenarios=DATA.experiments, defaults=scenarios.strong.config;
  const allocations={cap:'Cap-weighted',alternate:'10% / 20% / 30% / 40%',equal:'Equal allocation'};
  let step=0, timer=null, limit=defaults.steps;
  const lab=mountLab(container,exploreTopics.market,
    'Change one assumption at a time and compare the paths. All prices and order pressure in this lab are synthetic.',
    labSelect('preset','Scenario',{...marketPresets,custom:'Custom'})+
    labSelect('compare','Compare with',{none:'No comparison',...marketPresets})+
    `<details class="lab-parameters"${matchMedia('(min-width: 741px)').matches?' open':''}>
      <summary>Model parameters and chart options</summary><div class="lab-parameter-fields">`+
    labNumber('shock','News shock to A (%)',defaults.shock*100,-40,40,.1)+
    labNumber('k','Information response k',defaults.k,.01,1,.01)+
    labNumber('pulse','Underlying order pressure (USD)',defaults.pulse,-400000,1000000,1000)+
    ['A','B','C','D'].map((id,i)=>labNumber('depth'+i,'Depth '+id+' (USD per unit)',defaults.depth[i],50000,20000000,1000)).join('')+
    labSelect('allocation','Pressure allocation',allocations)+labNumber('steps','Horizon (steps)',defaults.steps,4,60)+
    labNumber('ownership','Passive ownership label (%)',0,0,100)+
    labSelect('assets','Companies',{pair:'A and D',all:'A, B, C and D'})+
    labSelect('scale','Vertical scales',{separate:'Separate Y scales',common:'Shared Y scale'})+
    '</div></details><button type="button" data-reset>Reset settings</button>',
    formula('Price update and limitations','pᵢ(t+1) = pᵢ(t) + kᵢ[vᵢ(t) − pᵢ(t)] + Fᵢ(t)/Dᵢ. The model applies underlying pressure once at step 1. k is a per-step adjustment coefficient. Ownership is a display label. The model is uncalibrated and excludes order books and strategic agents. It does not predict actual prices or establish a causal link from ownership to k.'),
    ({val,num})=>{
      const allocation=val('allocation');
      const config={...defaults,k:num('k'),pulse:num('pulse'),shock:num('shock')/100,steps:num('steps'),
        ownership_label:num('ownership'),depth:defaults.depth.map((_,i)=>num('depth'+i)),
        pressure_weights:allocation==='cap'?null:allocation==='equal'?[.25,.25,.25,.25]:scenarios.distributed.config.pressure_weights};
      const a=Labs.simulate(config), compare=val('compare');
      const b=compare==='none'?null:Labs.simulate({...scenarios[compare].config,steps:config.steps});
      limit=config.steps;
      step=Math.min(step,limit);
      const dots=val('assets')==='all'?[0,1,2,3]:[0,3];
      const domain=val('scale')==='common' ? dots.flatMap(i=>[a.reference[i],...a.prices.map(row=>row[i]),
        ...(b?[b.reference[i],...b.prices.map(row=>row[i])]:[])]) : null;
      const shared=domain?[Math.min(...domain),Math.max(...domain)]:undefined;
      const charts=dots.map(i=>{
        const series=[{reference:true,value:a.reference[i],color:C.violet},
          {values:a.prices.map(row=>row[i]),color:C.amber}];
        if(b) {
          if(a.reference[i]!==b.reference[i]) series.push({reference:true,value:b.reference[i],color:C.muted});
          series.push({values:b.prices.map(row=>row[i]),color:C.paper,dash:'10 7',square:true});
        }
        return `<section><h3>Company ${M.assets[i]}</h3>
          ${labChart(series,{domain:shared,progress:step/limit,labelText:'Company '+M.assets[i]+' price and reference through step '+step})}</section>`;
      }).join('');
      const applied=step-1;
      const rows=dots.map(i=>[M.assets[i],a.reference[i].toFixed(3),a.prices[step][i].toFixed(4),
        a.deviation[step][i].toFixed(4),money(a.flow[applied]?.[i]??0),
        money(config.depth[i]),signed(a.information[applied]?.[i]??0,x=>pct(x,2)),
        signed(a.impact[applied]?.[i]??0,x=>pct(x,2)),
        toleranceText(a.metrics[i],limit),...(b?[b.prices[step][i].toFixed(4),b.deviation[step][i].toFixed(4),toleranceText(b.metrics[i],limit)]:[])]);
      return {message:`Step ${step} of ${limit} · ${shared?'shared':'separate'} Y scales · tolerance ${config.tolerance.toFixed(3)}`,
        html:`<div class="lab-chart-grid">${charts}</div>
          <p class="experiment-note">Current run uses solid amber. ${b?'Comparison uses dashed white. A different comparison reference appears in gray. ':''}The current reference is dashed violet.</p>`+
          labTable(['Asset','Reference','Price','Deviation','USD flow','USD depth','News term','Flow term','First within',
            ...(b?['Compared price','Compared deviation','Compared first within']:[])],rows,'Simulation values at the selected step')};
    });
  const controls=document.createElement('div');
  controls.className='lab-actions';
  controls.innerHTML=`<button type="button" data-play>Play</button><button type="button" data-prev>Step back</button>
    <button type="button" data-next>Step forward</button><button type="button" data-rewind>Reset playback</button>
    <label>Speed <select data-speed aria-label="Playback speed"><option value=".5">½×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
    <label>Step <input data-step type="range" min="0" value="0" max="${limit}"></label>`;
  container.querySelector('[data-output]').before(controls);
  const play=controls.querySelector('[data-play]'), slider=controls.querySelector('[data-step]');
  const speed=controls.querySelector('[data-speed]');
  const stop=()=>{clearInterval(timer);timer=null;play.textContent='Play';};
  const show=()=>{
    lab.update();
    slider.max=limit;
    slider.value=step;
    controls.querySelector('[data-prev]').disabled=step<=0;
    controls.querySelector('[data-next]').disabled=step>=limit;
    if(container.querySelector('[data-status]').classList.contains('error')) stop();
  };
  const start=()=>{
    play.textContent='Pause';
    timer=setInterval(()=>{if(++step>=limit) stop();show();},650/Number(speed.value));
  };
  play.onclick=()=>{if(timer!==null){stop();return;} if(step>=limit) step=0;show();
    if(!container.querySelector('[data-status]').classList.contains('error')) start();};
  speed.onchange=()=>{if(timer!==null){stop();start();}};
  controls.querySelector('[data-prev]').onclick=()=>{stop();step--;show();};
  controls.querySelector('[data-next]').onclick=()=>{stop();step++;show();};
  controls.querySelector('[data-rewind]').onclick=()=>{stop();step=0;show();};
  slider.oninput=()=>{stop();step=slider.valueAsNumber;show();};
  function preset(name) {
    const config=scenarios[name].config;
    const values={shock:config.shock*100,k:config.k,pulse:config.pulse,steps:config.steps,
      ownership:config.ownership_label??0,allocation:config.pressure_weights?'alternate':'cap'};
    config.depth.forEach((value,i)=>values['depth'+i]=value);
    for(const [key,value] of Object.entries(values)) lab.input(key).value=value;
  }
  lab.form.oninput=e=>{
    stop();
    if(e.target.name==='preset') {
      if(lab.val('preset')!=='custom') {preset(lab.val('preset'));step=0;}
    } else if(!['compare','scale','assets'].includes(e.target.name)) {
      lab.input('preset').value='custom';
      step=0;
    }
    show();
  };
  lab.form.querySelector('[data-reset]').onclick=()=>{
    stop();lab.form.reset();lab.input('compare').value='weak';step=0;show();
  };
  lab.input('compare').value='weak';
  show();
  return stop;
}

function exploreEngine(container) {
  container.innerHTML=`<h2 tabindex="-1">Portfolio engine</h2>
    <p>A simplified tracking system validates its inputs before it calculates any orders.</p>
    <ol><li>Market data, index data and fund holdings</li><li>Data validation</li><li>Portfolio optimization</li>
      <li>Order generation</li><li>Risk controls</li><li>Execution</li><li>Reconciliation</li><li>Monitoring</li></ol>
    <button type="button" data-demo aria-pressed="false">Simulate an invalid quote</button>
    <p class="lab-status" role="status">Validated input: company A trades at ${money(M.price[0])}.</p>
    ${formula('Costs and scale','Automation spreads some costs over more assets and reduces manual security selection. Turnover, custody, execution, financing and compliance still matter. Competition can also drive fees down.')}`;
  const button=container.querySelector('[data-demo]'), status=container.querySelector('[role=status]');
  button.onclick=()=>{
    const fail=button.getAttribute('aria-pressed')==='false';
    button.setAttribute('aria-pressed',String(fail));
    button.textContent=fail?'Restore the validated quote':'Simulate an invalid quote';
    status.classList.toggle('error',fail);
    status.textContent=fail?'Quote received: −$20. Validation failed. No order was generated. Await corrected data or human review.':
      `Validated input: company A trades at ${money(M.price[0])}.`;
  };
}

const exploreHandlers={market:exploreMarket,price:explorePrice,arbitrage:exploreArbitrage,fees:exploreFees,
  sampling:exploreSampling,engine:exploreEngine};
