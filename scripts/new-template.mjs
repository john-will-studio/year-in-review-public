// npm run new -- <name>
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'));
const n=process.argv[2],stop=m=>{console.error(m);process.exit(1)};
if(!/^[a-z][a-z0-9-]*$/.test(n||''))stop('Usage: npm run new -- name   (lowercase letters, numbers, dashes)');
if(n==='shared'||fs.existsSync(`templates/${n}`)||fs.existsSync(`content/${n}.json`))stop(`"${n}" already exists`);
fs.mkdirSync(`templates/${n}`);
for(const f of ['template.mjs','styles.css'])fs.writeFileSync(`templates/${n}/${f}`,fs.readFileSync(`templates/_starter/${f}`,'utf8').replaceAll('__NAME__',n));
fs.copyFileSync('templates/_starter/content.json',`content/${n}.json`);
const f='content/report.json',r=JSON.parse(fs.readFileSync(f));r.pages.push(n);fs.writeFileSync(f,JSON.stringify(r,null,2)+'\n');
console.log(`Created templates/${n}/ and content/${n}.json, and added "${n}" to the report. Next: add its fields to scripts/schema.mjs, then npm run draft -- ${n}`);
