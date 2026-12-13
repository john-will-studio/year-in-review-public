// "Finances and staff": content/finances.json in, one page of this-year / last-year tables and a donut out.
import {esc} from '../shared/esc.mjs';
export const size='page',allVariants=['finances'],variants=()=>['finances'];
const COLORS=['#0f55a8','#86b6e6','#08305f','#5592d3','#c3d7ee'];
const rich=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
const items=p=>p.groups.flatMap(g=>g.rows);
const add=rows=>[0,1].map(i=>+rows.reduce((n,r)=>n+r.values[i],0).toFixed(6));
// A published total can differ slightly from its rounded parts. "reported" prints the published figure.
const figure=(line,rows)=>line?.reported||add(rows);

export function validate(c,errors){
  if(!c.tables?.length||c.tables.length>2)return errors.push('tables must have 1 or 2 tables');
  for(const t of c.tables){const half=.5/10**(t.decimals||0);
    const check=(line,rows)=>{if(!line?.reported)return;const s=add(rows);if(line.reported.length!==2)return errors.push(`${t.title} / ${line.name}: reported must be [this year, last year]`);
      line.reported.forEach((v,i)=>{if(!(Math.abs(v-s[i])<=half*(rows.length+1)+1e-6))errors.push(`${t.title} / ${line.name}: reported ${v} but the rows add up to ${s[i]}. That is more than rounding; check the numbers.`)})};
    const before=errors.length;
    for(const p of t.parts){if(!p.total?.name||!p.groups?.length)return errors.push(`${t.title}: each part needs groups and a total name`);
      for(const r of items(p))if(r.values?.length!==2||!r.values.every(v=>Number.isFinite(v)))errors.push(`${t.title} / ${r.name}: values must be [this year, last year] as plain numbers. Use 0 only if the figure really is zero.`)}
    if(errors.length>before)continue;
    for(const p of t.parts){p.groups.forEach(g=>check(g.subtotal,g.rows));check(p.total,items(p));if(figure(p.total,items(p)).some(v=>v<=0))errors.push(`${t.title} / ${p.total.name}: total must be above 0`)}
    if(t.mustBalance){const all=t.parts.map(p=>figure(p.total,items(p))),n=Math.max(...t.parts.map(p=>items(p).length));
      [0,1].forEach(i=>{const v=all.map(x=>x[i]);if(Math.max(...v)-Math.min(...v)>half*(n+1)+1e-6)errors.push(`${t.title}: totals do not balance ${i?'last':'this'} year (${v.join(' and ')})`);
        else if(Math.max(...v)!==Math.min(...v))errors.push(`${t.title}: totals differ only by rounding ${i?'last':'this'} year (${v.join(' and ')}). Add the published total as "reported" to each.`)})}}
  if(errors.length||!c.donut)return;
  const t=c.tables[c.donut.table-1],rows=t?.parts.length===1?items(t.parts[0]):null;
  if(!rows)return errors.push('donut.table must be the number (1 or 2) of a table that has one part');
  if(rows.length<2||rows.length>5||rows.some(r=>r.values[0]<=0))errors.push('donut needs a table with 2 to 5 rows, all above 0 this year. Otherwise delete "donut".');
}
export const unfinished=c=>c.sampleData?['sampleData is true: replace the sample numbers, then set it to false']:[];

