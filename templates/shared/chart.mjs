// The chart on a pillar page: one column per month, or one bar per part. It stretches to fill the space it is given.
import {esc} from './esc.mjs';import {continents} from './continents.mjs';import {metric} from './metrics.mjs';
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],f=n=>n.toLocaleString('en-US'),sum=a=>Math.round(a.reduce((p,q)=>p+q,0)*100)/100;
export function checkChart(c,errors){if(!c)return;
  if(c.type!=='continents'&&!c.metric)errors.push('chart: metric is missing. Name the headline number this chart breaks down');
  const v=c.type==='months'?c.months:c.type==='parts'?c.parts?.map(p=>p.value):[1];
  if(!v)errors.push(`chart: type "${c.type}" needs "${c.type}"`);else if(v.some(n=>n<0)||!v.some(n=>n>0))errors.push('chart: values must be 0 or more, and not all 0');
  if(c.type==='parts'&&new Set(c.parts?.map(p=>p.name.toLowerCase())).size<c.parts?.length)errors.push('chart: two parts have the same name')}
// What stops the final build: sample values, or a chart that does not add up to its headline number.
export function chartTodo(c,data){if(!c||c.type==='continents')return [];if(c.sample)return ['the chart still has sample numbers. Enter the real ones, or remove it, with: node scripts/yir.mjs chart'];
  const m=data('metrics').metrics[c.metric];if(!m)return [`chart: no metric called "${c.metric}"`];const t=sum(c.type==='months'?c.months:c.parts.map(p=>p.value)),n=metric(c.metric,data).number;
  return t===n?[]:[`the chart adds up to ${f(t)}, but ${m.label} is ${f(n)}. Correct whichever is wrong`]}
export function chart(c,data){
  const bars=rows=>{const top=Math.max(...rows.map(r=>r.value));return `<div class="bars">${rows.map(r=>`<span>${esc(r.name)}</span><div><i style="width:${(r.value/top*84).toFixed(2)}%"></i><b>${f(r.value)}</b></div>`).join('')}</div>`};
  const cols=v=>{const top=Math.max(...v);return `<div class="cols">${MONTHS.map((m,i)=>`<div><div class="up">${v[i]===undefined?'':`<b>${f(v[i])}</b><i class="${v[i]===top?'top':''}" style="height:calc((100% - 15pt)*${(v[i]/top).toFixed(4)})"></i>`}</div><span>${m}</span></div>`).join('')}</div>`};
  return `<section class="chart"><h2>${esc(c.title)}</h2>${c.type==='months'?cols(c.months):bars(c.type==='continents'?continents(data('map')):c.parts)}</section>`}
