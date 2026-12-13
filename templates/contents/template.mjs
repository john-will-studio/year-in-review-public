// Front page with the contents on it: content/contents.json in, one page out. Page numbers come from content/report.json.
import {esc} from '../shared/esc.mjs';
export const size='page',allVariants=['cover','plain','words'],variants=c=>[c.layout];
const MAX=26; // rows that fit
const flat=c=>c.entries.flatMap(e=>[e,...(e.items||[]).map(x=>({...x,sub:true}))]);

export function validate(c,errors,{variant,final,exists,pageOf,self}){
  if(!allVariants.includes(variant))return errors.push(`layout must be one of: ${allVariants.join(', ')}`);
  if(variant==='words'&&!(c.words?.length>=3&&c.words.length<=10&&c.words.every(w=>typeof w==='string'&&w.trim()&&w.length<=22)))errors.push('layout "words" needs 3 to 10 words or short phrases, each up to 22 characters');
  if(!c.title)errors.push('title is missing');
  if(!c.entries?.length)return errors.push('entries is empty');
  const rows=flat(c);
  if(rows.length>MAX)errors.push(`${rows.length} rows; the page holds ${MAX}. Ask the user which to leave out.`);
  for(const r of rows){
    if(!r.title)errors.push('An entry has no title');
    if(r.page!==undefined&&!(r.page in pageOf))errors.push(`"${r.title}": no page called "${r.page}" in content/report.json. Use one of: ${Object.keys(pageOf).join(', ')}`);
    if(r.pageNumber!==undefined&&!Number.isInteger(r.pageNumber))errors.push(`"${r.title}": pageNumber must be a whole number`);
    if(r.page===undefined&&r.pageNumber===undefined&&!r.items?.length)errors.push(`"${r.title}": needs "page", or "pageNumber" for a page made elsewhere`)}
  if(c.logo?.image&&!exists(c.logo.image))errors.push(`image not found: ${c.logo.image}`);
  if(final)for(const n of Object.keys(pageOf))if(n!==self&&!rows.some(r=>r.page===n))errors.push(`"${n}" is in the report but not in the contents. Add an entry for it.`);
}
export const unfinished=()=>[];

export function html(c,variant,{img,year,reportName,pages:[no],pageOf}){
  const num=r=>r.page!==undefined?pageOf[r.page]:r.pageNumber??'';
  if(variant==='cover'){const rows=flat(c),n=Math.ceil(rows.length/2);
    return `<main class="page contents cover"><div class="brand">${c.logo?.image?`<img src="${img(c.logo.image)}" alt="${esc(c.organization)}">`:`<span>${esc(c.organization)}</span>`}</div>
<div class="panel"><div class="yr" aria-hidden="true">${year}</div><div class="name"><h1>${esc(c.title)}</h1><p class="sub">${esc(c.subtitle).replaceAll('{year}',year)}</p></div></div>
<ol class="${n>8?'tight':''}" style="grid-template-rows:repeat(${n},${Math.min(44,234/n)}pt)">${rows.map(r=>`<li class="${r.sub?'in':''}"><span>${esc(r.title)}</span><b>${num(r)}</b></li>`).join('')}</ol>
<p class="base">${esc(reportName)}</p></main>`}
  return `<main class="page contents ${variant}">${variant==='words'?`<svg class="cloud" viewBox="0 0 612 792" aria-hidden="true" data-words="${esc(JSON.stringify(c.words))}"></svg>`:''}<div class="bar">${c.logo?.image?`<img src="${img(c.logo.image)}" alt="${esc(c.organization)}">`:`<span>${esc(c.organization)}</span>`}</div>
<h1>${esc(c.title)}</h1><p class="sub">${esc(c.subtitle).replaceAll('{year}',year)}</p>
<ol>${flat(c).map(r=>`<li class="${r.sub?'in':''}"><span>${esc(r.title)}</span><b>${num(r)}</b></li>`).join('')}</ol>
<p class="base">${esc(reportName)}<i>|</i>${no}</p></main>`;
}

