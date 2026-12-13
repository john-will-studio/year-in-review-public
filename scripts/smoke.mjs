// npm test: checks that everything works on this computer. Uses a temporary copy filled with made-up content; your content is not touched.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import {PDFDocument} from 'pdf-lib';import {browser} from './system.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dir=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'yir-test-')),'copy with spaces');let failed=0;
const test=(name,ok,info='')=>{if(!ok)failed++;console.log(`${ok?'PASS':'FAIL'}  ${name}${ok||!info?'':'\n      '+info.trim().split('\n').slice(0,12).join('\n      ')}`)};
console.log(`${os.type()} ${os.release()} ${os.arch()}, Node ${process.version}`);
fs.mkdirSync(dir);for(const f of fs.readdirSync(root))if(!['node_modules','output','.git','.history'].includes(f))fs.cpSync(path.join(root,f),path.join(dir,f),{recursive:true});
fs.symlinkSync(path.join(root,'node_modules'),path.join(dir,'node_modules'),'junction');
const run=(...a)=>{const r=spawnSync(process.execPath,['scripts/yir.mjs',...a],{cwd:dir,encoding:'utf8',env:{...process.env,INIT_CWD:''}});return {ok:r.status===0,out:(r.stdout||'')+(r.stderr||'')}};
const yes=(name,...a)=>{const r=run(...a);test(name,r.ok,r.out)},nope=(name,want,...a)=>{const r=run(...a);test(name,!r.ok&&r.out.includes('NOT CHANGED')&&r.out.includes(want),r.out)};
const put=(f,d)=>{const p=path.join(dir,f);fs.writeFileSync(p,d);return p},get=f=>JSON.parse(fs.readFileSync(path.join(dir,'content',f+'.json'),'utf8')),save=(f,d)=>put(`content/${f}.json`,JSON.stringify(d,null,2));
let b;try{b=await browser();test(`Browser starts (${b.version()})`,true)}catch(e){test('Browser starts',false,e.message);console.log('\nRun "npm run setup", or install Edge or Chrome.');process.exit(1)}
const page=await b.newPage({viewport:{width:2000,height:2600}});await page.setContent('<body style="margin:0;height:100vh;background:linear-gradient(#e0a060,#305080)">');const jpg=put('My Photo (1).jpg',await page.screenshot({type:'jpeg'}));await page.setViewportSize({width:300,height:200});const tiny=put('tiny.jpg',await page.screenshot({type:'jpeg'}));await b.close();
test('Design lock matches',run('status').out.includes('Design files: unchanged'),run('status').out);
// Fill every placeholder with plain text.
for(const f of fs.readdirSync(path.join(dir,'content')).map(x=>x.slice(0,-5))){const fill=v=>typeof v==='string'?v.replace(/\[[^\]]*\]/g,'Test text'):Array.isArray(v)?v.map(fill):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,fill(x)])):v;const d=fill(get(f));
  if(f==='operations')d.operations.forEach((o,i)=>o.name=`Operation ${String.fromCharCode(65+i)}`);if(f==='about')d.sections.forEach((s,i)=>s.members=s.members.map((m,j)=>`Person ${i}-${j}`));save(f,d)}
yes('Name a principle','principle','2','Reach');test('The name is used everywhere',['contents','placemat','principle-2'].every(f=>JSON.stringify(get(f)).includes('Reach'))&&get('contents').entries.some(e=>e.title==='Reach')&&get('placemat').pillars.some(p=>p.title==='Reach'));
yes('Change text','set','tempo','title','Our tempo');yes('Undo','undo');yes('Accented name','person','add','Security','Zoë Núñez');test('Accents saved correctly',JSON.stringify(get('about')).includes('Zoë Núñez'));
yes('Color with #','theme','color','#1f5f3f');yes('Undo color','undo');
nope('Refuses a misspelled field','no field','set','tempo','sumary','x');nope('Refuses text that does not fit','Title too long','set','contents','title','W'.repeat(30));nope('Refuses a small photo','blurry','photo','set','about',tiny,'--alt','x');
yes('Add a photo','photo','set','about',jpg,'--alt','Test','--crop','top');yes('Crop with percent signs','photo','crop','about','50% 20%');
for(const p of ['principle-1','principle-2','principle-3','principle-4'])yes(`Photo on ${p}`,'photo','set',p,jpg,'--alt','Test');
for(const l of run('operation','list').out.split('\n').filter(l=>l.includes('[photo missing]')))yes(`Photo on operation ${l.trim().split(' ')[0]}`,'photo','set','operation-'+l.trim().split(' ')[0],jpg,'--alt','Test');
yes('Logo on the front page and placemat','photo','set','logo',jpg);
// Your own photos can be left over here, because the test replaces them in its copy.
const photos=run('photo','list').out,stray=(photos.split('Not used on any page: ')[1]||'').trim().split(', ').filter(x=>x&&!fs.existsSync(path.join(root,x)));test('Photo list has no stray files',!stray.length,photos);
yes('Import countries (Windows line endings)','import','countries',put('c.csv','﻿Country,Count\r\nKenya,20\r\n"Korea, Republic of",4\r\nHaiti,9\r\nIndia,2\r\nPeru,1\r\n'));
const year=get('report').year;yes('Import daily messages','import','activity',put('a.csv','date,sent\r\n'+[...Array(340)].map((_,i)=>new Date(Date.UTC(year,0,1+i)).toISOString().slice(0,10)+','+(100+i)).join('\r\n')));
yes('Batch file in UTF-16, as PowerShell writes it','batch',put('m.txt',Buffer.from('﻿'+Object.entries(get('metrics').metrics).filter(([,m])=>!m.from).map(([k,m])=>`metric ${k} ${m.value} --source "test"`).join('\r\n'),'utf16le')));
// Charts have to add up to the number they break down.
nope('Refuses a chart that does not add up','adds up to','chart','months','principle-1','tickets-serviced','--title','By month','--values','1 2 3');
{const m=get('metrics').metrics,split=n=>[...Array(11).fill(Math.floor(n/12)),n-11*Math.floor(n/12)].join(' '),pv=m['page-visits'].value;
yes('Monthly chart','chart','months','principle-1','tickets-serviced','--title','By month','--values',split(m['tickets-serviced'].value));yes('Second monthly chart','chart','months','principle-4','travel-organized','--title','By month','--values',split(m['travel-organized'].value));
yes('Chart of parts','chart','parts','principle-3','page-visits','--title','By tool','--values',`Tool A=${pv-10}; Tool B=10`);yes('Chart by continent','chart','continents','principle-2')}
yes('Final check builds everything','check');
for(const [f,n,w,h] of [['year-in-review-letter',11],['placemat-letter',1,792,612],['year-in-review-11x17',7,1224,792],['placemat-11x17',1,1224,792]]){try{const d=await PDFDocument.load(fs.readFileSync(path.join(dir,'output',f+'.pdf'))),p=d.getPage(0);test(`${f}.pdf has ${n} page${n>1?'s':''}`,d.getPageCount()===n&&(!w||Math.round(p.getWidth())===w&&Math.round(p.getHeight())===h),`${d.getPageCount()} pages, ${p.getWidth()} x ${p.getHeight()}`)}catch(e){test(`${f}.pdf exists`,false,e.message)}}
console.log(`\n${failed?`${failed} FAILED`:'ALL PASSED'}. Look at the test PDFs: ${path.join(dir,'output')}`);process.exit(failed?1:0);
