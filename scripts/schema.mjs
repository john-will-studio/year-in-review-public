// The rulebook for every content file: which fields exist, what type they are, and how long they can be.
// Anything not listed here is an error, so a misspelled field can never be dropped silently.
const T=(kind,x={})=>({kind,...x});
export const opt=t=>({...t,optional:true});
const s=max=>T('text',{max}),n=T('number'),int=(min=0)=>T('whole number',{min}),b=T('true/false'),d=T('date'),one=(...v)=>T('choice',{v}),o=f=>T('object',{f}),a=(of,min,max)=>T('list',{of,min,max}),map=(of,key)=>T('map',{of,key}),any=(...of)=>T('any',{of}),img=T('image'),id=T('id');
const photo=o({image:img,alt:s(200),focus:opt(T('crop')),caption:opt(s(180)),credit:opt(s(60))});
const pillarPhoto=o({image:img,alt:s(200),focus:opt(T('crop')),caption:opt(s(110)),credit:opt(s(60))});
const entry={title:s(60),page:opt(id),pageNumber:opt(int(1))},rows=(min,max)=>a(o({name:s(40),value:n}),min,max),pair=a(n,2,2);
const line=o({name:s(45),values:pair,footnote:opt(s(500)),bold:opt(b)}),head=o({name:s(45),footnote:opt(s(500)),reported:opt(pair)});
const bar={title:s(34),prefix:opt(s(4)),suffix:opt(s(12)),decimals:opt(int()),overallTotal:opt(n),note:opt(s(220)),footnote:opt(s(200))},icon=one('globe','pin','layers','people','chart');
export const SCHEMA={
  report:o({year:int(2000),reportName:s(60),firstPage:int(1),pages:a(any(id,o({name:id,template:id,content:s(80)})),1,40),standalone:opt(a(any(id,o({name:id,template:id,content:s(80)})),0,10))}),
  theme:o({color:T('color'),headingFont:id,bodyFont:id}),
  metrics:o({sampleData:b,metrics:map(o({label:s(40),value:opt(n),from:opt(one('activity.total','map.countries','map.continents','operations.count')),team:opt(s(24)),source:s(200),prefix:opt(s(4)),suffix:opt(s(8)),decimals:opt(int()),suggested:opt(b),sample:opt(b)}),'id')}),
  activity:o({sampleData:b,through:d,sent:map(int(),'date')}),
  contents:o({layout:one('cover','plain','words'),words:a(s(22),3,10),title:s(30),subtitle:s(40),organization:s(40),logo:opt(o({image:img})),entries:a(o({...entry,items:opt(a(o(entry),1,25))}),1,26)}),
  operations:o({left:o({title:s(26),intro:s(330),footnote:opt(s(200))}),right:o({title:s(26)}),operations:a(o({date:d,endDate:any(d,one('ongoing')),name:s(45),location:s(35),summary:s(95),highlight:opt(o({rank:int(1),title:s(45),result:s(60),image:img,alt:s(200),focus:opt(T('crop'))}))}),1,18)}),
  map:o({sampleData:b,title:s(45),summary:opt(s(160)),unit:o({one:s(24),many:s(24)}),legendTitle:s(50),note:opt(s(160)),listOrder:opt(one('name','count')),showTotal:opt(b),bins:opt(a(int(1),1,5)),countries:a(o({country:s(50),count:int(1),code:opt(s(3)),label:opt(s(30)),onMap:opt(b)}),1,74)}),
  tempo:o({title:s(45),summary:s(420)}),
  pillar:o({title:s(20),tagline:s(90),hero:id,supporting:a(id,1,6),story:a(s(480),1,4),chart:opt(o({title:s(45),type:one('months','parts','continents'),metric:opt(id),months:opt(a(n,1,12)),parts:opt(a(o({name:s(22),value:n}),2,7)),sample:opt(b)})),photo:opt(pillarPhoto)}),
  placemat:o({title:s(30),subtitle:s(40),summary:s(220),words:a(s(22),3,8),chartTitle:s(50),pillars:a(o({title:s(20),hero:id,supporting:a(id,0,6)}),4,4)}),
  about:o({title:s(20),sections:a(o({title:s(40),members:a(any(s(60),o({name:s(60),role:opt(s(60))})),1,300)}),1,12),photo}),
  overview:o({title:s(28),sampleData:b,left:o({title:s(30),icon,charts:a(o({...bar,rows:rows(1,10)}),1,3)}),photo:opt(photo),right:a(o({title:s(30),icon,unit:s(40),keepOrder:opt(b),footnote:opt(s(200)),rows:rows(1,6)}),1,2)}),
  finances:o({sampleData:b,tables:a(o({title:s(45),unit:s(22),decimals:opt(int()),mustBalance:opt(b),footnote:opt(s(500)),parts:a(o({groups:a(o({heading:opt(head),rows:a(line,1,15),subtotal:opt(head)}),1,8),total:head}),1,3)}),1,2),callout:opt(s(110)),text:a(any(s(700),a(s(260),1,8)),0,8),donut:opt(o({title:s(24),table:int(1)}))}),
};
const realDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v+'T00:00Z').toISOString().slice(0,10)===v;
// Characters the two fonts can print.
const UNPRINTABLE=/[^ -~ -ɏḀ-ỿ - ‐-‧‰-⁞€™]/u;
const near=(k,keys)=>{const dist=(p,q)=>{const m=[...Array(p.length+1)].map((_,i)=>[i,...Array(q.length).fill(0)]);for(let j=1;j<=q.length;j++)m[0][j]=j;for(let i=1;i<=p.length;i++)for(let j=1;j<=q.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(p[i-1]!==q[j-1]));return m[p.length][q.length]};const c=keys.map(x=>[dist(k.toLowerCase(),x.toLowerCase()),x]).sort((x,y)=>x[0]-y[0])[0];return c&&c[0]<=3?` Did you mean "${c[1]}"?`:''};
export function check(v,t,at,errs){
  const no=m=>errs.push(`${at}: ${m}`);
  switch(t.kind){
    case'text':if(typeof v!=='string')return no('must be text in quotes');if(v.length>t.max)no(`${v.length} characters; the limit is ${t.max}`);{const u=v.match(UNPRINTABLE);if(u)no(u[0]<' '?'contains a line break or tab; use plain text on one line':`contains "${u[0]}", which the fonts cannot print`)}return;
    case'number':return Number.isFinite(v)||no('must be a plain number, with no quotes, commas or symbols');
    case'whole number':return Number.isInteger(v)&&v>=t.min||no(`must be a whole number${t.min?`, ${t.min} or more`:', 0 or more'}, with no quotes or commas`);
    case'true/false':return typeof v==='boolean'||no('must be true or false');
    case'date':return typeof v==='string'&&realDate(v)||no('must be a real date written YYYY-MM-DD');
    case'color':return /^#[0-9a-f]{6}$/i.test(v)||no('must be a color such as #0f55a8');
    case'crop':return /^(100|\d{1,2})% (100|\d{1,2})%$/.test(v)||no('must look like "50% 20%", each from 0% to 100%');
    case'id':return typeof v==='string'&&/^[a-z][a-z0-9-]*$/.test(v)||no('must be a lowercase name such as "page-visits"');
    case'image':return v===''||typeof v==='string'&&/^images\/[\w./ -]+\.(jpe?g|png|webp)$/i.test(v)&&!v.includes('..')||no('must be a JPG, PNG or WebP inside images/');
    case'choice':return t.v.includes(v)||no(`must be one of: ${t.v.join(', ')}`);
    case'any':{const tries=t.of.map(x=>{const e=[];check(v,x,at,e);return e});if(tries.some(e=>!e.length))return;const i=t.of.findIndex(x=>(x.kind==='object')===(v&&typeof v==='object'&&!Array.isArray(v))&&(x.kind==='list')===Array.isArray(v));return errs.push(...tries[Math.max(0,i)])}
    case'list':if(!Array.isArray(v))return no('must be a list');if(v.length<t.min)no(`needs at least ${t.min}`);if(v.length>t.max)no(`has ${v.length}; the limit is ${t.max}`);return v.forEach((x,i)=>check(x,t.of,`${at}.${i}`,errs));
    case'map':if(!v||typeof v!=='object'||Array.isArray(v))return no('must be a set of named entries');for(const [k,x] of Object.entries(v)){if(t.key==='date'?!realDate(k):!/^[a-z][a-z0-9-]*$/.test(k))no(`"${k}" is not a valid ${t.key}`);check(x,t.of,`${at}.${k}`,errs)}return;
    case'object':if(!v||typeof v!=='object'||Array.isArray(v))return no('must be a group of fields');
      for(const k of Object.keys(v))if(!Object.hasOwn(t.f,k))no(`unknown field "${k}".${near(k,Object.keys(t.f))}`);
      for(const [k,x] of Object.entries(t.f))if(v[k]===undefined){if(!x.optional)no(`"${k}" is missing`)}else check(v[k],x,`${at}.${k}`,errs)}
}
// The rule at a path such as operations.0.name
export function ruleAt(t,keys){for(const k of keys){if(t?.kind==='any')t=t.of.find(x=>x.kind==='object')||t.of[0];t=t?.kind==='object'?(Object.hasOwn(t.f,k)?t.f[k]:undefined):t?.kind==='list'?(/^\d+$/.test(k)?t.of:undefined):t?.kind==='map'?t.of:undefined;if(!t)return}return t}
export const describe=t=>t.kind==='text'?`text, up to ${t.max} characters`:t.kind==='choice'?t.v.join(' | '):t.kind==='list'?`list of ${t.min} to ${t.max}`:t.kind==='any'?t.of.map(describe).join(' or '):t.kind;
