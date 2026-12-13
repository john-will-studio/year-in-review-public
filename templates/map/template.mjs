// "Operations around the world": content/map.json in, shaded world map out.
import {createRequire} from 'node:module';import {geoCentroid,geoEqualEarth,geoPath} from 'd3-geo';import {feature} from 'topojson-client';import {esc} from '../shared/esc.mjs';
const req=createRequire(import.meta.url),world=req('world-atlas/countries-50m.json'),iso=req('i18n-iso-countries');iso.registerLocale(req('i18n-iso-countries/langs/en.json'));
export const letter=true; // also has a one-page landscape version for letter paper
export const variants=()=>['map'],allVariants=['map'];
const MAX=74; // rows that fit beside the map
const W=1224,H=792;
// Everyday names the ISO list does not know.
const ALIAS={'usa':'USA','us':'USA','uk':'GBR','great britain':'GBR','palestine':'PSE','drc':'COD','dr congo':'COD','democratic republic of congo':'COD','congo':'COG','republic of congo':'COG','ivory coast':'CIV',"cote d'ivoire":'CIV','burma':'MMR','swaziland':'SWZ','cape verde':'CPV','czechia':'CZE','turkey':'TUR','turkiye':'TUR','uae':'ARE','laos':'LAO','syria':'SYR','russia':'RUS','south korea':'KOR','north korea':'PRK','vietnam':'VNM','bolivia':'BOL','venezuela':'VEN','tanzania':'TZA','moldova':'MDA','iran':'IRN','brunei':'BRN','micronesia':'FSM','east timor':'TLS','kosovo':'XKX','macedonia':'MKD','taiwan':'TWN','the gambia':'GMB','the bahamas':'BHS','vatican':'VAT','hong kong':'HKG','macau':'MAC','somaliland':'SOM'};
// Places too small for the map file: longitude, latitude.
const POINTS={GUF:[-53,4],GLP:[-61.5,16.2],MTQ:[-61,14.6],REU:[55.5,-21.1],MYT:[45.1,-12.8],TUV:[179.2,-8.5],TKL:[-171.8,-9.2],BES:[-68.3,12.2],GIB:[-5.35,36.1],CXR:[105.6,-10.5],CCK:[96.8,-12.2]};
const plain=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’‘]/g,"'").trim().toLowerCase();
export const codeFor=r=>r.code?String(r.code).toUpperCase():ALIAS[plain(r.country)]||iso.getAlpha3Code(r.country,'en')||iso.getSimpleAlpha3Code(r.country,'en');
const feats=feature(world,world.objects.countries).features.filter(f=>f.id!=='010');
// The map file draws France's overseas departments as part of France. Split them out so a count for France does not shade South America.
{const fr=feats.find(f=>f.id==='250'),home=[],away={};
  for(const coordinates of fr.geometry.coordinates){const [x,y]=geoCentroid({type:'Polygon',coordinates});
    if(y>35)home.push(coordinates);else{const code=['GUF','GLP','MTQ','REU','MYT'].sort((a,b)=>Math.hypot(POINTS[a][0]-x,POINTS[a][1]-y)-Math.hypot(POINTS[b][0]-x,POINTS[b][1]-y))[0];(away[code]??=[]).push(coordinates)}}
  fr.geometry.coordinates=home;
  for(const [code,coordinates] of Object.entries(away))feats.push({type:'Feature',id:iso.alpha3ToNumeric(code),properties:{name:code},geometry:{type:'MultiPolygon',coordinates}})}
// Areas the map file draws separately but that are shaded with the UN-recognized state.
const PART_OF={'Somaliland':'SOM','N. Cyprus':'CYP'};
const featFor=code=>code==='XKX'?feats.find(f=>f.properties.name==='Kosovo'):feats.find(f=>f.id&&f.id===iso.alpha3ToNumeric(code));

