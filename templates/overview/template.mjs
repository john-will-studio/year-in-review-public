// "Overview of operations": content/overview.json in, one page of ranked bar charts out.
import {esc} from '../shared/esc.mjs';
export const size='page',allVariants=['overview'],variants=()=>['overview'];
const ICONS={
  globe:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c5 5 5 11 0 16M12 4c-5 5-5 11 0 16"/>',
  pin:'<path d="M12 20c-4-5-6-7.5-6-10.5a6 6 0 0 1 12 0C18 12.5 16 15 12 20z"/><circle cx="12" cy="9.5" r="2"/>',
  layers:'<path d="M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4"/>',
  people:'<circle cx="9" cy="8.5" r="3"/><path d="M3.5 18c0-7 11-7 11 0M15 6a3 3 0 0 1 0 5.5M17 13.5c2.5.5 3.5 2 3.5 4.5"/>',
  chart:'<path d="M5 19V11M10 19V5M15 19v-6M20 19V8"/>'};
const rich=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
const charts=c=>[...(c.left?.charts||[]),...(c.right||[])];
const sum=a=>a.reduce((n,r)=>n+r.value,0);

export function validate(c,errors,{final,exists}){
  if(!c.title)errors.push('title is missing');
  const L=c.left?.charts?.length||0,R=c.right?.length||0;
  if(L<1||L>3)errors.push('left.charts must have 1 to 3 charts');if(R<1||R>2)errors.push('right must have 1 or 2 charts');
  for(const i of [c.left?.icon,...(c.right||[]).map(x=>x.icon)])if(!ICONS[i])errors.push(`icon "${i}" must be one of: ${Object.keys(ICONS).join(', ')}`);
  charts(c).forEach((x,i)=>{const max=i<L?10:6,seen=new Set();
    if(!x.rows?.length||x.rows.length>max)return errors.push(`${x.title}: needs 1 to ${max} rows`);
    for(const r of x.rows){if(typeof r.value!=='number'||!Number.isFinite(r.value)||r.value<=0)errors.push(`${x.title} / ${r.name}: value must be a number above 0, with no commas or symbols`);
      if(seen.has(r.name))errors.push(`${x.title}: "${r.name}" is listed twice`);seen.add(r.name)}
    if(x.note?.includes('{share}')&&!(x.overallTotal>=sum(x.rows)*.9999))errors.push(`${x.title}: {share} needs overallTotal, at least as large as the rows added together`)});
  const p=c.photo;if(p?.image&&!exists(p.image))errors.push(`image not found: ${p.image}`);if(final&&p&&!p.image)errors.push('photo missing. Add one, or delete "photo"');
}
export const unfinished=c=>c.sampleData?['sampleData is true: replace the sample numbers, then set it to false']:[];

// Axis that ends on a round number.
function axis(max){for(let p=1;;p*=10)for(const s of [1,2,5]){const step=s*p,n=Math.ceil(max/step);if(n<=4)return Array.from({length:n+1},(_,i)=>i*step)}}

export function html(c,variant,{img,year,reportName,pages:[no]}){
  const notes=[],fmt=(x,n)=>(x.prefix||'')+n.toLocaleString('en-US',{minimumFractionDigits:x.decimals||0,maximumFractionDigits:x.decimals||0})+(x.suffix||'');
  const mark=x=>x.footnote?`<sup>${notes.push(x.footnote)}</sup>`:'';
  const banner=(x,cls,m='')=>`<div class="banner ${cls}"><span class="ic"><svg viewBox="0 0 24 24">${ICONS[x.icon]}</svg></span><h2>${esc(x.title)}${m}</h2></div>`;
  const ranked=x=>{const rows=[...x.rows].sort((a,b)=>b.value-a.value),t=sum(rows);
    const note=x.note&&rich(x.note).replaceAll('{count}',rows.length).replaceAll('{total}',fmt(x,t)).replaceAll('{share}',(t/x.overallTotal*100).toFixed(1)+'%').replaceAll('{year}',year);
    return `<section class="chart"><h3>${esc(x.title)}${mark(x)}</h3><ul>${rows.map(r=>`<li><span class="track"><i style="width:${(r.value/rows[0].value*100).toFixed(2)}%"></i><em>${esc(r.name)}</em></span><b>${fmt(x,r.value)}</b></li>`).join('')}</ul>${note?`<p class="note">${note}</p>`:''}</section>`};
  const share=(x,i)=>{const rows=x.keepOrder?x.rows:[...x.rows].sort((a,b)=>b.value-a.value),t=sum(rows),ticks=axis(Math.max(...rows.map(r=>r.value))),top=ticks.at(-1);
    return `<section class="share">${banner(x,i?'':'dark',mark(x))}<ul>${rows.map(r=>`<li><em>${esc(r.name)}</em><span class="plot"><i style="width:${(r.value/top*100).toFixed(2)}%"></i><b>${(r.value/t*100).toFixed(1)}%</b></span></li>`).join('')}</ul><div class="axis">${ticks.map(n=>`<span style="left:${n/top*100}%">${n.toLocaleString('en-US')}</span>`).join('')}</div><p class="unit">${esc(x.unit)}</p></section>`};
  const p=c.photo,left=c.left.charts.map(ranked).join(''),right=c.right.map(share).join('');
  return `<main class="page overview"><h1>${esc(c.title)}</h1>
<div class="cols"><div class="l">${banner(c.left,'')}${left}</div>
<div class="r">${p?`<figure>${p.image?`<img src="${img(p.image)}" alt="${esc(p.alt)}" style="object-position:${esc(p.focus||'50% 50%')}">`:'<div class="ph">Photo</div>'}<figcaption><b>${esc(p.caption)}</b>${p.credit?` <i>© ${esc(p.credit)}</i>`:''}</figcaption></figure>`:''}${right}</div></div>
${notes.length?`<div class="notes">${notes.map((n,i)=>`<p><sup>${i+1}</sup> ${rich(n)}</p>`).join('')}</div>`:''}
${c.sampleData?'<p class="sample">SAMPLE DATA</p>':''}
<p class="foot ${no%2?'in':'out'} name">${esc(reportName)}</p><p class="foot ${no%2?'out':'in'}">${no}</p></main>`;
}

// Runs in the browser: reports text that does not fit.
export function layout(){
  const errors=[],$=s=>[...document.querySelectorAll(s)],r=e=>e.getBoundingClientRect(),q=s=>document.querySelector(s);
  if(r(q('h1')).height>75)errors.push('Title too long: it must fit on one line');
  const floor=q('.notes')?r(q('.notes')).top:r(q('.foot')).top;
  for(const [s,n] of [['.l','Left'],['.r','Right']])if(r(q(s).lastElementChild).bottom>floor-6)errors.push(n+' column too tall: use fewer rows or a shorter note');
  for(const e of $('.banner h2'))if(e.scrollWidth>e.clientWidth+1||r(e).right>r(e.closest('.l,.r')).right)errors.push('Heading too long: '+e.innerText);
  for(const e of $('.chart li')){const a=document.createRange();a.selectNodeContents(e.querySelector('em'));if(r(a).right>r(e.querySelector('b')).left-3)errors.push('Name too long: '+e.querySelector('em').innerText)}
  for(const e of $('.share li'))if(r(e.querySelector('em')).height>25||e.querySelector('em').scrollWidth>e.querySelector('em').clientWidth+1)errors.push('Name too long: '+e.querySelector('em').innerText);
  for(const e of $('img'))if(!e.naturalWidth)errors.push('Photo could not be read: '+e.alt);
  return {errors,notes:[]};
}
