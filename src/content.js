// Approved local media only; no external image hotlinks or implicit permission.
export const mediaPath = /^\/media\/[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp|avif)$/i;
export const gallerySlots = ['hands','loose','vase','box','single','wrapped'];
export const galleryLabels = {hands:'В руках',loose:'Охапка',vase:'В вазе',box:'В коробке',single:'Один цветок',wrapped:'В упаковке'};
export function mediaFor(data,id) {
  const m=data.media?.find(x=>x.id===id);
  if(m&&m.approved===true&&typeof m.permission==='string'&&m.permission.trim()&&mediaPath.test(m.path))return m;
  if(data.referenceReview!==true)return null;
  const r=data.referenceMedia?.find(x=>x.id===id);
  if(!r||r.approved!==true||r.referenceRemote!==true||typeof r.permission!=='string'||!r.permission.trim())return null;
  try{const u=new URL(r.path);const source=u.searchParams.get('url');if(u.origin==='https://zeroflowers.ru'&&u.pathname==='/_next/image'&&source&&/^\/api\/media\/file\/[a-zA-Z0-9_-]+\.jpg\?v=\d+$/.test(source)&&u.searchParams.get('q')==='80'&&u.searchParams.get('w')==='3840')return r;}catch{}
  return null;
}
export function galleryFor(data,product) {
  const order=Array.isArray(product.galleryOrder)?product.galleryOrder:['hands','loose','vase','box'];
  return order.filter(slot=>gallerySlots.includes(slot)).map(slot=>({slot,label:galleryLabels[slot],media:mediaFor(data,product.gallery?.[slot])}));
}
export function compositionFor(variant){return Array.isArray(variant?.composition)?variant.composition:[]}
export function validateContent(data){
  const errors=[];const issue=(path,msg)=>errors.push(`${path}: ${msg}`);
  const ids=new Set(),paths=new Set();
  for(const [i,m] of (data.media||[]).entries()){
    const p=`media[${i}]`;
    if(!m.id||ids.has(m.id))issue(p,'missing/duplicate id');ids.add(m.id);
    if(!mediaPath.test(m.path||'')||paths.has(m.path))issue(p,'invalid/duplicate local path');paths.add(m.path);
    if(m.approved!==true||typeof m.permission!=='string'||!m.permission.trim())issue(p,'explicit permission record required');
    if(typeof m.alt!=='string'||!m.alt.trim())issue(p,'alt text required');
  }
  for(const [i,m] of (data.referenceMedia||[]).entries()){
    const p='referenceMedia['+i+']';
    if(!m.id||ids.has(m.id))issue(p,'missing/duplicate id');ids.add(m.id);
    if(!mediaFor(data,m.id))issue(p,'invalid review reference');
    if(typeof m.alt!=='string'||!m.alt.trim())issue(p,'alt text required');
  }
  const check=(id,p)=>{if(id!=null&&!mediaFor(data,id))issue(p,'unapproved or unknown media');};
  check(data.home?.heroMedia,'home.heroMedia');
  for(const c of data.categories||[])check(c.media,'category '+c.id);
  for(const f of data.flowers||[])check(f.media,'flower '+f.id);
  for(const p of data.products||[]){
    check(p.media,'product '+p.id);
    if(p.galleryOrder&&(!Array.isArray(p.galleryOrder)||new Set(p.galleryOrder).size!==p.galleryOrder.length||p.galleryOrder.some(s=>!gallerySlots.includes(s))))issue(p.id,'invalid gallery order');
    for(const [slot,id] of Object.entries(p.gallery||{})){if(!gallerySlots.includes(slot))issue(p.id,'unknown gallery slot '+slot);check(id,p.id+'.'+slot)}
    for(const v of p.variants||[])for(const item of compositionFor(v))if(typeof item.title!=='string'||!item.title.trim()||typeof item.amount!=='number'||!Number.isFinite(item.amount)||item.amount<=0||typeof item.unit!=='string'||!item.unit.trim())issue(p.id+'.'+v.id,'invalid composition item');
  }
  return errors;
}

/** Reference assets require an explicit approval record; demo assets are never an automatic fallback. */
export function referenceHeroFor(data,seasonRequested=false){
  const cfg=data.home?.referenceHero;
  if(!cfg||cfg.approved!==true||typeof cfg.permission!=='string'||!cfg.permission.trim())return null;
  const local=mediaFor(data,cfg.media);
  // Only the verified reference URL is allowed as a temporary review fallback.
  const source=cfg.referenceImageUrl==='https://zeroflowers.ru/hero-winter-2475.jpg'?{path:cfg.referenceImageUrl,alt:'Девушка с зимним букетом',referenceRemote:true}:null;
  const media=local||source;
  if(!media||!Array.isArray(cfg.heading)||cfg.heading.length!==2||!cfg.heading.every(s=>typeof s==='string'&&s.trim())||typeof cfg.subtitle!=='string'||!cfg.subtitle.trim())return null;
  const winter=seasonRequested&&cfg.baselineAccepted===true&&cfg.winterApproved===true?mediaFor(data,cfg.winterMedia):null;
  return {heading:cfg.heading,subtitle:cfg.subtitle,media:winter||media,winter:Boolean(winter)};
}
