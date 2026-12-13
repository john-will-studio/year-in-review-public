// "Our Year in Operations": content/operations.json in, one spread out. No wording or photos in this file.
import {esc} from '../shared/esc.mjs';
const MAX=18; // what fits on the page
const PHOTOS=6;
export const allVariants=['operations'],variants=()=>['operations'];
const day=d=>new Date(d+'T12:00:00Z'),real=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(day(d))&&day(d).toISOString().slice(0,10)===d;
const icon='<svg viewBox="0 0 48 36" fill="none" stroke="#fff" stroke-width="2"><rect x="1" y="1" width="46" height="34" rx="2"/><circle cx="14" cy="11" r="4"/><path d="M2 31l13-12 8 7 10-13 14 16"/></svg>';

export function validate(c,errors,{final,year,exists}){
  if(!c.operations?.length)return errors.push('operations is empty');
  if(c.operations.length>MAX)errors.push(`${c.operations.length} operations; the page holds ${MAX}. Ask the user which to list, or group related ones.`);
  const ranks=new Set();
  c.operations.forEach((o,i)=>{const w=`operations[${i}] (${o.name})`,e=o.endDate,start=real(o.date);
    if(!start)errors.push(`${w}: date must be a real YYYY-MM-DD date`);
    if(e&&e!=='ongoing'&&!real(e))errors.push(`${w}: endDate must be a real YYYY-MM-DD date or "ongoing"`);
    else if(start&&e&&e!=='ongoing'&&e<o.date)errors.push(`${w}: endDate is before date`);
    else if(start&&(o.date>`${year}-12-31`||(e?e!=='ongoing'&&e<`${year}-01-01`:o.date<`${year}-01-01`)))errors.push(`${w}: not active in ${year}`);
    if(!e)errors.push(`${w}: needs endDate: a date, "ongoing", or the same day as date for a one-day operation`);
    const h=o.highlight;if(!h)return;
    if(!Number.isInteger(h.rank)||ranks.has(h.rank))errors.push(`${w}: highlight.rank must be a unique whole number`);ranks.add(h.rank);
    if(h.image&&!exists(h.image))errors.push(`${w}: image not found: ${h.image}`)});
  if(errors.length)return;
  const pics=c.operations.filter(o=>o.highlight).length;if(pics<PHOTOS)return errors.push(`needs ${PHOTOS} operations with a highlight; found ${pics}`);
  if(final)pick(c).photos.filter(o=>!o.highlight.image).forEach(o=>errors.push(`${o.name}: photo missing`));
}
export const unfinished=()=>[];

// Sort by date, number, and choose the highest-ranked photos.
function pick(c){
  const ops=[...c.operations].sort((a,b)=>a.date.localeCompare(b.date)).map((o,i)=>({...o,n:i+1}));
  return {ops,photos:ops.filter(o=>o.highlight).sort((a,b)=>a.highlight.rank-b.highlight.rank).slice(0,PHOTOS)};
}