export function validate(c,errors){
  if(!Array.isArray(c.countries)||!c.countries.length){errors.push('countries is empty');return}
  if(c.countries.length>MAX)errors.push(`${c.countries.length} rows; the page holds ${MAX}. Ask the user which small counts to combine into one "Other countries" row with "onMap": false.`);
  const seen=new Map();
  c.countries.forEach((r,i)=>{const w=`countries[${i}] (${r.country})`;
    if(!Number.isInteger(r.count)||r.count<1)errors.push(`${w}: count must be a whole number of 1 or more. Leave out countries with none.`);
    if(r.onMap===false)return;
    const code=codeFor(r);
    if(!code||!(featFor(code)||POINTS[code]))return errors.push(`${w}: country not recognized. Check the spelling, add a 3-letter ISO "code", or use "onMap": false if it is not a country.`);
    if(seen.has(code))errors.push(`${w}: same country as "${seen.get(code)}". Combine them into one row.`);seen.set(code,r.country)});
  if(c.bins&&(c.bins.length>5||c.bins.some((b,i)=>!Number.isInteger(b)||(i&&b<=c.bins[i-1]))||c.bins[0]>Math.min(...c.countries.map(r=>r.count))))errors.push('bins must be up to 5 rising whole numbers, the first no higher than the smallest count');
}
export const unfinished=c=>c.sampleData?['sampleData is true: replace the sample counts, then set it to false']:[];

// Natural breaks: groups similar counts, so one very busy country does not wash out the rest.
export function breaks(values,k=5){
  const v=[...values].sort((a,b)=>a-b),u=[...new Set(v)];if(u.length<=k)return u;
  const n=u.map(x=>v.filter(y=>y===x).length);
  const cost=(i,j)=>{let s=0,w=0;for(let a=i;a<=j;a++){s+=u[a]*n[a];w+=n[a]}const m=s/w;let t=0;for(let a=i;a<=j;a++)t+=n[a]*(u[a]-m)**2;return t};
  let best=u.map((_,j)=>({c:cost(0,j),s:[0]}));
  for(let g=1;g<k;g++)best=u.map((_,j)=>{let b={c:Infinity};for(let i=g;i<=j;i++){const p=best[i-1],x=p.c+cost(i,j);if(x<b.c)b={c:x,s:[...p.s,i]}}return b});
  return best[u.length-1].s.map(i=>u[i]);
}
const SHADES={1:[4],2:[2,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,4,5]};

// Draws the shaded countries to fit a box. Also used by the placemat.
export function shapes(c,box,tiny=22,dot=4){
  const rows=c.countries.map(r=>({...r,code:r.onMap===false?null:codeFor(r)}));
  const on=rows.filter(r=>r.code),bins=c.bins||breaks((on.length?on:rows).map(r=>r.count)),shade=n=>SHADES[bins.length][Math.max(0,bins.filter(b=>n>=b).length-1)];
  const proj=geoEqualEarth().rotate([-11,0]).fitExtent(box,{type:'FeatureCollection',features:feats}),path=geoPath(proj);
  const hit=new Map(on.map(r=>[featFor(r.code),r]).filter(([f])=>f));
  const land=feats.map(f=>{const r=hit.get(f)||on.find(o=>o.code===PART_OF[f.properties.name]);return `<path class="land ${r?'hit h'+shade(r.count):''}" data-code="${r?r.code:''}" d="${path(f)||''}"/>`}).join('');
  // Anchor each label on the country's largest piece; mark tiny countries with a dot so their shade is visible.
  const places=on.map(r=>{const f=featFor(r.code);let bounds=null,at,area=0;
    if(f){const parts=f.geometry.type==='MultiPolygon'?f.geometry.coordinates.map(x=>({type:'Polygon',coordinates:x})):[f.geometry];
      const big=parts.reduce((a,b)=>path.area(a)>path.area(b)?a:b);at=path.centroid(big);area=path.area(big);bounds=path.bounds(big)}else at=proj(POINTS[r.code]);
    return {code:r.code,name:r.label||r.country,at,area,box:bounds,h:shade(r.count)}}).sort((a,b)=>b.area-a.area);
  const dots=places.filter(p=>p.area<tiny).map(p=>`<circle class="dot h${p.h}" cx="${p.at[0].toFixed(1)}" cy="${p.at[1].toFixed(1)}" r="${dot}"/>`).join('');
  return {rows,on,bins,shade,land,places,dots,used:SHADES[bins.length]};
}