// Runs in the browser: uses the largest title that fits on one line, and reports what does not fit.
export function layout(){
  const errors=[],h=document.querySelector('h1'),cover=document.querySelector('.cover'),fit=(from,to)=>{for(let pt=from;pt>=to;pt--){h.style.fontSize=pt+'pt';if(h.scrollWidth<=h.clientWidth+1&&h.getBoundingClientRect().height<pt*3.2)return true}return false};
  // The front page uses two lines when a long title would be small on one.
  let ok=cover?fit(56,44):fit(66,34);if(cover&&!ok){h.classList.add('two');ok=fit(50,30)}
  const brand=document.querySelector('.brand span');if(brand&&brand.scrollWidth>brand.clientWidth+1)errors.push('Organization name too long for the front page');
  if(!ok)errors.push('Title too long: keep it to about 25 characters');
  for(const e of document.querySelectorAll('li span'))if(e.scrollWidth>e.clientWidth+1)errors.push('Entry too long: '+e.innerText);
  // Scatter the words: strong color in open space, pale behind the text. Same content always gives the same pattern.
  const svg=document.querySelector('.cloud');
  if(svg){
    const words=JSON.parse(svg.dataset.words).map(w=>w.toUpperCase()),k=612/svg.getBoundingClientRect().width,used=[];
    let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296};
    const keep=[...document.querySelectorAll('.bar,h1,.sub,li,.base')].map(e=>{const r=e.getBoundingClientRect();return {x:r.left*k-5,y:r.top*k-4,r:r.right*k+5,b:r.bottom*k+4}});
    const s=keep[2];s.r=560;s.b=document.querySelector('ol').getBoundingClientRect().top*k; // keep the space under the subtitle calm
    const hit=(a,list,g)=>list.some(u=>a.x<u.r+g&&a.r>u.x-g&&a.y<u.b+g&&a.b>u.y-g);
    const ctx=document.createElement('canvas').getContext('2d'),wide=words.map(w=>{ctx.font='700 100px Montserrat';return ctx.measureText(w).width/100});
    let n=0;
    const put=(size,tries,cls,open)=>{const w=n%words.length,len=wide[w]*size,cap=size*.7;
      for(let t=0;t<tries;t++){const up=rnd()<.3,bw=up?cap:len,bh=up?len:cap,bleed=open?0:.25;
        const x=-bw*bleed+rnd()*(612-bw*(1-2*bleed)),y=-bh*bleed+rnd()*(792-bh*(1-2*bleed)),q={x,y,r:x+bw,b:y+bh,w};
        if(open&&(x<14||y<14||q.r>598||q.b>778))continue;
        if(hit(q,used,size*.1+1.5)||(open&&hit(q,keep,0))||used.some(u=>u.w===w&&Math.hypot(u.x+u.r-x-q.r,u.y+u.b-y-q.b)/2<70))continue;
        const e=document.createElementNS('http://www.w3.org/2000/svg','text');e.textContent=words[w];e.setAttribute('font-size',size);
        e.setAttribute('class',hit(q,keep,0)?'pale':cls);e.setAttribute('transform',up?`translate(${q.r} ${q.b}) rotate(-90)`:`translate(${x} ${q.b})`);svg.append(e);used.push(q);n++;return true}
      n++;return false};
    const C=['c1','c2','c3','c4'];let i=0;
    for(const s of [44,38,38,32,32,28,28,24,24,24,20,20,20,20])put(s,900,C[i++%4],true);
    for(const s of [52,46,40,36,32,30,28,26,24,22,20,18])for(let j=0;j<5;j++)put(s,300,C[i++%4],false);
    for(const s of [16,14,12,10,9,8,7])for(let j=0;j<(s>10?24:44);j++)put(s,300,C[i++%4],false);
  }
  const i=document.querySelector('img');if(i&&!i.naturalWidth)errors.push('Logo could not be read');
  return {errors,notes:[]};
}
