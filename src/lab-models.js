// Browser calculations mirror the offline Python model. Cross-runtime tests exercise both.
const Labs = (() => {
  const sum = values => values.reduce((total,value)=>total+value,0);
  const normalize = values => {
    const total=sum(values);
    if(!Number.isFinite(total)||total<=0||values.some(v=>!Number.isFinite(v)||v<0)) throw new RangeError('Invalid weights.');
    return values.map(v=>v/total);
  };
  function reprice(market,change) {
    const prices=market.price.slice(0,market.shares.length);
    prices[0]*=1+change;
    if(prices.some(p=>!Number.isFinite(p)||p<=0)) throw new RangeError('Share prices must remain positive.');
    const caps=prices.map((p,i)=>market.caps[i]*p/market.price[i]);
    const weights=normalize(caps);
    const holdings=prices.map((p,i)=>p*market.shares[i]);
    const total=sum(holdings);
    const target=weights.map(w=>w*total);
    const trades=target.map((amount,i)=>amount-holdings[i]);
    return {prices,caps,weights,holdings,total,target,trades,fundWeights:normalize(holdings)};
  }
  function arbitrage(basket,price,unit,costs) {
    if(![basket,price,unit,costs].every(Number.isFinite)||basket<=0||price<=0||
       !Number.isInteger(unit)||unit<1||costs<0) throw new RangeError('Enter positive prices and a whole creation unit.');
    const spread=price-basket;
    const gross=Math.abs(spread)*unit;
    const net=gross-costs;
    return {premium:spread/basket,gross,net,basketValue:basket*unit,etfValue:price*unit,
      direction:net<=0?'No positive spread after costs':spread>0?'Creation incentive':'Redemption incentive'};
  }
  function fees(initial,gross,annual,years) {
    if(![initial,gross,...annual].every(Number.isFinite)||initial<0||gross<=-1||
       annual.some(f=>f<0||f>=1)||!Number.isInteger(years)||years<1||years>100) throw new RangeError('Invalid fee assumptions.');
    const curves=annual.map(f=>Array.from({length:years+1},(_,t)=>initial*((1+gross)*(1-f))**t));
    return {initial,gross,annual,years,curves,gap:Math.abs(curves[0].at(-1)-curves[1].at(-1))};
  }
  function simulate(config) {
    const {capitalization,depth,k,pulse,shock,steps,tolerance,pressure_weights}=config;
    if(![k,pulse,shock,tolerance,...capitalization,...depth].every(Number.isFinite)||
       depth.length!==capitalization.length||depth.some(d=>d<=0)||capitalization.some(m=>m<=0)||
       k<=0||k>1||shock<=-1||tolerance<=0||!Number.isInteger(steps)||steps<1||steps>120||
       (pressure_weights && (pressure_weights.length!==depth.length||
        pressure_weights.some(v=>!Number.isFinite(v)||v<0)||Math.abs(sum(pressure_weights)-1)>1e-10))) {
      throw new RangeError('Invalid simulation parameters.');
    }
    const prices=[capitalization.map(()=>1)];
    const reference=capitalization.map((_,i)=>i===0?1+shock:1);
    const flow=[], impact=[], information=[];
    for(let step=0;step<steps;step++) {
      const current=prices.at(-1);
      const weights=pressure_weights??normalize(capitalization.map((m,i)=>m*current[i]));
      flow.push(weights.map(w=>step===0?w*pulse:0));
      impact.push(flow[step].map((f,i)=>f/depth[i]));
      information.push(current.map((p,i)=>k*(reference[i]-p)));
      const next=current.map((p,i)=>p+information[step][i]+impact[step][i]);
      if(next.some(p=>!Number.isFinite(p)||p<=0)) throw new RangeError('This pressure and depth combination produces nonpositive prices.');
      prices.push(next);
    }
    const deviation=prices.map(row=>row.map((p,i)=>Math.abs(p-reference[i])));
    const metrics=reference.map((_,i)=>{
      const errors=deviation.map(row=>row[i]);
      const first=errors.findIndex(d=>d<=tolerance);
      return {maximum:Math.max(...errors),residual:errors.at(-1),first_within:first<0?null:first};
    });
    return {config,prices,reference,flow,impact,information,deviation,metrics};
  }
  function exposure(fund,amount) {
    if(!Number.isFinite(amount)||amount<0) throw new RangeError('Enter a nonnegative amount.');
    const rows=fund.exposure.map(row=>({...row,usd:amount*row.weight_bps/10000}));
    const selected=sum(rows.filter(row=>row.ticker).map(row=>row.weight_bps))/10000;
    return {rows,selected,rest:1-selected};
  }
  function diversified(initial,count,affected,winner,shock) {
    if(!Number.isFinite(initial)||initial<0||!Number.isInteger(count)||count<2||
       ![affected,winner].every(i=>Number.isInteger(i)&&i>=0&&i<count)||
       !Number.isFinite(shock)||shock< -1) throw new RangeError('Invalid portfolio assumptions.');
    const before=initial/count;
    const positions=Array.from({length:count},(_,i)=>before*(i===affected?1+shock:1));
    return {positions,spread:sum(positions),single:initial*(affected===winner?1+shock:1)};
  }
  function decline(initial,change) {
    if(!Number.isFinite(initial)||initial<=0||!Number.isFinite(change)||change< -1||change>0) {
      throw new RangeError('Enter a decline from 0% to 100%.');
    }
    // The points draw an illustrative path to the specified total change.
    const curve=[0,.18,.13,.42,.35,.60,.69,.65,.83,1].map(f=>initial*(1+change*f));
    return {benchmark:curve,tracker:[...curve],end:curve.at(-1),loss:curve.at(-1)-initial};
  }
  function ownership(passive) {
    if(!Number.isFinite(passive)||passive<0||passive>1) throw new RangeError('Enter an ownership share from 0% to 100%.');
    return {passive,active:1-passive};
  }
  return {reprice,arbitrage,fees,simulate,exposure,diversified,decline,ownership};
})();
if(typeof module!=='undefined') module.exports=Labs;
