// Weekly correspondence (line) over the number of operations running each day (shading).
import {esc} from './esc.mjs';
const DAY=864e5,iso=/^\d{4}-\d{2}-\d{2}$/;
export function checkActivity(data,year,errors){
  const a=data('activity'),ops=data('operations').operations||[],from=`${year}-01-01`,to=`${year}-12-31`;
  if(!iso.test(a.through||'')||a.through<from||a.through>to)errors.push(`activity.json: through must be a date in ${year}, the last day the counts cover`);
  const bad=Object.entries(a.sent||{}).filter(([d,n])=>!iso.test(d)||isNaN(Date.parse(d))||d<from||d>a.through||!Number.isInteger(n)||n<0);
  if(!Object.keys(a.sent||{}).length)errors.push('activity.json: sent is empty');
  if(bad.length)errors.push(`activity.json: ${bad.length} bad entries, such as ${bad[0].join(': ')}. Each must be a date up to "through", with a whole number`);
  else if(iso.test(a.through||'')&&Date.parse(a.through)-Date.parse(from)<14*DAY)errors.push('activity.json: needs at least two weeks of counts');
  const o=ops.filter(o=>!iso.test(o.date||'')||!(o.endDate==='ongoing'||iso.test(o.endDate||'')));
  if(!ops.length||o.length)errors.push('operations.json: every operation needs date and endDate before this chart can be drawn');
}
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
export function activity(data,year,{w,h,fs=7,r=6.5}){
  const a=data('activity'),y0=Date.UTC(year,0,1),N=(Date.UTC(year+1,0,1)-y0)/DAY,dayOf=d=>(Date.parse(d)-y0)/DAY,last=dayOf(a.through)+1;
  const ops=[...data('operations').operations].sort((p,q)=>p.date.localeCompare(q.date)).map((o,i)=>({...o,n:i+1,s:Math.max(0,dayOf(o.date)),e:o.endDate==='ongoing'?N:Math.min(N,dayOf(o.endDate)+1)}));
  const running=[...Array(N)].map((_,d)=>ops.filter(o=>o.s<=d&&d<o.e).length),most=Math.max(1,...running);
  // Weeks are counted from January 1, so every point is a full seven days. A part week at the end is not drawn.
  const daily=[...Array(N)].map((_,d)=>a.sent[new Date(y0+d*DAY).toISOString().slice(0,10)]||0),weeks=[];
  for(let d=0;d+7<=last;d+=7)weeks.push({d,n:daily.slice(d,d+7).reduce((p,q)=>p+q,0)});
  const peak=Math.max(...weeks.map(x=>x.n),1);let step=1;outer:for(let p=1;;p*=10)for(const s of [1,2,2.5,5])if(s*p>=1&&Number.isInteger(s*p)&&peak/(s*p)<=4){step=s*p;break outer}
  const top=Math.ceil(peak/step)*step,L=fs*4.6,R=4,x=d=>L+d/N*(w-L-R);
  // Start markers: stack into rows when two operations begin close together.
  const rows=[];for(const o of ops){let k=0;while(rows[k]!==undefined&&x(o.s)-rows[k]<r*2+1)k++;rows[k]=x(o.s);o.row=k}
  const T=rows.length*(r*2+1.5)+5,B=h-fs*2.1,y=n=>B-n/top*(B-T),f=n=>n.toFixed(2),shade=n=>n?mix('#e3edf8','#6b9fda',most===1?1:(n-1)/(most-1)):'#ffffff';
  let bands='';for(let d=0,s=0;d<=N;d++)if(d===N||running[d]!==running[s]){if(running[s])bands+=`<rect x="${f(x(s))}" y="${f(T)}" width="${f(x(d)-x(s)+.15)}" height="${f(B-T)}" fill="${shade(running[s])}"/>`;s=d}
  const grid=[...Array(top/step+1)].map((_,i)=>`<line x1="${f(L)}" x2="${f(w-R)}" y1="${f(y(i*step))}" y2="${f(y(i*step))}" class="${i?'g':'base'}"/><text x="${f(L-4)}" y="${f(y(i*step)+fs*.35)}" text-anchor="end">${(i*step).toLocaleString('en-US')}</text>`).join('');
  const months=[...Array(12)].map((_,m)=>{const s=(Date.UTC(year,m,1)-y0)/DAY,e=(Date.UTC(year,m+1,1)-y0)/DAY;return `${m?`<line x1="${f(x(s))}" x2="${f(x(s))}" y1="${f(B)}" y2="${f(B+4)}" class="base"/>`:''}<text x="${f(x((s+e)/2))}" y="${f(B+fs*1.6)}" text-anchor="middle">${new Date(Date.UTC(year,m,15)).toLocaleDateString('en-US',{month:'short',timeZone:'UTC'})}</text>`}).join('');
  const marks=ops.map(o=>{const cx=Math.max(x(o.s),L+r),cy=T-5-r-o.row*(r*2+1.5);return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${r}"/><text class="num" style="font-size:${f(r*1.2)}px" x="${f(cx)}" y="${f(cy+r*.43)}" text-anchor="middle">${o.n}</text>`}).join(''),stems=ops.map(o=>`<line x1="${f(x(o.s))}" x2="${f(x(o.s))}" y1="${f(T-5-r-o.row*(r*2+1.5))}" y2="${f(T)}" class="stem"/>`).join('');
  const line=weeks.map((k,i)=>`${i?'L':'M'}${f(x(k.d+3.5))} ${f(y(k.n))}`).join(''),best=weeks.reduce((p,q)=>q.n>p.n?q:p),date=d=>new Date(y0+d*DAY).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
  const week=running.slice(best.d,best.d+7),lo=Math.min(...week),hi=Math.max(...week);
  const stacked=running.indexOf(most),runs=running.filter(n=>n===most).length;
  return {ops,svg:`<svg class="activity" viewBox="0 0 ${w} ${h}" style="width:${w}pt;height:${h}pt;font-size:${fs}px" role="img" aria-label="Messages sent each week, with shading for the number of operations running">${bands}${grid}${months}<path d="${line}" class="halo"/><path d="${line}" class="ln"/>${stems}${marks}</svg>`,
    legend:`<div class="akey"><span><i class="l"></i>Messages sent per week</span><span><i class="c">1</i>Operation begins</span><span class="ramp">Operations running at once ${[...Array(most)].map((_,i)=>`<b style="background:${shade(i+1)}">${i+1}</b>`).join('')}</span></div>`,
    stats:{peak:best.n,peakWeek:`${date(best.d)} – ${date(best.d+6)}`,peakRunning:lo===hi?String(hi):`${lo}–${hi}`,average:Math.round(weeks.reduce((p,q)=>p+q.n,0)/weeks.length),most,mostFrom:date(stacked),mostDays:runs}};
}
