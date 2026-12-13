// Prepares a photo for print: fixes rotation, checks sharpness, shrinks very large files, and removes hidden data such as GPS.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';
import {no} from './store.mjs';import {browser as openBrowser} from './system.mjs';
// Printed size of each kind of photo, in inches.
export const SIZE={about:[8.5,11],pillar:[3.7,4.7],operation:[3.7,2.9],overview:[7.5,2.3],logo:null};
const MIN_DPI=130;
export async function prepare(src,kind,dir){
  if(!fs.existsSync(src)||!fs.statSync(src).isFile())no(`File not found: ${src}`);
  let buf=fs.readFileSync(src);const tag=buf.toString('latin1',4,12);
  if(/^ftyp(hei|hev|mif|msf)/.test(tag)){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'yir-')),out=path.join(dir,'p.jpg'),r=spawnSync('sips',['-s','format','jpeg',src,'--out',out]);const ok=r.status===0&&fs.existsSync(out);if(ok)buf=fs.readFileSync(out);fs.rmSync(dir,{recursive:true,force:true});if(!ok)no('This is an iPhone HEIC photo, which can only be converted on a Mac. On Windows, open it in Photos, choose Save as, pick JPG, and use that file.')}
  const type=buf.readUInt32BE(0)===0x89504e47?'png':buf[0]===255&&buf[1]===216?'jpeg':buf.toString('latin1',8,12)==='WEBP'?'webp':no('Not a photo this can read. Use JPG, PNG, WebP or HEIC.');
  const logo=kind==='logo',browser=await openBrowser();let r;
  try{const page=await browser.newPage();r=await page.evaluate(async({url,logo})=>{const i=new Image();i.src=url;try{await i.decode()}catch{return null}
    const w=i.naturalWidth,h=i.naturalHeight,k=Math.min(1,(logo?1500:3300)/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const x=c.getContext('2d');if(!logo){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);let pale=false;if(logo){const d=x.getImageData(0,0,c.width,c.height).data;let seen=0,light=0;for(let p=0;p<d.length;p+=16)if(d[p+3]>100){seen++;if(Math.min(d[p],d[p+1],d[p+2])>225)light++}pale=!seen||light/seen>.985}return {w,h,pale,data:c.toDataURL(logo?'image/png':'image/jpeg',.9)}},{url:`data:image/${type};base64,${buf.toString('base64')}`,logo})}finally{await browser.close()}
  if(!r)no('The photo file is damaged and cannot be opened.');
  if(logo){const dpi=72*Math.max(r.w/260,r.h/88);if(dpi<MIN_DPI)no(`The logo is ${r.w} x ${r.h} pixels, which would print blurry. Use one at least ${Math.ceil(r.w*MIN_DPI/dpi)} pixels wide.`);if(r.pale)no('This logo is white, or nearly all white, so it would not show on the white page. Use the version in color or black.')}
  else{const [W,H]=SIZE[kind],dpi=Math.min(r.w/W,r.h/H);if(dpi<MIN_DPI)no(`The photo is ${r.w} x ${r.h} pixels, which would print blurry there. It needs at least ${Math.ceil(W*MIN_DPI)} x ${Math.ceil(H*MIN_DPI)}. Use the original file, not a screenshot or a copy from a chat.`)}
  const out=Buffer.from(r.data.split(',')[1],'base64'),name=path.basename(src,path.extname(src)).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'photo';
  const to=`images/${dir}/${name}-${createHash('sha256').update(out).digest('hex').slice(0,6)}.${logo?'png':'jpg'}`,isNew=!fs.existsSync(to);
  if(isNew){fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,out)}
  return {to,isNew,w:r.w,h:r.h};
}
