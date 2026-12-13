// One color and two fonts, set in content/theme.json. Every blue in the design is a shade of the main color.
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
const BASE='#0f55a8',req=createRequire(import.meta.url);
const rgb=h=>{h=h.slice(1);if(h.length===3)h=[...h].map(c=>c+c).join('');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4,gam=c=>c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055;
const toLch=h=>{const [r,g,b]=rgb(h).map(lin),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b),A=1.9779984951*l-2.428592205*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.808675766*s;return [.2104542553*l+.793617785*m-.0040720468*s,Math.hypot(A,B),Math.atan2(B,A)]};
const toHex=([L,C,H])=>{for(;;C*=.97){const A=C*Math.cos(H),B=C*Math.sin(H),l=(L+.3963377774*A+.2158037573*B)**3,m=(L-.1055613458*A-.0638541728*B)**3,s=(L-.0894841775*A-1.291485548*B)**3,o=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];if(C<.002||o.every(c=>c>-.002&&c<1.002))return '#'+o.map(c=>Math.round(gam(Math.min(1,Math.max(0,c)))*255).toString(16).padStart(2,'0')).join('')}};
export const contrast=(a,b='#ffffff')=>{const y=h=>{const [r,g,c]=rgb(h).map(lin);return .2126*r+.7152*g+.0722*c},[p,q]=[y(a),y(b)].sort((m,n)=>n-m);return (p+.05)/(q+.05)};
// Keep each shade's lightness, so text stays as readable as in the original, and swap the hue.
export function recolor(color){
  if(color.toLowerCase()===BASE)return x=>x;
  const [,c0,h0]=toLch(BASE),[,c1,h1]=toLch(color),f=hex=>{if(hex.toLowerCase()===BASE)return color;const [L,C,H]=toLch(hex),off=Math.abs(Math.atan2(Math.sin(H-h0),Math.cos(H-h0)));return C<.006||off>.9?hex:toHex([L,C*Math.min(1.3,c1/c0),h1+(H-h0)*.3])};
  return text=>text.replace(/(fill="|stroke="|[:\s(,])(#[0-9a-f]{6}|#[0-9a-f]{3})\b/gi,(_,p,h)=>p+f(h)).replace(/rgba\((\d+),(\d+),(\d+),/g,(m,...v)=>{const h=f('#'+v.slice(0,3).map(x=>(+x).toString(16).padStart(2,'0')).join(''));return `rgba(${rgb(h).map(x=>Math.round(x*255)).join(',')},`});
}
const file=(pkg,s,w,st)=>path.join(path.dirname(req.resolve(`@fontsource/${pkg}/package.json`)),'files',`${pkg}-${s}-${w}-${st}.woff2`);
const NEED={heading:[[400,'normal'],[500,'normal'],[600,'normal'],[700,'normal']],body:[[400,'normal'],[400,'italic'],[700,'normal'],[700,'italic']]};
export function fontProblem(role,pkg){try{req.resolve(`@fontsource/${pkg}/package.json`)}catch{return `font "${pkg}" is not installed`}const miss=NEED[role].filter(([w,st])=>!fs.existsSync(file(pkg,'latin',w,st)));return miss.length?`font "${pkg}" has no ${miss.map(m=>m.join(' ')).join(', ')}`:null}
// The styles always say "Montserrat" for headings and "Source Sans 3" for body text; this decides what those names load.
export function fontCss({headingFont,bodyFont}){
  return [['Montserrat',headingFont,'heading'],['Source Sans 3',bodyFont,'body']].flatMap(([fam,pkg,role])=>NEED[role].flatMap(([w,st])=>['latin-ext','latin'].filter(s=>fs.existsSync(file(pkg,s,w,st))).map(s=>`@font-face{font-family:'${fam}';font-weight:${w};font-style:${st};src:url(data:font/woff2;base64,${fs.readFileSync(file(pkg,s,w,st)).toString('base64')}) format('woff2');unicode-range:${s==='latin'?'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122':'U+0100-0130,U+0132-0151,U+0154-024F,U+1E00-1EFF'}}`))).join('');
}
export function themeErrors(t){return [['heading',t.headingFont],['body',t.bodyFont]].map(([r,p])=>fontProblem(r,p)).concat(contrast(t.color)<4.5?`color ${t.color} is too light: white text on it would be hard to read (contrast ${contrast(t.color).toFixed(1)}, needs 4.5)`:null).filter(Boolean)}
