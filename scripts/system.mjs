// Differences between Windows, Mac and Linux are handled here.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {chromium} from 'playwright';
// Use the browser from "npm run setup". If it is missing, use Edge (part of Windows) or Chrome.
export async function browser(){let first;for(const channel of [undefined,'msedge','chrome'])try{return await chromium.launch(channel?{channel}:{})}catch(e){first??=e}throw first}
// Windows locks a PDF while Acrobat has it open.
export function put(file,data){try{fs.writeFileSync(file,data)}catch(e){if(['EBUSY','EPERM','EACCES'].includes(e.code)){console.error(`Could not save ${file}. It is probably open in another program. Close it and run this again.`);process.exit(1)}throw e}}
// Excel and PowerShell on Windows save text in several encodings.
export function readText(file){const b=fs.readFileSync(file);if(b[0]===0xff&&b[1]===0xfe)return new TextDecoder('utf-16le').decode(b);if(b[0]===0xfe&&b[1]===0xff)return new TextDecoder('utf-16be').decode(b);try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('windows-1252').decode(b)}}
export const userPath=(from,p)=>path.resolve(from,String(p).replace(/^~(?=[\\/])/,()=>os.homedir()));
