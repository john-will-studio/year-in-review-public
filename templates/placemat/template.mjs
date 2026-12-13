// The whole year on one 17 x 11 in sheet, or one landscape letter page. Everything but the title, summary and choice of metrics comes from the shared files.
import {esc} from '../shared/esc.mjs';import {metric,checkMetrics} from '../shared/metrics.mjs';import {activity,checkActivity} from '../shared/activity.mjs';import {shapes,validate as checkMap} from '../map/template.mjs';
export const letter=true,size='spread',allVariants=['placemat'],variants=()=>['placemat'],uses=['metrics','activity','operations','map','contents'];
export function validate(c,errors,{data,final,year,exists}){
  const logo=data('contents').logo?.image;if(logo&&!exists(logo))errors.push(`image not found: ${logo}`);
  if(!(c.words?.length>=3&&c.words.length<=8))errors.push('words needs 3 to 8 words or short phrases');
  if(c.pillars?.length!==4)return errors.push('pillars must have 4 entries');
  for(const p of c.pillars)if(!(p.supporting?.length<=6))errors.push(`${p.title}: supporting can list up to 6 metrics`);
  checkMetrics(c.pillars.flatMap(p=>[p.hero,...p.supporting]),data,errors,final);checkActivity(data,year,errors);checkMap(data('map'),errors);
}
export const unfinished=()=>[];
export function html(c,v,{data,year,letter,img}){
  const brand=data('contents'),logo=brand.logo?.image; // the same logo as the front page
  // On letter paper the operation names use two columns when any is long, and the chart takes the height that is left.
  const all=data('operations').operations,cols=all.some(o=>o.name.length>34)?2:3,h=252-Math.ceil(all.length/cols)*9.6;
  const a=activity(data,year,letter?{w:460,h,fs:7,r:5}:{w:690,h:300,fs:7,r:5.6}),m=data('map'),g=letter?shapes(m,[[2,2],[398,206]],7,3):shapes(m,[[2,2],[398,206]],4,2.2),top=[...g.on].sort((p,q)=>q.count-p.count).slice(0,10);
  const run=n=>Array(n).fill(c.words).flat().map(w=>`<span>${esc(w)}</span>`).join('<i></i>')+'<i></i>';
  const card=p=>{const h=metric(p.hero,data);return `<section class="card"><h2>${esc(p.title)}</h2><div class="big"><b>${esc(h.text)}</b><p>${esc(h.label)}</p></div><ul>${p.supporting.map(i=>metric(i,data)).map(x=>`<li><b>${esc(x.text)}</b><span>${esc(x.label)}${x.suggested?' <em>SUGGESTED</em>':''}</span></li>`).join('')}</ul></section>`};
  return `<main class="${letter?'page wide':'spread'} placemat"><div class="edge t">${run(letter?1:2)}</div><div class="edge r">${run(1)}</div><div class="edge b">${run(letter?1:2)}</div><div class="edge l">${run(1)}</div>
<div class="in"><header${logo?' class="branded"':''}><h1>${esc(c.title)}<small>${esc(c.subtitle).replaceAll('{year}',year)}</small></h1><p>${esc(c.summary)}</p>${logo?`<img src="${img(logo)}" alt="${esc(brand.organization)}">`:''}</header>
<section class="act"><h2>${esc(c.chartTitle)}</h2>${a.legend}${a.svg}<ol${letter?` style="grid-template-columns:repeat(${cols},1fr)"`:''}>${a.ops.map(o=>`<li><b>${o.n}</b><span>${esc(o.name)}</span></li>`).join('')}</ol></section>
<section class="geo"><h2>${esc(m.title)}</h2><svg viewBox="0 0 400 208">${g.land}${g.dots}</svg><div class="scale"><span>Fewer</span>${g.used.map(h=>`<i class="h${h}"></i>`).join('')}<span>More ${esc(m.unit.many)}</span></div><p>Mentioned most</p><ol>${top.map(r=>`<li><b>${r.count.toLocaleString('en-US')}</b>${esc(r.label||r.country)}</li>`).join('')}</ol></section>
<div class="cards">${c.pillars.map(card).join('')}</div></div>
${uses.some(u=>data(u).sampleData)?'<p class="sample">SAMPLE DATA</p>':''}</main>`}
export function layout(){const errors=[],$=s=>[...document.querySelectorAll(s)],r=e=>e.getBoundingClientRect();
  // With a logo there is less room, so a long title gets smaller until the summary fits.
  const head=document.querySelector('header.branded'),big=head?.querySelector('h1');if(big)for(let pt=parseFloat(getComputedStyle(big).fontSize)*.75,min=pt*.68;pt>=min&&(head.scrollHeight>head.clientHeight+1||head.scrollWidth>head.clientWidth+1);pt--)big.style.fontSize=pt+'pt';
  for(const e of $('.edge'))if(e.scrollWidth>e.clientWidth+1)errors.push('Edge words too long');
  for(const s of ['header','.act','.geo','.card'])for(const e of $(s))if(e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1)errors.push(`Does not fit: ${e.innerText.trim().slice(0,40).replace(/\n/g,' ')}`);
  for(const e of $('.act li span'))if(e.scrollWidth>e.clientWidth+1)errors.push('Operation name too long for the placemat: '+e.innerText);
  return {errors,notes:[]}}
