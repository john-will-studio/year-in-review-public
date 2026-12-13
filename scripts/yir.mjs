// The helper for filling in content. Every change is checked against the rules and the real page layout before it is saved.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {check,ruleAt,describe} from './schema.mjs';import {changed,writeLock} from './lock.mjs';import {readText,userPath} from './system.mjs';import {chartTodo} from '../templates/shared/chart.mjs';
import {BLOCKED,BROWSER,Refuse,no,load,stage,exists,names,pages,rules,problems,commit,rollback,undo,history,newPhoto} from './store.mjs';
const from=process.env.INIT_CWD||process.cwd();process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'));
const HELP=`Fill in the year in review. Each change is checked on the real pages first, and refused if it would not print correctly.

LOOK
  status                                  what is left to do
  find "words"                            where some text lives
  fields <file> [path]                    every field, its limit and current value
  preview [page]                          draw the pages (letter size) and say where the pictures are
  history | undo                          recent changes | take back the last one (repeat to go further)

WRITE
  set <file> <path> <value>               set tempo title "Our tempo"
  add <file> <path> <value>               add to a list          add principle-1 story "Second paragraph."
  remove <file> <path>                    remove a list item or optional field

PRINCIPLES   the themes named on their own pages, in the contents and around the placemat
  principle <number> "<name>"             principle 1 "Readiness"   1 to 4 have pages; the rest are words only

NUMBERS
  metric <id> <number> [--source "..."]   change a headline number
  metric add <id> <number> --label "..." --source "..." --to principle-1      new number, on that page and the placemat
  metric lead <id>                        make it the big number on its page and the placemat
  metric remove <id>                      take it off every page
  country "<name>" <count>                add or change one country; 0 removes it

CHARTS   <page> is principle-1, principle-2, principle-3 or principle-4. The values must add up to the headline number they break down.
  chart months <page> <metric id> --title "Tickets serviced by month" --values "590 610 640"      January first
  chart parts <page> <metric id> --title "Page visits by tool" --values "Tool A=15200; Tool B=11900"      2 to 7 parts
  chart continents <page> [--title "..."]   counted from the country list
  chart remove <page>

PHOTOS   places: about, logo, operation-4, principle-1, principle-2, principle-3, principle-4
  photo list
  photo set <place> <image> --alt "what it shows" [--caption "..."] [--credit "..."] [--crop top]
  photo crop <place> top|bottom|left|right|center|"50% 20%"
  photo remove <place>

OPERATIONS   <op> is the printed number or the name
  operation list
  operation add --start 2026-03-02 --end ongoing --name "..." --location "..." --summary "..."
  operation edit <op> [--start] [--end] [--name] [--location] [--summary] [--title] [--result]
  operation remove <op>
  operation feature <op> --instead-of <op> --title "..." --result "..."     choose which six have photos

PEOPLE AND PAGES
  person add "<section>" "<name>" [--role "..."]
  person remove "<name>"
  page list | page hide <page> | page show <page> [--after <page>]

BULK
  import countries|activity|operations|team <file.csv>      replaces the whole list
      countries: country, count        activity: date, sent        team: section, name, (role)
      operations: start, end, name, location, summary, (rank, photo_title, result)
  batch <file.txt>                        many commands, one per line; all are saved or none

LOOK AND FINISH
  theme color <#hex> | theme heading <font> | theme body <font>
  check                                   every check, then the final PDFs
  lock --user-approved                    accept design changes the user asked for`;