export function html(c,variant,{reportName,pages,letter}){
  const {rows,on,bins,shade,land,places,dots}=letter?shapes(c,[[18,118],[552,452]],9,3):shapes(c,[[14,168],[972,706]]);
  // The smaller map names only the busiest countries; the list below it has them all.
  const busiest=letter?[...on].sort((a,b)=>b.count-a.count).slice(0,15).map(r=>r.code):on.map(r=>r.code);
  const order=c.listOrder==='count'?(a,b)=>b.count-a.count||a.country.localeCompare(b.country):(a,b)=>a.country.localeCompare(b.country);
  const list=[...rows].sort((a,b)=>(a.code?0:1)-(b.code?0:1)||order(a,b)).map(r=>`<li><b class="${r.code?'h'+shade(r.count):'off'}">${r.count.toLocaleString('en-US')}</b><span>${esc(r.country)}</span></li>`).join('');
  const total=rows.reduce((a,r)=>a+r.count,0),unit=total===1?c.unit.one:c.unit.many;
  const legend=bins.map((b,i)=>{const hi=i<bins.length-1?bins[i+1]-1:Math.max(b,...on.map(r=>r.count));return `<li><i class="h${SHADES[bins.length][i]}"></i>${b===hi?b.toLocaleString('en-US'):`${b.toLocaleString('en-US')}–${hi.toLocaleString('en-US')}`}</li>`}).join('');
  return `<main class="${letter?'page wide':'spread'} map-spread"><svg class="world" viewBox="0 0 ${letter?792:W} ${letter?612:H}" role="img" aria-label="World map shaded by number of ${esc(c.unit.many)}">${land}${dots}<g id="labels" data-names="${busiest}" data-limits="${letter?'560,112,9,3':'984,172,22,4'}" data-places="${esc(JSON.stringify(places))}"></g></svg>
<header class="head"><h1>${esc(c.title)}</h1><p class="total">${c.showTotal===false?'':`${total.toLocaleString('en-US')} ${esc(unit)} in `}${on.length} ${on.length===1?'country':'countries'}${c.summary?'. '+esc(c.summary):''}</p></header>
<div class="legend"><p>${esc(c.legendTitle)}</p><ul><li><i class="none"></i>None</li>${legend}</ul></div>
${c.sampleData?'<p class="sample">SAMPLE DATA</p>':''}${letter&&on.length>15?'<p class="named">The 15 most-mentioned countries are named on the map.</p>':''}${c.note?`<p class="mapnote">${esc(c.note)}</p>`:''}
<aside class="side ${rows.length<=26?'short':rows.length>50?'many':''}"><ul>${list}</ul></aside>
${letter?`<p class="foot ${pages[0]%2?'no':'l'}">${pages[0]}</p><p class="foot name ${pages[0]%2?'l':'no'}">${esc(reportName)}</p>`:`<p class="foot l">${pages[0]}</p><p class="foot name">${esc(reportName)}</p><p class="foot no">${pages[1]}</p>`}</main>`;
}

