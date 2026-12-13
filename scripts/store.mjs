// Reads and writes content/. Changes are staged, checked against the rules and the real page layout, and only then saved.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';
import {SCHEMA,check} from './schema.mjs';import {themeErrors} from './theme.mjs';
export class Refuse extends Error{}
export const no=(...m)=>{throw new Refuse(m.join('\n'))};
export const BLOCKED=/browserType\.launch|Executable doesn't exist|sandbox|MachPort/i,BROWSER='The pages could not be drawn, because the browser is missing or blocked. Run "npm run setup" once. If that is done, run this command outside the sandbox (ask the user to allow it).';
const HISTORY='.history',KEEP=50,staged=new Map(),photos=new Set(),file=f=>`content/${f}.json`;
const disk=f=>fs.existsSync(file(f))?JSON.parse(fs.readFileSync(file(f),'utf8')):undefined;
export const exists=f=>fs.existsSync(file(f));
export const load=f=>structuredClone(staged.get(f)??disk(f));
export const stage=(f,d)=>staged.set(f,d);
export const newPhoto=f=>photos.add(f);
export const names=()=>fs.readdirSync('content').filter(x=>x.endsWith('.json')).map(x=>x.slice(0,-5));
export const pages=()=>{const r=load('report');return [...r.pages,...(r.standalone||[])].map(e=>typeof e==='string'?{name:e,template:e,content:file(e)}:e)};
const templateOf=f=>pages().find(p=>p.content===file(f))?.template||(SCHEMA[f]?f:exists(f)&&load(f).hero?'pillar':f);
export const rules=f=>SCHEMA[templateOf(f)];
export function problems(f,d){const e=[],t=rules(f);if(!t)return [`${f} has no rules in scripts/schema.mjs`];check(d,t,f,e);if(f==='theme'&&!e.length)e.push(...themeErrors(d));return e}
export function rollback(){staged.clear();for(const p of photos)fs.rmSync(p,{force:true});photos.clear()}

// Lay out the affected pages in a browser without saving anything. Returns {page: [errors]}.
const probe=(mode,names,stagedFile)=>new Promise((ok,bad)=>{const p=spawn(process.execPath,['scripts/render.mjs','--probe',...mode,...names],{env:{...process.env,YIR_STAGED:stagedFile||''}});let out='',err='';p.stdout.on('data',x=>out+=x);p.stderr.on('data',x=>err+=x);p.on('close',()=>{const l=out.split('\n').find(x=>x.startsWith('PROBE '));l?ok(JSON.parse(l.slice(6))):bad(new Refuse(BLOCKED.test(err)?BROWSER:err.trim().split('\n').slice(0,4).join('\n')||'The pages could not be drawn'))})});
const both=async(names,f)=>{const [a,b]=await Promise.all([probe(['--letter'],names,f),probe([],names,f)]),all=new Set();for(const [tag,r] of [['',a],[' (11x17)',b]])for(const [p,e] of Object.entries(r))for(const x of e)if(!(tag&&a[p]?.includes(x)))all.add(`${p}${tag}: ${x}`);return all};
async function affected(){if(['report','theme'].some(f=>staged.has(f)))return pages().map(p=>p.name);
  const hit=[];for(const p of pages()){const t=await import(`../templates/${p.template}/template.mjs`);if([...staged.keys()].some(f=>file(f)===p.content||(t.uses||[]).includes(f)))hit.push(p.name)}return hit}

export async function commit(message){
  const before={},after={};for(const [f,d] of staged){const old=disk(f);if(JSON.stringify(old)!==JSON.stringify(d)){before[f]=old??null;after[f]=d}else staged.delete(f)}
  if(!staged.size){photos.clear();return false}
  const bad=[];for(const [f,d] of staged){const was=new Set(before[f]?problems(f,before[f]):[]);bad.push(...problems(f,d).filter(e=>!was.has(e)))}
  if(bad.length)no(...bad.map(e=>'- '+e));
  const hit=await affected();
  if(hit.length){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'yir-')),tmp=path.join(dir,'staged.json');
    try{fs.writeFileSync(tmp,JSON.stringify(Object.fromEntries([...staged].map(([f,d])=>[file(f),d]))));const now=await both(hit,tmp);
      if(now.size){const was=await both(hit.filter(n=>{const r=disk('report');return [...r.pages,...(r.standalone||[])].some(e=>(e.name||e)===n)}));const fresh=[...now].filter(e=>!was.has(e));if(fresh.length)no('The page would not print correctly:',...fresh.map(e=>'- '+e))}}
    finally{fs.rmSync(dir,{recursive:true,force:true})}}
  fs.mkdirSync(HISTORY,{recursive:true});const log=fs.readdirSync(HISTORY).sort(),n=String((parseInt(log.at(-1))||0)+1).padStart(6,'0');
  fs.writeFileSync(`${HISTORY}/${n}.json`,JSON.stringify({when:new Date().toISOString(),message,before,after}));for(const x of log.slice(0,Math.max(0,log.length+1-KEEP)))fs.rmSync(`${HISTORY}/${x}`);
  for(const [f,d] of staged)write(f,d);staged.clear();photos.clear();return true;
}
const write=(f,d)=>{fs.writeFileSync(file(f)+'.tmp',JSON.stringify(d,null,2)+'\n');fs.renameSync(file(f)+'.tmp',file(f))};
export function undo(){
  const last=fs.existsSync(HISTORY)?fs.readdirSync(HISTORY).sort().at(-1):null;if(!last)no('There is nothing to undo.');
  const h=JSON.parse(fs.readFileSync(`${HISTORY}/${last}`,'utf8'));
  for(const f of Object.keys(h.after))if(JSON.stringify(disk(f))!==JSON.stringify(h.after[f]))no(`content/${f}.json was edited outside the helper after "${h.message}", so undoing would lose that edit.`);
  for(const [f,d] of Object.entries(h.before))d===null?fs.rmSync(file(f)):write(f,d);fs.rmSync(`${HISTORY}/${last}`);return h.message;
}
export const history=()=>fs.existsSync(HISTORY)?fs.readdirSync(HISTORY).sort().reverse().slice(0,10).map(x=>JSON.parse(fs.readFileSync(`${HISTORY}/${x}`,'utf8'))):[];