const parse=raw=>{const args=[],flags={};for(let i=0;i<raw.length;i++){if(/^--[a-z]/.test(raw[i])){const k=raw[i].slice(2);flags[k]=raw[i+1]!==undefined&&!/^--[a-z]/.test(raw[i+1])?raw[++i]:true}else args.push(raw[i])}return {args,flags}};
const walk=(d,keys)=>keys.reduce((x,k)=>x!==null&&typeof x==='object'&&Object.hasOwn(x,k)?x[k]:undefined,d);
const need=f=>{if(!/^[a-z0-9-]+$/.test(f||'')||!exists(f))no(`No content file "${f}". Choose from: ${names().join(', ')}`);return rules(f)||no(`${f} has no rules in scripts/schema.mjs`)};
const text=(v,what)=>typeof v==='string'&&v.trim()?v.trim():no(`Add ${what}`);
const whole=(v,w)=>/^\d+$/.test(v??'')?+v:no(`${w}: "${v}" must be a whole number, with no commas`);
const plain=(v,m,id)=>{if(!/^\d+(\.\d+)?$/.test(v||''))no(`"${v}" must be a plain number, with no commas or symbols`);if((v.split('.')[1]||'').length>(m.decimals||0))no(`${id} prints with ${m.decimals||0} decimals, so ${v} would be rounded. Round it, or run: set metrics metrics.${id}.decimals 1`);return +v};
const blank=s=>/^\[.*\]$/.test(s||'');
function value(v,t,at){const k=t.kind==='any'?t.of.map(x=>x.kind):[t.kind];if(k.some(x=>['object','list','map'].includes(x))&&/^\s*[[{]/.test(v)&&!(k.includes('text')&&blank(v)))try{return JSON.parse(v)}catch(e){no(`${at}: ${e.message}`)}
  if(k.includes('number')||k.includes('whole number'))return /^-?\d+(\.\d+)?$/.test(v)?+v:no(`${at}: "${v}" must be a plain number, with no commas or symbols`);if(k.includes('true/false'))return v==='true'?true:v==='false'?false:no(`${at}: must be true or false`);return v}
function csv(file,cols){const p=userPath(from,file||'');if(!file||!fs.existsSync(p))no(`File not found: ${file}`);const t=readText(p),rows=[[]];let c='',q=false;
  for(let i=0;i<t.length;i++){const x=t[i];if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}else if(x==='"')q=true;else if(x===','){rows.at(-1).push(c);c=''}else if(x==='\n'){rows.at(-1).push(c);c='';rows.push([])}else if(x!=='\r')c+=x}
  if(q)no('The CSV has a quote that is never closed');rows.at(-1).push(c);const full=rows.filter(r=>r.some(x=>x.trim())),h=(full.shift()||[]).map(x=>x.trim().toLowerCase().replace(/\s+/g,'_')),miss=cols.filter(n=>!h.includes(n));if(miss.length)no(`The CSV needs a header row with: ${cols.join(', ')}. Missing: ${miss.join(', ')}. Found: ${h.join(', ')}`);if(!full.length)no('The CSV has no rows');
  return full.map((r,i)=>{if(r.length!==h.length)no(`CSV row ${i+2} has ${r.length} columns; the header has ${h.length}. Put quotes around text that contains commas.`);return Object.fromEntries(h.map((k,j)=>[k,r[j].trim()]))})}

// Operations are numbered by start date when printed, so people refer to them by that number or by name.
const numbered=d=>[...d.operations].sort((a,b)=>a.date.localeCompare(b.date));
function operation(d,who){const all=numbered(d),s=String(who??'').replace(/^(operation-|op)(?=\d+$)/,'');if(/^\d+$/.test(s))return all[s-1]||no(`There is no operation ${s}. They run from 1 to ${all.length}.`);
  const l=s.toLowerCase(),hit=all.filter(o=>o.name.toLowerCase()===l),some=hit.length?hit:all.filter(o=>l&&o.name.toLowerCase().includes(l));return some.length===1?some[0]:no(some.length?`"${who}" matches ${some.length} operations. Use its number: operation list`:`No operation called "${who}". See: operation list`)}
// Six photos print: the six best ranks. Any further ranked operations are spares.
const printed=d=>new Set(d.operations.filter(o=>o.highlight).sort((a,b)=>a.highlight.rank-b.highlight.rank).slice(0,6));
const pillars=()=>pages().filter(p=>p.template==='pillar').map(p=>p.name);
// Where each photo lives.
function slot(place){const p=String(place||'').toLowerCase();
  if(p==='about')return {f:'about',kind:'about',dir:'about',get:d=>d.photo};
  if(p==='logo')return {f:'contents',kind:'logo',dir:'logo',get:d=>d.logo??={image:''}};
  if(p==='overview'&&pages().some(x=>x.name===p))return {f:p,kind:p,dir:p,get:d=>d.photo??={image:'',alt:'',focus:'50% 50%'},drop:d=>delete d.photo};
  if(pillars().includes(p))return {f:p,kind:'pillar',dir:p,get:d=>d.photo??={image:'',alt:'',focus:'50% 50%'},drop:d=>delete d.photo};
  if(/^operation-\d+$/.test(p))return {f:'operations',kind:'operation',dir:'operations',get:d=>{const o=operation(d,p);return printed(d).has(o)?o.highlight:no(`Operation ${p.slice(10)}, "${o.name}", is not one of the six with photos. Use: operation feature ${p.slice(10)} --instead-of <op> --title "..." --result "..."`)}};
  no(`No photo place called "${place}". Choose from: about, logo, ${pillars().join(', ')}, or operation-<number>`)}
const places=()=>['about','logo',...pillars(),...(d=>numbered(d).flatMap((o,i)=>printed(d).has(o)?[`operation-${i+1}`]:[]))(load('operations'))];
const crop=v=>{const k={top:'50% 0%',bottom:'50% 100%',left:'0% 50%',right:'100% 50%',center:'50% 50%'};return k[v]||(/^\d+% \d+%$/.test(v||'')?v:no('Crop must be top, bottom, left, right, center, or two percentages such as "50% 20%" (across, down)'))};
const at2=(f,at)=>{let keys=at?at.split('.'):[];if(f==='operations'&&/^op\d+$/.test(keys[0])){const d=load(f);keys=['operations',String(d.operations.indexOf(operation(d,keys[0]))),...keys.slice(1)]}return keys};
const sampleNote=d=>{d.sampleData=Object.values(d.metrics).some(x=>x.sample)};
const onPlacemat=(fn)=>{if(!exists('placemat'))return;const d=load('placemat');fn(d);stage('placemat',d)};

// Each command stages its change and returns the line to print. Nothing is saved until every check passes.
const edits={
  set([f,at,...v]){const t0=need(f);if(!at||!v.length)no('Use: set <file> <path> <value>');if(f==='metrics'&&/\.(value|sample)$/.test(at)||at==='sampleData')no('Use "metric", "country" or "import" for numbers, so sample data is tracked.');
    const keys=at2(f,at),t=ruleAt(t0,keys)||no(`${f} has no field "${at}". See: fields ${f}`),d=load(f),p=walk(d,keys.slice(0,-1));if(p===undefined||Array.isArray(p)&&!(keys.at(-1) in p))no(`${f}.${at} does not exist yet. Use "add" for a new list item.`);p[keys.at(-1)]=value(v.join(' '),t,at);stage(f,d);return `${f}.${at} set.`},
  add([f,at,...v]){const keys=at2(f,(need(f),at)),t=ruleAt(rules(f),keys);if(t?.kind!=='list'||!v.length)no(`Use: add <file> <list> <value>. ${f}.${at} ${t?.kind==='list'?'needs a value':'is not a list'}`);const d=load(f),l=walk(d,keys);l.push(value(v.join(' '),t.of,at));stage(f,d);return `Added ${f}.${at}.${l.length-1}`},
  remove([f,at]){need(f);const keys=at2(f,at);if(!ruleAt(rules(f),keys)||!keys.length)no(`${f} has no field "${at}"`);const d=load(f),p=walk(d,keys.slice(0,-1)),k=keys.at(-1);if(p===undefined||!(k in p))no(`${f}.${at} is already empty`);Array.isArray(p)?p.splice(+k,1):delete p[k];stage(f,d);return `Removed ${f}.${at}`},
  principle([n,...w]){const c=load('contents'),i=+n,name=text(w.join(' '),'the name: principle 1 "Readiness"'),max=c.words.length;if(!/^\d+$/.test(n||'')||i<1||i>max)no(`Use a number from 1 to ${max}: principle 1 "Readiness"`);
    const page=`principle-${i}`,has=exists(page),old=has?load(page).title:c.words[i-1];c.words[i-1]=name;if(has){const d=load(page);d.title=name;stage(page,d);for(const e of c.entries.flatMap(e=>[e,...(e.items||[])]))if(e.page===page)e.title=name}stage('contents',c);
    onPlacemat(m=>{const k=m.words.indexOf(old);if(k>=0)m.words[k]=name;else if(i<=m.words.length)m.words[i-1]=name;for(const p of m.pillars)if(p.title===old)p.title=name});return `Principle ${i} is now "${name}"${has?` on ${page}, the contents and the placemat`:' in the words on the placemat and the front page pattern'}`},
  metric([a,b,c],flags){const d=load('metrics'),all=d.metrics,find=id=>Object.hasOwn(all,id||'')?all[id]:no(`No metric "${id}". Choose from: ${Object.keys(all).join(', ')}`),home=id=>pillars().filter(p=>{const x=load(p);return x.hero===id||x.supporting.includes(id)});
    const shared=(page,fn)=>{const x=load(page);fn(x);stage(page,x);onPlacemat(m=>{const p=m.pillars.find(p=>p.title.toLowerCase()===x.title.toLowerCase());if(p)fn(p)})};
    if(a==='add'){if(!/^[a-z][a-z0-9-]*$/.test(b||''))no('The id must be lowercase words joined by dashes, such as "radios-issued"');if(Object.hasOwn(all,b))no(`"${b}" already exists. Use: metric ${b} <number>`);const to=String(flags.to||'');if(!pillars().includes(to))no(`Add --to with one of: ${pillars().join(', ')}`);
      const dec=(c?.split('.')[1]||'').length;all[b]={label:text(flags.label,'--label "what is printed under the number"'),value:plain(c,{decimals:dec},b),source:text(flags.source,'--source "where the number came from"'),...(dec&&{decimals:dec}),...(typeof flags.team==='string'&&{team:flags.team})};stage('metrics',d);
      shared(to,x=>{if(x.supporting.length>=6)no(`${to} already has 6 supporting numbers. Remove one first: metric remove <id>`);x.supporting.push(b)});return `${all[b].label}: ${(+c).toLocaleString('en-US')}, added to ${to} and the placemat`}
    if(a==='lead'||a==='remove'){find(b);const h=home(b);if(!h.length&&a==='lead')no(`${b} is not on a page`);
      if(a==='lead'){for(const p of h)shared(p,x=>{if(x.hero===b)return;const i=x.supporting.indexOf(b);if(i<0)return;x.supporting[i]=x.hero;x.hero=b});return `${find(b).label} is now the big number on ${h.join(', ')} and the placemat`}
      for(const p of h)if(load(p).hero===b)no(`${b} is the big number on ${p}. Choose another first: metric lead <id>`);
      if(exists('placemat')&&load('placemat').pillars.some(p=>p.hero===b))no(`${b} is a big number on the placemat. Choose another first: metric lead <id>`);
      for(const p of h){const x=load(p);x.supporting=x.supporting.filter(i=>i!==b);stage(p,x)}for(const p of pillars()){const x=load(p);if(x.chart?.metric===b){delete x.chart;stage(p,x)}}onPlacemat(m=>m.pillars.forEach(p=>p.supporting=p.supporting.filter(i=>i!==b)));delete all[b];sampleNote(d);stage('metrics',d);return `${b} removed from every page`}
    const m=find(a);if(m.from)no(`${a} is counted automatically from ${m.from}`);m.value=plain(b,m,a);delete m.sample;delete m.suggested;if(typeof flags.source==='string')m.source=flags.source;sampleNote(d);stage('metrics',d);return `${m.label}: ${(+b).toLocaleString('en-US')}${blank(m.source)?'  (add --source "where it came from")':''}${pillars().filter(p=>load(p).chart?.metric===a).map(p=>chartTodo(load(p).chart,load)).flat().map(x=>`\nNOW FIX THE CHART: ${x}.`).join('')}`},
  chart([type,page,id],flags){const to=String(page||'');if(!pillars().includes(to))no(`Name a page: ${pillars().join(', ')}`);const d=load(to);
    if(type==='remove'){if(!d.chart)no(`${to} has no chart`);delete d.chart;stage(to,d);return `${to} chart removed. Run: preview ${to}`}
    if(type==='continents')d.chart={title:typeof flags.title==='string'?flags.title:'Country mentions by continent',type};
    else if(type==='months'||type==='parts'){const m=load('metrics').metrics;if(!Object.hasOwn(m,id||''))no(`No metric "${id}". Choose from: ${Object.keys(m).join(', ')}`);const v=text(flags.values,type==='months'?'--values "590 610 640", January first':'--values "Tool A=15200; Tool B=11900"'),num=x=>/^\d+(\.\d+)?$/.test(x)?+x:no(`"${x}" must be a plain number, with no commas`);
      d.chart={title:text(flags.title,'--title'),type,metric:id,[type]:type==='months'?v.trim().split(/\s+/).map(num):v.split(';').filter(x=>x.trim()).map(x=>{const i=x.lastIndexOf('=');if(i<1)no(`"${x.trim()}" must look like: Tool A=15200`);return {name:x.slice(0,i).trim(),value:num(x.slice(i+1).trim())}})}}
    else no('Use: chart months | parts | continents | remove');
    const off=chartTodo(d.chart,load);if(off.length)no(`NOT SAVED: ${off[0]}.`);stage(to,d);return `${to} now has the chart "${d.chart.title}". Run: preview ${to}`},
  country([name,n]){const d=load('map'),i=d.countries.findIndex(r=>r.country.toLowerCase()===String(name||'').toLowerCase()),k=whole(n,'Count');if(d.sampleData)no('The map still has sample counts. Load the real ones first: import countries <file.csv>');if(!k){if(i<0)no(`${name} is not in the list`);d.countries.splice(i,1)}else if(i<0)d.countries.push({country:name,count:k});else d.countries[i].count=k;stage('map',d);return k?`${name}: ${k}`:`${name} removed`},
  async photo([act,place,src],flags){
    if(act==='set'){const s=slot(place),d=load(s.f),o=s.get(d),alt=s.kind==='logo'?null:text(flags.alt,'--alt "what the photo shows"'),had=!!o.image;if(!src)no('Use: photo set <place> <image file> --alt "..."');
      const {prepare}=await import('./photo.mjs'),r=await prepare(userPath(from,src),s.kind,s.dir);if(r.isNew)newPhoto(r.to);o.image=r.to;const notes=[];
      if(alt){o.alt=alt;o.focus=flags.crop?crop(flags.crop):'50% 50%';const about=s.kind!=='operation';for(const k of ['caption','credit'])if(typeof flags[k]==='string'){if(!about)no(`Operation photos have no ${k}. Use: operation edit <op> --title "..." --result "..."`);o[k]=flags[k]}else if(o[k]&&!blank(o[k])&&had){delete o[k];notes.push(`The old ${k} was removed because it described the old photo.`)}}
      stage(s.f,d);return `${place} photo is now ${path.basename(src)} (${r.w} x ${r.h}).${notes.length?' '+notes.join(' '):''} Run: preview ${s.f}`}
    if(act==='crop'){const s=slot(place),d=load(s.f),o=s.get(d);if(s.kind==='logo')no('The logo is never cropped');if(!o.image)no(`${place} has no photo yet`);o.focus=crop(src);stage(s.f,d);return `${place} crop is now ${o.focus}. Run: preview ${s.f}`}
    if(act==='remove'){const s=slot(place),d=load(s.f);if(s.drop){if(!d.photo)no(`${place} has no photo`);s.drop(d)}else{const o=s.get(d);if(!o.image)no(`${place} has no photo`);o.image=''}stage(s.f,d);return `${place} photo removed.${s.drop?' The text now uses the full width.':s.kind==='logo'?' The organization name prints instead.':' This place needs a photo before the final build.'}`}
    no('Use: photo list | set | crop | remove')},
  operation([act,who],flags){const d=load('operations'),year=load('report').year;
    if(act==='add'){const o={date:text(flags.start,'--start 2026-03-02'),endDate:text(flags.end,'--end with a date or "ongoing"'),name:text(flags.name,'--name'),location:text(flags.location,'--location'),summary:text(flags.summary,'--summary')};if(d.operations.some(x=>x.name.toLowerCase()===o.name.toLowerCase()))no(`There is already an operation called "${o.name}"`);d.operations.push(o);stage('operations',d);return `Added as operation ${numbered(d).indexOf(o)+1}. Later operations may have new numbers.`}
    if(act==='edit'){const o=operation(d,who),m={start:'date',end:'endDate',name:'name',location:'location',summary:'summary'},h={title:'title',result:'result'};let n=0;for(const [k,v] of Object.entries(flags)){if(m[k])o[m[k]]=text(v,'--'+k);else if(h[k])(o.highlight||no('Only the six operations with photos have a title and result'))[k]=text(v,'--'+k);else no(`Unknown option --${k}`);n++}if(!n)no('Say what to change, such as --end 2026-06-30');stage('operations',d);return `${o.name} updated. It prints as operation ${numbered(d).indexOf(o)+1}.`}
    if(act==='remove'){const o=operation(d,who);if(printed(d).has(o))no(`${o.name} is one of the six with photos. First choose another: operation feature <op> --instead-of "${o.name}" --title "..." --result "..."`);d.operations.splice(d.operations.indexOf(o),1);stage('operations',d);return `${o.name} removed. Later operations have new numbers.`}
    if(act==='feature'){const o=operation(d,who),x=operation(d,text(flags['instead-of'],'--instead-of <operation that loses its photo>'));if(printed(d).has(o))no(`${o.name} already has a photo place`);if(!printed(d).has(x))no(`${x.name} does not have a photo place. See: operation list`);o.highlight={rank:x.highlight.rank,title:text(flags.title,'--title "short title on the photo"'),result:text(flags.result,'--result "key result in one line"'),image:'',alt:'[Describe the photo]',focus:'50% 50%'};delete x.highlight;stage('operations',d);return `${o.name} replaces ${x.name}. Now add its photo: photo set operation-${numbered(d).indexOf(o)+1} <image> --alt "..."`}
    no('Use: operation list | add | edit | remove | feature')},
  person([act,a,b],flags){const d=load('about'),nm=m=>(m.name||m).toLowerCase();
    if(act==='add'){const s=d.sections.find(s=>s.title.toLowerCase()===String(a||'').toLowerCase())||no(`No section "${a}". Choose from: ${d.sections.map(s=>s.title).join(', ')}`);text(b,'the name');if(s.members.some(m=>nm(m)===b.toLowerCase()))no(`${b} is already in ${s.title}`);s.members.push(typeof flags.role==='string'?{name:b,role:flags.role}:b);stage('about',d);return `${b} added to ${s.title}`}
    if(act==='remove'){const hit=d.sections.filter(s=>s.members.some(m=>nm(m)===String(a||'').toLowerCase()));if(!hit.length)no(`No one called "${a}" on the About page`);for(const s of hit)s.members=s.members.filter(m=>nm(m)!==a.toLowerCase());d.sections=d.sections.filter(s=>s.members.length);stage('about',d);return `${a} removed from ${hit.map(s=>s.title).join(', ')}`}
    no('Use: person add "<section>" "<name>" | person remove "<name>"')},
  page([act,n],flags){const d=load('report'),c=load('contents'),name=e=>e.name||e;
    if(act==='hide'){if(n==='contents')no('The contents page has to stay');if(!d.pages.some(e=>name(e)===n))no(`"${n}" is not in the report. See: page list`);d.pages=d.pages.filter(e=>name(e)!==n);c.entries=c.entries.filter(e=>e.page!==n).map(e=>e.items?{...e,items:e.items.filter(x=>x.page!==n)}:e);stage('report',d);stage('contents',c);return `${n} is out of the report and the contents page. Its content is kept: page show ${n}`}
    if(act==='show'){if(d.pages.some(e=>name(e)===n))no(`"${n}" is already in the report`);need(n);const own=fs.existsSync(`templates/${n}/template.mjs`),x=load(n);if(n==='placemat'||!own&&!x.hero)no(`"${n}" is not a report page`);
      const after=typeof flags.after==='string'?flags.after:name(d.pages.at(-1)),i=d.pages.findIndex(e=>name(e)===after);if(i<0)no(`--after: no page called "${after}"`);d.pages.splice(i+1,0,own?n:{name:n,template:'pillar',content:`content/${n}.json`});const j=c.entries.findIndex(e=>e.page===after);c.entries.splice(j<0?after==='contents'?0:c.entries.length:j+1,0,{title:x.title||x.left?.title||n,page:n});stage('report',d);stage('contents',c);return `${n} is in the report after ${after}`}
    no('Use: page list | hide | show')},
  async import([f,file]){const year=load('report').year,valid=async(t,d,ctx)=>{const e=[];(await import(`../templates/${t}/template.mjs`)).validate(d,e,ctx);if(e.length)no(...e.map(x=>'- '+x))};
    if(f==='countries'){const r=csv(file,['country','count']),d=load('map'),was=d.countries.length,old=new Map(d.countries.map(x=>[x.country.toLowerCase(),x]));d.countries=r.map((x,i)=>({...old.get(x.country.toLowerCase()),country:x.country,count:whole(x.count,`Row ${i+2}`)}));const fake=d.sampleData;d.sampleData=false;await valid('map',d,{});stage('map',d);return `${r.length} countries loaded, replacing all ${was} ${fake?'sample rows':'earlier rows'}. Confirm ${r.length} is the full list.`}
    if(f==='activity'){const r=csv(file,['date','sent']),sent={};r.forEach((x,i)=>{if(x.date in sent)no(`Row ${i+2}: ${x.date} is listed twice`);if(!x.date.startsWith(year+'-'))no(`Row ${i+2}: "${x.date}" must be a date in ${year}, written YYYY-MM-DD`);sent[x.date]=whole(x.sent,`Row ${i+2}`)});const days=Object.keys(sent).sort(),through=typeof this.flags.through==='string'?this.flags.through:days.at(-1);if(through<days.at(-1))no(`--through ${through} is before the last date, ${days.at(-1)}`);
      const gap=[];for(let t=Date.parse(`${year}-01-01`);t<=Date.parse(through);t+=864e5){const k=new Date(t).toISOString().slice(0,10);if(!(k in sent)&&new Date(t).getUTCDay()%6)gap.push(k)}
      stage('activity',{sampleData:false,through,sent:Object.fromEntries(days.map(k=>[k,sent[k]]))});return `${r.length} days, ${Object.values(sent).reduce((p,q)=>p+q,0).toLocaleString('en-US')} messages, through ${through}.${gap.length?`\nCHECK WITH THE USER: ${gap.length} weekdays are missing and count as zero: ${gap.slice(0,5).join(', ')}${gap.length>5?', ...':''}`:''}`}
    if(f==='operations'){const r=csv(file,['start','end','name','location','summary']),d=load('operations'),old=new Map(d.operations.map(o=>[o.name.toLowerCase(),o])),now=new Set(r.map(x=>x.name.toLowerCase())),lost=d.operations.filter(o=>o.highlight?.image&&!now.has(o.name.toLowerCase()));
      if(lost.length&&!this.flags['drop-photos'])no(`These operations have photos but are not in the CSV: ${lost.map(o=>o.name).join(', ')}.`,'If they were renamed, rename them first with "operation edit". If they should go, add --drop-photos.');
      const ranked=r.some(x=>x.rank);let kept=0;d.operations=r.map((x,i)=>{const h=old.get(x.name.toLowerCase())?.highlight,o={date:x.start,endDate:x.end.toLowerCase()==='ongoing'?'ongoing':x.end||no(`Row ${i+2}: end is empty. Enter a date or "ongoing".`),name:x.name,location:x.location,summary:x.summary};
        if(h&&(x.rank||!ranked)){kept+=!!h.image;o.highlight={...h,...(x.rank&&{rank:whole(x.rank,`Row ${i+2} rank`)}),...(x.photo_title&&{title:x.photo_title}),...(x.result&&{result:x.result})}}
        else if(h?.image&&!this.flags['drop-photos'])no(`Row ${i+2}: "${x.name}" has a photo but no rank in the CSV. Add a rank, or add --drop-photos.`);
        else if(x.rank)o.highlight={rank:whole(x.rank,`Row ${i+2} rank`),title:x.photo_title||x.name,result:x.result||'[Key result in one short line]',image:'',alt:'[Describe the photo]',focus:'50% 50%'};return o});
      await valid('operations',d,{year,exists:()=>true});stage('operations',d);return `${r.length} operations loaded, replacing the whole list. ${kept} photos kept.`}
    if(f==='team'){const r=csv(file,['section','name']),d=load('about'),g=new Map();for(const x of r){if(!g.has(x.section))g.set(x.section,[]);g.get(x.section).push(x.role?{name:x.name,role:x.role}:x.name)}d.sections=[...g].map(([title,members])=>({title,members}));await valid('about',d,{exists:()=>true});stage('about',d);return `${r.length} names in ${g.size} sections, replacing the whole list.`}
    no('Use: import countries | activity | operations | team')},
  theme([k,v]){const key={color:'color',heading:'headingFont',body:'bodyFont'}[k]||no('Use: theme color | heading | body'),d=load('theme');d[key]=v||no('Give a value');stage('theme',d);return `${k} is now ${v}. Run preview and look at every page.`},
};
const node=(...a)=>spawnSync(process.execPath,a,{stdio:'inherit'}).status??1;
const views={
  status(){const left=(v,p='')=>typeof v==='string'?/\[[^\]]+\]/.test(v)?[p]:[]:v&&typeof v==='object'?Object.entries(v).flatMap(([k,x])=>left(x,p?`${p}.${k}`:k)):[];
    const used=new Set(['report','theme','metrics','activity','map','operations',...pages().map(p=>path.basename(p.content,'.json'))]);
    for(const x of names().filter(x=>used.has(x))){const d=load(x),e=problems(x,d),l=left(d),b=[];if(x==='metrics'){const m=Object.entries(d.metrics),s=m.filter(([,v])=>v.sample).map(([k])=>k),g=m.filter(([,v])=>v.suggested).map(([k])=>k);if(s.length)b.push(`sample numbers: ${s.join(', ')}`);if(g.length)b.push(`suggested only: ${g.join(', ')}`)}else if(d.sampleData)b.push('still has sample data');if(d.chart)b.push(...chartTodo(d.chart,load));
      if(l.length)b.push(`${l.length} placeholder${l.length>1?'s':''}: ${l.slice(0,4).join(', ')}${l.length>4?', ...':''}`);console.log(`${e.length?'ERROR':b.length?'to do':'done '}  ${x}${b.map(y=>'\n         '+y).join('')}${e.map(y=>'\n         '+y).join('')}`)}
    const m=places().filter(p=>p!=='logo').filter(p=>{const s=slot(p),d=load(s.f);return (d.photo||s.kind==='operation'||s.kind==='about')&&!s.get(d).image});if(m.length)console.log(`to do  photos\n         missing: ${m.join(', ')}`);
    const off=names().filter(x=>!used.has(x));if(off.length)console.log(`\nNot in the report: ${off.join(', ')}`);const c=changed();console.log(c.length?`Design files changed: ${c.join(', ')}`:'Design files: unchanged')},
  find([...w]){const q=w.join(' ').toLowerCase();if(!q)no('Use: find "words"');let n=0;const go=(f,v,p)=>{if(typeof v==='string'||typeof v==='number'){if(String(v).toLowerCase().includes(q)){n++;console.log(`${f}  ${p}  = ${JSON.stringify(v)}`)}}else if(v&&typeof v==='object')for(const [k,x] of Object.entries(v))go(f,x,p?`${p}.${k}`:k)};for(const f of names())if(f!=='activity')go(f,load(f),'');if(!n)console.log('Not found in content/. Automatic text (dates, legends, page numbers, counts) is worked out from the data.')},
  fields([f,at]){const keys=at2(f,(need(f),at)),t=ruleAt(rules(f),keys)||no(`${f} has no field "${at}"`),d=walk(load(f),keys);const show=(t,v,p)=>{if(t.kind==='any')t=t.of.find(x=>x.kind===(Array.isArray(v)?'list':v&&typeof v==='object'?'object':x.kind))||t;if(t.kind==='object')return Object.entries(t.f).forEach(([k,x])=>show(x,v?.[k],p?`${p}.${k}`:k));if(t.kind==='list'&&v?.length&&v.length<=20)return v.forEach((x,i)=>show(t.of,x,`${p}.${i}`));console.log(`${p}  (${describe(t)}${t.optional?', optional':''})${v===undefined?'':t.kind==='map'?`  ${Object.keys(v).length} entries`:'  = '+JSON.stringify(v).slice(0,90)}`)};show(t,d,at||'')},
  preview([n]){if(n&&!pages().some(p=>p.name===n))no(`No page called "${n}". Choose from: ${pages().map(p=>p.name).join(', ')}`);const s=node('scripts/render.mjs','--letter','--quiet',...(n?[n]:[]));console.log(`Pictures: ${path.resolve('output/pages-letter')}${n?`/${n}*.png`:'/'}`);process.exitCode=s},
  history(){const h=history();console.log(h.length?h.map(x=>`${new Date(x.when).toLocaleString('en-US')}  ${x.message.split('\n')[0]}`).join('\n'):'No changes yet')},
  undo(){console.log(`Undone: ${undo().split('\n')[0]}`)},
  async photos(){const used=new Set();for(const p of places()){const s=slot(p),d=load(s.f),o=s.kind==='operation'||d.photo||s.kind==='logo'?s.get(d):null;if(o?.image)used.add(o.image);const title=s.kind==='operation'?`  ${operation(d,p).name}`:'';console.log(`${p.padEnd(13)} ${o?.image||(o?'(empty)':'(no photo on this page)')}${o?.image&&s.kind!=='logo'?`  crop ${o.focus}`:''}${title}`)}
    const all=fs.existsSync('images')?fs.readdirSync('images',{recursive:true}).map(x=>'images/'+x.replaceAll('\\','/')).filter(x=>/\.(jpe?g|png|webp)$/i.test(x)&&!used.has(x)):[];if(all.length)console.log(`\nNot used on any page: ${all.join(', ')}`)},
  operations(){const d=load('operations'),six=printed(d);numbered(d).forEach((o,i)=>console.log(`${String(i+1).padStart(2)}  ${o.date} to ${o.endDate}  ${o.name}${six.has(o)?`  [photo ${o.highlight.image?'added':'missing'}]`:''}`))},
  pages(){for(const p of pages())console.log(p.name);const off=names().filter(n=>!['report','theme','metrics','activity'].includes(n)&&!pages().some(p=>p.content===`content/${n}.json`));if(off.length)console.log(`\nAvailable to show: ${off.join(', ')}`)},
  check(){const a=node('scripts/render.mjs','--final','--letter','--quiet');if(a){console.log('\nNOT READY. Fix the items above.');process.exitCode=1;return}const b=node('scripts/render.mjs','--final','--quiet');console.log(b?'\nLetter PDFs are ready. The 11x17 version is not; see above.':'\nREADY. All checks passed.');process.exitCode=b},
  lock(_,flags){if(!flags['user-approved'])no('Only after the user has seen and approved a design change. Then add --user-approved');writeLock();console.log('The current design files are now the approved design.')},
};
const LISTS={photo:'photos',operation:'operations',page:'pages'};
const words=line=>{const out=[];let m;const re=/"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+)/g;while((m=re.exec(line)))out.push(m[1]!==undefined?m[1].replace(/\\(["\\])/g,'$1'):m[2]??m[3]);return out};
async function edit(raw){const {args:[cmd,...args],flags}=parse(raw);if(!Object.hasOwn(edits,cmd||''))no(`Unknown command "${cmd}"`);return edits[cmd].call({flags},args,flags)}
const raw=process.argv.slice(2),{args:[cmd,...args],flags}=parse(raw);
try{
  if(!cmd||cmd==='help')console.log(HELP);
  else if(cmd==='batch'){const p=userPath(from,args[0]||'');if(!args[0]||!fs.existsSync(p))no(`File not found: ${args[0]}`);const done=[];for(const [i,l] of readText(p).split(/\r?\n/).entries()){if(!l.trim()||l.trim().startsWith('#'))continue;try{done.push(await edit(words(l)))}catch(e){if(e instanceof Refuse)no(`Line ${i+1}: ${e.message}`);throw e}}if(!done.length)no('The file has no commands');await commit(`batch of ${done.length} changes`);console.log(done.map(x=>'OK. '+x).join('\n'))}
  else if(args[0]==='list'&&LISTS[cmd])await views[LISTS[cmd]]();
  else if(Object.hasOwn(views,cmd)&&!Object.values(LISTS).includes(cmd))await views[cmd](args,flags);
  else if(Object.hasOwn(edits,cmd)){const m=await edit(raw);console.log(await commit(m)?'OK. '+m:'No change: it was already set that way.')}
  else no(`Unknown command "${cmd}". See: help`);
}catch(e){rollback();console.error('NOT CHANGED. '+(e instanceof Refuse?e.message:BLOCKED.test(e.message)?BROWSER:`Unexpected error: ${e.message}`));process.exitCode=1}
