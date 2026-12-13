// One source for every headline number: content/metrics.json. Pages name a metric by its id.
import {continents} from './continents.mjs';
const LIVE={ // counted from other content files, so they can never disagree with the charts
  'activity.total':d=>Object.values(d('activity').sent).reduce((a,n)=>a+n,0),
  'map.countries':d=>d('map').countries.filter(r=>r.onMap!==false).length,
  'map.continents':d=>continents(d('map')).length,
  'operations.count':d=>d('operations').operations.length};
export function metric(id,data){
  const m=data('metrics').metrics[id],n=m.from?LIVE[m.from](data):m.value;
  return {...m,id,number:n,text:(m.prefix||'')+n.toLocaleString('en-US',{minimumFractionDigits:m.decimals||0,maximumFractionDigits:m.decimals||0})+(m.suffix||'')};
}
export function checkMetrics(ids,data,errors,final){
  const all=data('metrics').metrics;
  for(const id of ids){const m=all[id];
    if(!m){errors.push(`no metric called "${id}" in content/metrics.json. Use one of: ${Object.keys(all).join(', ')}`);continue}
    if(m.from?!LIVE[m.from]:!(Number.isFinite(m.value)&&m.value>=0))errors.push(m.from?`metric ${id}: "from" must be one of ${Object.keys(LIVE).join(', ')}`:`metric ${id}: value must be a plain number, with no commas or symbols`);
    if(!m.label)errors.push(`metric ${id}: label is missing`);
    if(final&&m.sample)errors.push(`metric ${id} still has a sample number. Enter the real one with: node scripts/yir.mjs metric ${id} <number>`);
    if(final&&m.suggested)errors.push(`metric ${id} is only a suggestion. If the user has this number, enter it and delete "suggested"; otherwise remove it from the pages that use it.`)}
  if(new Set(ids).size<ids.length)errors.push('the same metric is used twice on this page');
}