// Runs in the browser: places labels without overlaps, spaces the list, reports problems.
export function layout(){
  const out=[],notes=[],NS='http://www.w3.org/2000/svg',g=document.querySelector('#labels'),used=[];
  const places=JSON.parse(g.dataset.places),names=g.dataset.names.split(','),[maxX,minY,small,dotR]=g.dataset.limits.split(',').map(Number);
  const tiny=places.filter(p=>p.area<small).map(p=>({x:p.at[0]-dotR,y:p.at[1]-dotR,r:p.at[0]+dotR,b:p.at[1]+dotR,n:p.name}));
  const svg=document.querySelector('svg.world'),land=[...svg.querySelectorAll('.land')].map(el=>({el,box:el.getBBox(),hit:el.classList.contains('hit'),code:el.dataset.code}));
  const under=(x,y)=>land.find(l=>x>=l.box.x&&x<=l.box.x+l.box.width&&y>=l.box.y&&y<=l.box.y+l.box.height&&l.el.isPointInFill(new DOMPoint(x,y)));
  const samples=q=>[0,.25,.5,.75,1].flatMap(f=>[q.y,q.b].map(y=>[q.x+(q.r-q.x)*f,y]));
  const free=(q,name)=>q.x>4&&q.r<maxX&&q.y>minY&&!used.some(u=>q.x<u.r+1.5&&q.r>u.x-1.5&&q.y<u.b+.5&&q.b>u.y-.5)&&!tiny.some(u=>u.n!==name&&q.x<u.r+1&&q.r>u.x-1&&q.y<u.b&&q.b>u.y);
  const draw=(p,cls)=>{const t=document.createElementNS(NS,'text');t.setAttribute('class','lbl '+cls);t.textContent=p.name;g.append(t);return t};
  const place=(t,q)=>{used.push(q);t.setAttribute('x',q.cx);t.setAttribute('y',q.cy)},rect=(cx,cy,w,h=7)=>({cx,cy,x:cx-w/2,r:cx+w/2,y:cy-h/2,b:cy+h/2});
  const later=[];
  // First: names that fit wholly inside their own country.
  for(const p of places.filter(p=>names.includes(p.code))){
    const t=draw(p,p.h>=3?'inv':'in'),w=t.getBBox().width,own=land.find(l=>l.code===p.code);let best=null;
    if(own&&p.area>w*7)for(let i=0;i<=24;i++)for(let j=0;j<=24;j++){
      const cx=p.box[0][0]+(p.box[1][0]-p.box[0][0])*i/24,cy=p.box[0][1]+(p.box[1][1]-p.box[0][1])*j/24,q=rect(cx,cy,w+2),d=Math.hypot(cx-p.at[0],(cy-p.at[1])*1.5);
      if((!best||d<best.d)&&free(q,p.name)&&samples(q).every(([x,y])=>own.el.isPointInFill(new DOMPoint(x,y))))best={q,d}}
    if(best)place(t,best.q);else{t.remove();later.push(p)}
  }
  // Then: the rest in the clearest nearby space, with a pointer line when not right beside the country.
  for(const p of later){
    const t=draw(p,'out'),w=t.getBBox().width;let best=null;
    for(let dist=6;dist<=78;dist+=4)for(let k=0;k<24;k++){
      const a=k*Math.PI/12,ex=p.at[0]+Math.cos(a)*dist,ey=p.at[1]+Math.sin(a)*dist,q=rect(ex+Math.cos(a)*w/2,ey+Math.sin(a)*3.5,w);
      if(!free(q,p.name))continue;
      const hits=samples(q).map(([x,y])=>under(x,y)),cost=dist*.45+hits.reduce((n,l)=>n+(!l?0:l.code===p.code?1.5:l.hit?9:.8),0)+Math.abs(Math.sin(a))*2+(dist>8?[.3,.5,.7,.9].reduce((n,f)=>{const x=p.at[0]+(ex-p.at[0])*f,y=p.at[1]+(ey-p.at[1])*f,l=under(x,y);return n+(l&&l.hit&&l.code!==p.code?3:0)+([...used,...tiny.filter(u=>u.n!==p.name)].some(u=>x>u.x-1&&x<u.r+1&&y>u.y-1&&y<u.b+1)?9:0)},0):0);
      if(!best||cost<best.cost)best={q,cost,ex,ey,dist}}
    if(!best){t.remove();notes.push(p.name);continue}
    place(t,best.q);
    if(best.dist>8)for(const c of ['lead halo','lead']){const l=document.createElementNS(NS,'line');l.setAttribute('class',c);l.setAttribute('x1',p.at[0]);l.setAttribute('y1',p.at[1]);l.setAttribute('x2',best.ex);l.setAttribute('y2',best.ey);svg.insertBefore(l,svg.querySelector('.dot')||g)}
  }
  const ul=document.querySelector('.side ul'),fitsIn=()=>ul.scrollWidth<=ul.clientWidth+1&&ul.scrollHeight<=ul.clientHeight+1;
  let gap=12;for(;gap>=1;gap-=.5){ul.style.setProperty('--gap',gap+'pt');if(fitsIn())break}
  if(!fitsIn())out.push('Country list does not fit');
  const r=s=>document.querySelector(s).getBoundingClientRect();
  if(r('.head').bottom>(document.querySelector('.wide')?122:172)*96/72)out.push('Title or summary too long');
  const n=document.querySelector('.mapnote');if(n&&n.getBoundingClientRect().height>50)out.push('Note too long');
  return {errors:out,notes:notes.length?[`No room for these map labels (still in the list): ${notes.join(', ')}`]:[]};
}
