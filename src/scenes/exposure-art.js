// A tile keeps its security identity through Buy, the title and both views of the portfolio.
const voo=DATA.fund_equities;
const featuredTickers=fund.selected_holdings.map(row=>row.ticker);
const shortNames={NVDA:'NVIDIA',AAPL:'Apple',MSFT:'Microsoft',AMZN:'Amazon',GOOGL:'Alphabet',AVGO:'Broadcom',
  META:'Meta',MU:'Micron',TSLA:'Tesla',AMD:'AMD','BRK.B':'Berkshire',LLY:'Eli Lilly',JPM:'JPMorgan'};
const exposureTiles=voo.holdings.map((row,index)=>{
  return {...row,index,weight:row.weight_ppm/1e6,
    featured:featuredTickers.includes(row.ticker),label:shortNames[row.ticker]??row.ticker};
});
const featuredTiles=exposureTiles.filter(row=>row.featured);
const featuredShare=featuredTiles.reduce((sum,row)=>sum+row.weight,0);
const exposureLayouts={
  market:{x:768,y:275,step:25,tile:20},
  scale:{x:1040,y:252,step:16,tile:12.8},
  close:{x:1140,y:147,step:12,tile:9.6}
};
const treemapBounds={
  compress:{x:88,y:247,w:1095,h:503},
  'concentration-live':{x:88,y:249,w:936,h:475}
};
const tileShading = tile => tile.featured ? '#24799F' :
  tile.ticker ? ['#1D3850','#244159','#294963','#223F57'][tile.index%4] : '#7B8798';
const fieldGeometry=(layout,tile)=>({x:layout.x+tile.col*layout.step,y:layout.y+tile.row*layout.step,
  w:layout.tile,h:layout.tile});

// Lay rows along the short side of the remaining space. Each rectangle is allocated
// its exact area share, with no gaps subtracted from the data geometry.
function squarifiedTreemap(tiles,{x,y,w,h}) {
  const scale=w*h/tiles.reduce((sum,tile)=>sum+tile.weight,0);
  const items=tiles.map(tile=>({index:tile.index,area:tile.weight*scale})).sort((a,b)=>b.area-a.area);
  const result=[];
  let row=[], sum=0;
  const ratio=(first,last,total,side)=>{
    const k=(side/total)**2;
    return Math.max(first*k,1/(last*k));
  };
  function flush() {
    const vertical=w>=h, side=vertical?h:w, cross=sum/side;
    let offset=0;
    for(const item of row) {
      const along=item.area/cross;
      result[item.index]=vertical ? {x,y:y+offset,w:cross,h:along} : {x:x+offset,y,w:along,h:cross};
      offset+=along;
    }
    if(vertical) { x+=cross; w-=cross; }
    else { y+=cross; h-=cross; }
    row=[];
    sum=0;
  }
  for(const item of items) {
    const side=Math.min(w,h);
    if(row.length && ratio(row[0].area,item.area,sum+item.area,side)>
      ratio(row[0].area,row.at(-1).area,sum,side)) flush();
    row.push(item);
    sum+=item.area;
  }
  if(row.length) flush();
  return result;
}
const treemaps=Object.fromEntries(Object.entries(treemapBounds).map(([scene,bounds])=>
  [scene,squarifiedTreemap(exposureTiles,bounds)]));