export function html(c,variant,{year,reportName,pages:[no]}){
  const notes=[],mark=x=>x.footnote?`<sup>${notes.push(x.footnote)}</sup>`:'';
  const pct=(v,t)=>{const n=Math.round(v/t*100);return n===0&&v>0?'&lt;1%':`${n===0?0:n}%`};
  const table=t=>{const d=t.decimals||0,num=v=>{const s=Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});return v<0?`(${s})`:s};
    const line=(cls,x,v,tot)=>`<tr class="${cls}"><th>${esc(x.name)}${mark(x)}</th><td class="now">${num(v[0])}</td><td class="now">${pct(v[0],tot[0])}</td><td>${num(v[1])}</td><td>${pct(v[1],tot[1])}</td></tr>`;
    const gap=(on,h)=>`<tr class="gap ${h}"><td></td><td class="${on?'now':''}" colspan="2"></td><td colspan="2"></td></tr>`;
    const part=p=>{const tot=figure(p.total,items(p));
      return p.groups.map(g=>(g.heading?`<tr class="head"><th>${esc(g.heading.name)}${mark(g.heading)}</th><td class="now" colspan="2"></td><td colspan="2"></td></tr>`:'')+g.rows.map(r=>line(r.bold?'strong':'',r,r.values,tot)).join('')+(g.subtotal?line('strong',g.subtotal,figure(g.subtotal,g.rows),tot):'')).join(gap(true,'small'))+line('total',p.total,tot,tot)};
    return `<section class="tbl"><table><colgroup><col><col class="v"><col class="p"><col class="v"><col class="p"></colgroup><thead><tr><th colspan="5"><h2>${esc(t.title)}${mark(t)}</h2></th></tr><tr><th></th><td class="y cur">${year}</td><td></td><td class="y">${year-1}</td><td></td></tr><tr class="units"><th></th><td>${esc(t.unit)}</td><td>percentage</td><td>${esc(t.unit)}</td><td>percentage</td></tr></thead><tbody>${t.parts.map(part).join(gap(false,'big'))}</tbody></table></section>`};
  const tables=c.tables.map(table).join('');
  let donut='';
  if(c.donut){const p=c.tables[c.donut.table-1].parts[0],rows=items(p),sum=add(rows)[0],tot=figure(p.total,rows)[0],R=80,r=52;let a=0;
    const at=(q,t)=>`${(100+q*Math.sin(t)).toFixed(2)} ${(100-q*Math.cos(t)).toFixed(2)}`;
    const arcs=rows.map((x,i)=>{const b=a+x.values[0]/sum*2*Math.PI,big=b-a>Math.PI?1:0,d=`M${at(R,a)}A${R} ${R} 0 ${big} 1 ${at(R,b)}L${at(r,b)}A${r} ${r} 0 ${big} 0 ${at(r,a)}Z`;a=b;return `<path d="${d}" fill="${COLORS[i]}"/>`}).join('');
    donut=`<figure class="donut"><div><svg viewBox="18 18 164 164" role="img" aria-label="${esc(c.donut.title)}">${arcs}</svg><p>${esc(c.donut.title)}<br>${year}</p></div><ul>${rows.map((x,i)=>`<li><i style="background:${COLORS[i]}"></i><span>${esc(x.name)}</span><b>${pct(x.values[0],tot)}</b></li>`).join('')}</ul></figure>`}
  return `<main class="page finances"><div class="l">${tables}${c.callout?`<p class="callout">${rich(c.callout)}</p>`:''}</div>
<div class="r"><div class="prose">${(c.text||[]).map(x=>Array.isArray(x)?`<ol>${x.map(y=>`<li>${rich(y)}</li>`).join('')}</ol>`:`<p>${rich(x)}</p>`).join('')}</div>${donut}</div>
${notes.length?`<div class="notes">${notes.map((n,i)=>`<p><sup>${i+1}</sup><span>${rich(n)}</span></p>`).join('')}</div>`:''}
${c.sampleData?'<p class="sample">SAMPLE DATA</p>':''}
<p class="foot name ${no%2?'in':'out'}">${esc(reportName)}</p><p class="foot ${no%2?'out':'in'}">${no}</p></main>`;
}

// Runs in the browser: reports text that does not fit.
export function layout(){
  const errors=[],q=s=>document.querySelector(s),r=e=>e.getBoundingClientRect(),foot=r(q('.foot')).top,notes=q('.notes');
  if(r(q('.l').lastElementChild).bottom>(notes?r(notes).top:foot)-8)errors.push('Tables and footnotes do not fit: shorten footnotes or use fewer rows');
  if(r(q('.r').lastElementChild).bottom>(q('.sample')?r(q('.sample')).top:foot)-6)errors.push('Right column too long: shorten the text');
  for(const e of document.querySelectorAll('tbody td,.units td'))if(e.scrollWidth>e.clientWidth+1)errors.push(`Too wide for its column: ${e.innerText}`);
  return {errors,notes:[]};
}