export function html(c,variant,{img,year,reportName,pages}){
  const {ops,photos}=pick(c),shown=new Set(photos.map(o=>o.n)),dense=ops.length>14,[a,b]=pages;
  const fmt=d=>day(d).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC',...(+d.slice(0,4)!==year&&{year:'numeric'})});
  const one=o=>o.endDate===o.date,live=o=>o.endDate==='ongoing';
  const span=o=>one(o)?fmt(o.date):live(o)?`Since ${fmt(o.date)} · Ongoing`:`${fmt(o.date)} – ${fmt(o.endDate)}`;
  const dates=o=>one(o)?`<span>${fmt(o.date)}</span>`:`<span>${fmt(o.date)} –</span> ${live(o)?'<span class="live">Ongoing</span>':`<span>${fmt(o.endDate)}</span>`}`;
  // Calendar chart, to scale: 1 day is the same width everywhere. Positions are percentages of the year.
  const y0=Date.UTC(year,0,1),y1=Date.UTC(year+1,0,1),pos=t=>(t-y0)/(y1-y0)*100,starts=[...Array(13)].map((_,m)=>pos(Date.UTC(year,m,1)));
  const bar=o=>{const from=Date.parse(o.date),to=live(o)?y1:Date.parse(o.endDate)+864e5; // the end day counts in full
    const a=Math.max(0,pos(from)),b=Math.min(100,pos(to)),before=from<y0,after=live(o)||to>y1;
    // Under about a week a bar is too thin to see, so a dot marks the middle of the dates instead.
    if(b-a<1.9&&!before&&!after)return `<span class="track"><i class="dot" style="left:${((a+b)/2).toFixed(3)}%"></i></span>`;
    return `<span class="track"><i class="${before?'before ':''}${after?'after':''}" style="left:${a.toFixed(3)}%;width:${(b-a).toFixed(3)}%"></i></span>`};
  const row=o=>`<li class="op ${shown.has(o.n)?'hi':''}"><span class="n">${o.n}</span><span class="d">${dates(o)}</span><div class="x"><p class="t">${esc(o.name)}<span class="loc"> · ${esc(o.location)}</span></p><p class="s">${esc(o.summary)}</p></div>${bar(o)}</li>`;
  const list=`<section class="page list"><h1>${esc(c.left.title)}</h1><p class="intro">${esc(c.left.intro)}</p><ol class="ops timeline ends bars ${dense?'dense':''}"><li class="months" aria-hidden="true">${[...'JFMAMJJASOND'].map((m,i)=>`<b style="left:${((starts[i]+starts[i+1])/2).toFixed(3)}%">${m}</b>`).join('')}<span class="grid">${starts.map((x,i)=>`<i class="${i%3?'':'q'}" style="left:${x.toFixed(3)}%"></i>`).join('')}</span></li>${ops.map(row).join('')}</ol>${c.left.footnote?`<p class="footnote">${esc(c.left.footnote)}</p>`:''}<p class="foot no">${a}</p></section>`;
  const tile=o=>{const h=o.highlight;return `<figure class="tile">${h.image?`<img src="${img(h.image)}" alt="${esc(h.alt)}" style="object-position:${esc(h.focus||'50% 50%')}">`:`<div class="ph">${icon}</div>`}<div class="txt"><p class="tt">${esc(h.title)}</p><p class="dt">${span(o)}</p></div><p class="r">${esc(h.result)}</p><span class="num">${o.n}</span></figure>`};
  const grid=`<section class="page right"><h1>${esc(c.right.title)}</h1><div class="tiles six">${[...photos].sort((a,b)=>a.n-b.n).map(o=>tile(o)).join('')}</div><p class="foot name">${esc(reportName)}</p><p class="foot no">${b}</p></section>`;
  return `<main class="spread">${list}${grid}</main>`;
}

// Runs in the browser on the spread: positions the list and reports text that does not fit.
export function layout(){
  const out=[],$=s=>[...document.querySelectorAll(s)],r=e=>e.getBoundingClientRect();
  for(const p of $('.page.list')){const top=p.querySelector('.intro')||p.querySelector('h1'),ops=p.querySelector('.ops'),f=p.querySelector('.footnote');
    ops.style.top=r(top).bottom+(ops.classList.contains('bars')?30:18)+'px';
    const g=p.querySelector('.grid');if(g)g.style.height=r(ops.lastElementChild).bottom-r(g).top+'px';
    if(f&&r(f).top<r(ops).bottom)out.push('Footnote too long')}
  for(const e of $('.op')){const name=e.querySelector('.t').innerText.slice(0,60);
    if(r(e.querySelector('.x')).height>r(e).height+.5||r(e.querySelector('.d')).height>r(e).height+.5)out.push('List text too long: '+name);
    if(e.querySelector('.d').scrollWidth>e.querySelector('.d').clientWidth+1)out.push('Dates do not fit: '+name)}
  for(const e of $('.tile')){const t=r(e.querySelector('.txt')),n=r(e.querySelector('.num')),a=r(e.querySelector('.r')),b=r(e);if(t.bottom>n.top+8||a.top<t.bottom+4||a.left<n.right)out.push('Photo text too long: '+e.querySelector('.tt').innerText.slice(0,60))}
  for(const e of $('img'))if(!e.naturalWidth)out.push('Photo could not be read: '+e.alt);
  const h=document.querySelector('.right h1');if(h&&r(h).bottom>r(document.querySelector('.tiles')).top)out.push('Right title too long');
  return {errors:out,notes:[]};
}