const openingMap=treemaps.compress;
const fieldOrder=[...exposureTiles].sort((a,b)=>{
  const first=openingMap[a.index],second=openingMap[b.index];
  return (first.y+first.h/2)-(second.y+second.h/2);
});
for(let row=0;row<18;row++) {
  const slice=fieldOrder.slice(row*28,(row+1)*28);
  slice.sort((a,b)=>{
    const first=openingMap[a.index],second=openingMap[b.index];
    return (first.x+first.w/2)-(second.x+second.w/2);
  });
  slice.forEach((tile,col)=>Object.assign(tile,{row,col}));
}
const mixTile=(a,b,t)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),w:lerp(a.w,b.w,t),h:lerp(a.h,b.h,t)});
const coord=v=>Math.round(v*1000)/1000;
function exposureRectangle(tile,g,{opacity=1,field=0,labels=0,emphasis=0,interactive=false}={}) {
  const {x,y,w,h}=g;
  const fill=tileShading(tile);
  const outline=emphasis*Number(tile.featured);
  const stroke=outline>.15?C.cyan:C.bg;
  const radius=field*Math.min(2.5,w*.12);
  const square=box(coord(x),coord(y),coord(w),coord(h),fill,field===1?'none':stroke,
    coord(radius),coord(outline>.15?1.8:Math.min(.85,w*.13,h*.13)));
  const showLabel=labels>.02 && w>53 && h>28 && tile.label && tile.index<35;
  const size=showLabel ? Math.min(tile.featured?29:19,h*.30,(w-13)/(tile.label.length*.68)) : 0;
  const caption=size>=11?group(heading(x+8,y+size+5,tile.label,{size})+
    (tile.featured&&h>2.7*size?txt(x+8,y+2*size+12,pct(tile.weight,2),{size:size*.79,weight:620}):''),labels):'';
  const dim=tile.featured?1:1-.49*emphasis;
  const tooltip=interactive?'<title>'+esc(tile.name+(tile.ticker?' · '+tile.ticker:'')+' · '+pct(tile.weight,3))+'</title>':'';
  return '<g data-exposure-tile="'+tile.index+'" opacity="'+coord(opacity*dim)+'">'+tooltip+square+caption+'</g>';
}
function exposureGrid(layout,progress=1) {
  return exposureTiles.map(tile=>{
    const f=phase(progress,tile.col*.014+Math.abs(tile.row-8.5)*.021,
      .26+tile.col*.018+Math.abs(tile.row-8.5)*.024);
    if(f<.012) return '';
    const g=fieldGeometry(layout,tile);
    const origin={x:549,y:558,w:6,h:6};
    return exposureRectangle(tile,mixTile(origin,g,.26+.74*f),{opacity:f,field:1});
  }).join('');
}
function renderTreemap(layout,labels=1,emphasis=0,interactive=false) {
  return exposureTiles.map((tile,i)=>exposureRectangle(tile,layout[i],{labels,emphasis,interactive})).join('');
}
function fieldToTreemap(grid,layout,q) {
  return exposureTiles.map((tile,i)=>{
    const a=fieldGeometry(grid,tile), b=layout[i];
    const g=mixTile(a,b,q);
    g.w=lerp(a.w,b.w,phase(q,.14,1));
    g.h=lerp(a.h,b.h,phase(q,.14,1));
    return exposureRectangle(tile,g,{field:1-q,labels:phase(q,.73,1)});
  }).join('');
}
function storyArtwork(scene,p) {
  switch(scene) {
    case 'market': return exposureGrid(exposureLayouts.market,phase(p,.12,.88));
    case 'scale': return exposureGrid(exposureLayouts.scale);
    case 'compress': return renderTreemap(treemaps.compress,1);
    case 'concentration-live': return renderTreemap(treemaps[scene],1,phase(p,.15,.65));
    case 'close': return group(exposureGrid(exposureLayouts.close),.73);
    default: return '';
  }
}
function storyArtTransition(from,to,t,sourceProgress) {
  const pair=[from,to].sort().join('/');
  if(pair==='market/scale') {
    const a=exposureLayouts[from], b=exposureLayouts[to];
    return exposureGrid({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),
      step:lerp(a.step,b.step,t),tile:lerp(a.tile,b.tile,t)},
    from==='market'?lerp(phase(sourceProgress,.12,.88),1,t):1);
  }
  if(pair!=='compress/scale') return null;
  const q=from==='compress'?1-t:t;
  return fieldToTreemap(exposureLayouts.scale,openingMap,q);
}
