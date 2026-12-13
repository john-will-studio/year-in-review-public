// Each template makes one self-contained piece: a single 8.5 x 11 page (size 'page') or a 17 x 11 spread.
// Default is 11x17. --letter: letter paper. --final: stop on anything unfinished. --probe: only report layout errors. Add a page name to draw just that one.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {PDFDocument} from 'pdf-lib';
import {SCHEMA,check} from './schema.mjs';import {fontCss,recolor,themeErrors} from './theme.mjs';import {changed} from './lock.mjs';import {browser as openBrowser,put} from './system.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root);
const args=process.argv.slice(2),final=args.includes('--final'),all=args.includes('--all-options'),letter=args.includes('--letter'),probe=args.includes('--probe'),quiet=probe||args.includes('--quiet'),asked=args.filter(a=>!a.startsWith('--'));
const say=(...m)=>{if(!quiet)console.log(...m)},found={};
// The helper passes changes it has not saved yet, to check them on the page first.
const staged=process.env.YIR_STAGED?JSON.parse(fs.readFileSync(process.env.YIR_STAGED,'utf8')):{};
const die=m=>{console.error(m);process.exit(1)},read=f=>fs.readFileSync(f,'utf8'),json=f=>{if(staged[f])return structuredClone(staged[f]);try{return JSON.parse(read(f))}catch(e){die(`${f}: ${e.message}`)}};
const report=json('content/report.json');
// An entry is a template name, or {name, template, content} to use one template more than once.
const entry=s=>typeof s==='string'?{name:s,template:s,content:`content/${s}.json`}:s;
// "standalone" lists separate products, such as the placemat. Each gets its own PDF and no page number.
const items=[...report.pages.map(entry),...(report.standalone||[]).map(s=>({...entry(s),alone:true}))];
for(const s of items){if(!s.name||!s.template||!s.content)die('Each entry needs name, template and content');if(!fs.existsSync(`templates/${s.template}/template.mjs`))die(`No template called "${s.template}" in templates/`);if(!fs.existsSync(s.content))die(`Missing ${s.content}`)}
if(new Set(items.map(s=>s.name)).size<items.length)die('Two entries share a name in content/report.json');
for(const a of asked)if(!items.some(s=>s.name===a))die(`No page called "${a}". Choose from: ${items.map(s=>s.name).join(', ')}`);
const b64=f=>fs.readFileSync(f).toString('base64');
const theme=json('content/theme.json'),start=[];check(report,SCHEMA.report,'report',start);check(theme,SCHEMA.theme,'theme',start);if(!start.length)start.push(...themeErrors(theme));if(start.length)die('NOT READY:\n- '+start.join('\n- '));
const fonts=fontCss(theme),paint=recolor(theme.color);
const img=p=>`data:image/${{'.png':'png','.webp':'webp'}[path.extname(p).toLowerCase()]||'jpeg'};base64,${b64(path.resolve(root,p))}`;
const placeholders=(v,p='')=>typeof v==='string'?(/\[[^\]]+\]/.test(v)?[`${p}: ${v}`]:[]):v&&typeof v==='object'?Object.entries(v).flatMap(([k,x])=>placeholders(x,p?`${p}.${k}`:k)):[];
const data=n=>json(`content/${n}.json`);
// Files are overwritten in place, never deleted and recreated, so a PDF viewer that is already open can refresh.
fs.mkdirSync('output/pages',{recursive:true});const written=new Set();
const browser=await openBrowser(),book=await PDFDocument.create();let failed=false,next=report.firstPage;
const design=changed();if(design.length){const m=`Design files changed: ${design.join(', ')}. Undo the change, or if the user approved it run: node scripts/yir.mjs lock --user-approved`;if(final){failed=true;console.error('design is NOT READY:\n- '+m)}else say('Note:',m)}
const reportTodo=placeholders(report).map(x=>'placeholder left in report.json '+x);
if(reportTodo.length){if(final){failed=true;console.error('report is NOT READY:\n- '+reportTodo.join('\n- '))}else say(`report: ${reportTodo.length} item(s) still to replace.`)}
// First pass: work out which page each item starts on.
const onePage=t=>t.size==='page'||letter&&t.letter,dir=letter?'output/pages-letter':'output/pages';fs.mkdirSync(dir,{recursive:true});
const size=letter?'-letter':'-11x17',whole=all?'output/all-options.pdf':`output/year-in-review${size}.pdf`;
const pageOf={};
for(const s of items){s.t=await import(`../templates/${s.template}/template.mjs`);if(!s.alone){pageOf[s.name]=next;next+=onePage(s.t)?1:2}}
next=report.firstPage;
for(const s of items){
  const t=s.t,c=json(s.content),todo=[...placeholders(c).map(x=>'placeholder left in '+x),...t.unfinished(c,data),...(t.uses||[]).filter(u=>data(u).sampleData||placeholders(data(u)).length).map(u=>`content/${u}.json still has sample data or placeholders`)];const single=onePage(t),wide=letter&&!!t.letter;let bad=false;
  for(const variant of all?t.allVariants:t.variants(c)){
    const errors=[],ctx={letter:letter&&!!t.letter,variant,final,img,year:report.year,reportName:report.reportName,pageOf,data,self:s.name,exists:p=>fs.existsSync(path.resolve(root,p)),pages:single?[next]:[next,next+1]};
    const rule=SCHEMA[s.template];if(rule)check(c,rule,s.name,errors);else errors.push(`no rules for "${s.template}" in scripts/schema.mjs`);
    for(const u of t.uses||[])check(data(u),SCHEMA[u],u,errors);
    if(!errors.length)t.validate(c,errors,ctx);if(final)errors.push(...todo);
    if(!single&&!s.alone&&next%2){const m=`${s.name} is a two-page spread but starts on page ${next}, so its halves would not face each other. Reorder "pages" or change firstPage in content/report.json.`;if(final)errors.push(m);else say('Note:',m)}
    if(!errors.length){
      const body=t.html(c,variant,ctx);
      if(!asked.length||asked.includes(s.name)){
        const out=`${dir}/${t.allVariants.length===1?s.name:`${s.name}-${variant}`}`;
        const page=await browser.newPage({viewport:wide?{width:1056,height:816}:{width:single?816:1632,height:1056},deviceScaleFactor:1.5});
        await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><title>${s.name}</title><style>${fonts}${paint(read('templates/shared/base.css')+read(`templates/${s.template}/styles.css`))}</style><body>${body.replace(/(fill|stroke|background)(="|:)(#[0-9a-f]{6})/gi,(m,p,q,h)=>p+q+paint(' '+h).trim())}</body></html>`);
        await page.evaluate(()=>document.fonts.ready);
        const r=await page.evaluate(t.layout);errors.push(...r.errors);if(!probe&&!final)r.notes.forEach(n=>console.log('Note:',n));
        if(!probe)await page.screenshot({path:out+'.png'});written.add(path.basename(out)+'.png').add(path.basename(out)+'.pdf');
        const pdf=await page.pdf({width:wide?'11in':single?'8.5in':'17in',height:wide?'8.5in':'11in',printBackground:true});await page.close();
        const doc=await PDFDocument.load(pdf);if(doc.getPageCount()>1)errors.push('runs past one sheet');
        if(probe);else if(letter&&!single)for(const x of [0,612]){const [p]=await book.copyPages(doc,[0]);p.setMediaBox(x,0,612,792);p.setCropBox(x,0,612,792);book.addPage(p)}
        else if(!s.alone||all)(await book.copyPages(doc,[0])).forEach(p=>book.addPage(p));
        if(!probe&&s.alone&&!(final&&errors.length))put(`output/${s.name}${size}.pdf`,pdf),console.log(`Wrote output/${s.name}${size}.pdf`);
        if(!probe)put(out+'.pdf',pdf),say(`Wrote ${out}.pdf`);
      }
    }
    if(errors.length&&(!asked.length||asked.includes(s.name))){bad=failed=true;(found[s.name]??=[]).push(...errors);if(!probe)console.error(`\n${s.name} (${variant}) is NOT READY:\n- ${errors.join('\n- ')}`)}
  }
  if(!bad&&todo.length&&(!asked.length||asked.includes(s.name)))say(`${s.name}: draft only, ${todo.length} item(s) still to replace.`);
  if(!s.alone)next+=single?1:2;
  else if(final&&bad)fs.rmSync(`output/${s.name}${size}.pdf`,{force:true});
}
await browser.close();
if(probe){console.log('PROBE '+JSON.stringify(found));process.exit(0)}
// The 11x17 report puts single pages side by side: even numbers on the left half, odd on the right.
async function sheets(){const out=await PDFDocument.create();let n=report.firstPage,sheet=null;
  for(const p of book.getPages()){const e=await out.embedPage(p),two=p.getWidth()>700;if(two||!sheet||n%2===0)sheet=out.addPage([1224,792]);sheet.drawPage(e,{x:two||n%2===0?0:612,y:0});n+=two?2:1;if(two)sheet=null}return out}
if(!asked.length&&book.getPageCount()&&!(final&&failed)){const out=letter||all?book:await sheets();out.setTitle(report.reportName);put(whole,await out.save());console.log('Wrote',whole)}
// After a full run, clear out single-page files for pages or layouts no longer in use, and a full report that failed its checks.
if(!asked.length){for(const f of fs.readdirSync(dir))if(!written.has(f))fs.rmSync(dir+'/'+f);if(final&&failed)fs.rmSync(whole,{force:true})}
process.exit(failed?1:0);
