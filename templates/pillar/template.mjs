// One page per principle: a headline number, supporting numbers and the story.
import {esc} from '../shared/esc.mjs';import {metric,checkMetrics} from '../shared/metrics.mjs';import {chart,checkChart,chartTodo} from '../shared/chart.mjs';
export const size='page',allVariants=['pillar'],variants=()=>['pillar'],uses=['metrics','map'];
export function validate(c,errors,{data,final,exists}){
  if(!c.title)errors.push('title is missing');if(!c.hero)return errors.push('hero must name a metric');
  if(!(c.supporting?.length>=1&&c.supporting.length<=6))return errors.push('supporting must list 1 to 6 metrics');
  checkMetrics([c.hero,...c.supporting],data,errors,final);checkChart(c.chart,errors);
  if(c.photo?.image&&!exists(c.photo.image))errors.push(`image not found: ${c.photo.image}`);else if(final&&c.photo&&!c.photo.image)errors.push('photo missing. Add one, or delete "photo"');
}
export const unfinished=(c,data)=>chartTodo(c.chart,data);
export function html(c,v,{data,img,reportName,pages:[no]}){
  const h=metric(c.hero,data),s=c.supporting.map(i=>metric(i,data)),p=c.photo;
  const tag=m=>`${m.suggested?'<em class="sug">SUGGESTED</em>':''}${m.team?`<em>${esc(m.team)}</em>`:''}`;
  return `<main class="page pillar"><div class="band"><h1>${esc(c.title)}</h1><p class="tagline">${esc(c.tagline)}</p><div class="hero"><b>${esc(h.text)}</b><p>${esc(h.label)}${tag(h)}</p></div></div>
<ul class="nums n${s.length===4||s.length<3?2:3}">${s.map(m=>`<li><b>${esc(m.text)}</b><p>${esc(m.label)}</p>${tag(m)}</li>`).join('')}</ul>
<div class="story ${p?'':'wide'} ${c.chart?'charted':''}"><div class="t"><div class="words">${(c.story||[]).map(t=>`<p>${esc(t)}</p>`).join('')}</div>${c.chart?chart(c.chart,data):''}</div>${p?`<figure>${p.image?`<img src="${img(p.image)}" alt="${esc(p.alt)}" style="object-position:${esc(p.focus||'50% 50%')}">`:'<div class="ph">Photo</div>'}<figcaption>${esc(p.caption)}${p.credit?`${p.caption?' ':''}© ${esc(p.credit)}`:''}</figcaption></figure>`:''}</div>
${data('metrics').sampleData||c.chart?.sample||c.chart?.type==='continents'&&data('map').sampleData?'<p class="sample">SAMPLE DATA</p>':''}
<p class="foot name ${no%2?'in':'out'}">${esc(reportName)}</p><p class="foot ${no%2?'out':'in'}">${no}</p></main>`}
export function layout(){const errors=[],notes=[],q=s=>document.querySelector(s),r=e=>e.getBoundingClientRect();
  const st=q('.story');st.style.top=r(q('.nums')).bottom+22+'px';
  if(Math.max(...['.t','.words','.chart'].map(s=>q(s)?r(q(s)).bottom:0))>r(q('.foot')).top-30)errors.push('Story too long');
  const ch=q('.chart'),tall=q('.story').classList.contains('wide');if(ch&&ch.scrollHeight>ch.clientHeight+1)errors.push('Story too long: it leaves no room for the chart');for(const e of document.querySelectorAll('.chart h2,.bars span,.bars div,.cols b'))if(e.scrollWidth>e.clientWidth+1)errors.push('Chart text too long: '+e.innerText);
  for(const [g,k] of [['.cols','height'],['.bars','width']]){const b=[...document.querySelectorAll(g+' i')].map(e=>[r(e)[k],+e.parentElement.querySelector('b').innerText.replaceAll(',','')]),m=b.reduce((p,q)=>q[1]>p[1]?q:p,[0,0]);if(b.some(([s,v])=>Math.abs(s-v/m[1]*m[0])>2.5))errors.push('Chart bars do not match their numbers')}
  // Say how much more text would fill an empty space, so the page is not left half blank.
  const gap=(ch?r(ch).top:r(q('.foot')).top-56)-r(q('.words')).bottom;if(gap>70&&!errors.length)notes.push(`${q('h1').innerText}: there is blank space under the story. About ${Math.floor(gap/19.6)*(tall?104:52)} more characters would fill it. Use only facts the user gave; if there are none, ${ch?'leave it':'add a chart'}.`);
  if(r(q('.hero')).bottom>r(q('.band')).bottom)errors.push('Title or tagline too long');
  for(const e of document.querySelectorAll('.hero b,.nums b'))if(e.scrollWidth>e.clientWidth+1)errors.push('Number too wide: '+e.innerText);
  for(const e of document.querySelectorAll('img'))if(!e.naturalWidth)errors.push('Photo could not be read: '+e.alt);
  return {errors,notes}}
