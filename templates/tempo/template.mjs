// "Correspondence and operations": weekly messages sent over operations running at once.
import {esc} from '../shared/esc.mjs';import {activity,checkActivity} from '../shared/activity.mjs';
export const size='spread',allVariants=['tempo'],variants=()=>['tempo'],uses=['activity','operations'],letter=true; // letter: also has a one-page landscape version for letter paper
export function validate(c,errors,{data,year}){if(!c.title)errors.push('title is missing');checkActivity(data,year,errors)}
export const unfinished=()=>[];
export function html(c,v,{data,year,reportName,pages,pageOf,letter}){
  const a=activity(data,year,letter?{w:732,h:322,fs:8,r:6.4}:{w:1170,h:430,fs:9,r:8}),s=a.stats,n=x=>x.toLocaleString('en-US');
  return `<main class="${letter?'page wide':'spread'} tempo"><header><h1>${esc(c.title)}</h1><p class="sum">${esc(c.summary)}</p></header>
<div class="plot">${a.legend}${a.svg}</div>
<ul class="facts"><li><b>${n(s.peak)}</b>messages in the busiest week, ${s.peakWeek}, with ${s.peakRunning} ${s.peakRunning==='1'?'operation':'operations'} running</li><li><b>${n(s.average)}</b>messages in an average week</li><li><b>${s.most}</b>operations running at once at the peak, first reached ${s.mostFrom}</li></ul>
<p class="fine">Shading counts the ${a.ops.length} operations listed${pageOf.operations?` on page ${pageOf.operations}`:''}. Numbers match that list. The chart shows timing, not cause.</p>
${data('activity').sampleData?'<p class="sample">SAMPLE DATA</p>':''}
${letter?`<p class="foot ${pages[0]%2?'no':'l'}">${pages[0]}</p><p class="foot name ${pages[0]%2?'l':'no'}">${esc(reportName)}</p>`:`<p class="foot l">${pages[0]}</p><p class="foot name">${esc(reportName)}</p><p class="foot no">${pages[1]}</p>`}</main>`}
export function layout(){const r=s=>document.querySelector(s).getBoundingClientRect(),errors=[];
  if(r('header').bottom>r('.plot').top)errors.push('Title or summary too long');return {errors,notes:[]}}
