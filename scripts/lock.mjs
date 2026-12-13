// Fingerprints the design files, so the final build can refuse if one was changed without the user's approval.
import fs from 'node:fs';import {createHash} from 'node:crypto';
const FILE='design.lock.json',walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.name.startsWith('.')?[]:e.isDirectory()?walk(`${d}/${e.name}`):[`${d}/${e.name}`]);
const now=()=>Object.fromEntries([...walk('templates'),...walk('scripts'),'package.json','package-lock.json'].sort().map(f=>[f,createHash('sha256').update(fs.readFileSync(f,'utf8').replaceAll('\r\n','\n')).digest('hex').slice(0,16)]));
export const writeLock=()=>fs.writeFileSync(FILE,JSON.stringify(now(),null,1)+'\n');
export function changed(){if(!fs.existsSync(FILE))return ['design.lock.json is missing'];const a=JSON.parse(fs.readFileSync(FILE,'utf8')),b=now();return [...new Set([...Object.keys(a),...Object.keys(b)])].filter(f=>a[f]!==b[f])}
