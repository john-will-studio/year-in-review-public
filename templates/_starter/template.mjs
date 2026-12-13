// Starter template. See EXTENDING.md.
import {esc} from '../shared/esc.mjs';
// 'page' = one 8.5 x 11 in page. 'spread' = two facing pages, 17 x 11 in.
export const size='page';
// Design options. variants: the one this content asks for. allVariants: every one, for "npm run options".
export const allVariants=['__NAME__'],variants=()=>['__NAME__'];

// Push a plain-English message for anything that would print wrong.
export function validate(c,errors,{final,year,exists}){
  if(!c.title)errors.push('title is missing');
}
// Anything still unfinished besides [bracketed] text, which is found automatically.
export const unfinished=c=>[];

// Return one <main>. pages holds the page number, or both numbers for a spread. img(path) embeds a photo.
// For a spread: <main class="spread __NAME__"><section class="page">...</section><section class="page">...</section></main>
export function html(c,variant,{img,year,reportName,pages}){
  return `<main class="page __NAME__"><h1>${esc(c.title)}</h1><p>${esc(c.body)}</p><p class="foot">${esc(reportName)} · ${pages[0]}</p></main>`;
}

// Runs in the browser on the page. Report text that does not fit. Cannot use anything defined above.
export function layout(){
  const errors=[];
  for(const p of document.querySelectorAll('.page'))if(p.scrollHeight>p.clientHeight+1)errors.push('Text runs off the page');
  return {errors,notes:[]};
}
