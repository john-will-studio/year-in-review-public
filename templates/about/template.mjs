// "About": full-page photo on the left, team names by section on the right. content/about.json in, one spread out.
import {esc} from '../shared/esc.mjs';
export const size='spread',allVariants=['about'],variants=()=>['about'];
const person=m=>typeof m==='string'?{name:m}:m;

export function validate(c,errors,{final,exists}){
  if(!c.title)errors.push('title is missing');
  if(!c.sections?.length)return errors.push('sections is empty');
  for(const s of c.sections){const seen=new Set();
    if(!s.title)errors.push('A section has no title');
    if(!s.members?.length){errors.push(`${s.title}: no members. Add names, or delete the section.`);continue}
    for(const m of s.members){const n=person(m).name?.trim();if(!n)errors.push(`${s.title}: a member has no name`);else if(seen.has(n.toLowerCase()))errors.push(`${s.title}: "${n}" is listed twice`);seen.add(n?.toLowerCase())}}
  if(c.photo?.image&&!exists(c.photo.image))errors.push(`image not found: ${c.photo.image}`);else if(final&&!c.photo?.image)errors.push('photo missing');
}
export const unfinished=()=>[];

export function html(c,variant,{img}){
  const p=c.photo||{};
  // Names print in the order given. People with a role get their own line; the rest run on, separated by commas.
  const section=s=>{const groups=[];for(const m of s.members.map(person)){if(!m.role&&groups.length&&!groups.at(-1)[0].role)groups.at(-1).push(m);else groups.push([m])}
    return `<section><h2>${esc(s.title)}</h2>${groups.map(g=>g[0].role?`<p><b>${esc(g[0].role)}</b> ${esc(g[0].name)}</p>`:`<p>${g.map((m,i)=>`<span>${esc(m.name)}${i<g.length-1?',':''}</span>`).join(' ')}</p>`).join('')}</section>`};
  return `<main class="spread about"><section class="page pic">${p.image?`<img src="${img(p.image)}" alt="${esc(p.alt)}" style="object-position:${esc(p.focus||'50% 50%')}">`:'<div class="ph">Photo</div>'}${p.caption||p.credit?`<p class="cap">${p.caption?`<b>${esc(p.caption)}</b>`:''}${p.credit?`<i>© ${esc(p.credit)}</i>`:''}</p>`:''}</section>
<section class="page who"><h1>${esc(c.title)}</h1><div class="names">${c.sections.map(section).join('')}</div></section></main>`;
}

// Runs in the browser: uses the largest text that fits the page, and reports what does not.
export function layout(){
  const errors=[],box=document.querySelector('.names');let pt=11;
  for(;pt>=8;pt-=.25){box.style.fontSize=pt+'pt';if(box.scrollHeight<=box.clientHeight+1)break}
  if(pt<8)errors.push('Too many names for this page. Ask the user which sections or names to leave out');
  for(const e of document.querySelectorAll('.names span'))if(e.offsetWidth>box.clientWidth)errors.push('Too long: '+e.innerText);
  for(const e of document.querySelectorAll('img'))if(!e.naturalWidth)errors.push('Photo could not be read: '+e.alt);
  const cap=document.querySelector('.cap');if(cap&&cap.offsetHeight>110)errors.push('Photo caption too long');
  return {errors,notes:[]};
}
