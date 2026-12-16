import {readFileSync as read, writeFileSync as write, readdirSync} from 'node:fs';
const file=p=>read(new URL('../'+p,import.meta.url),'utf8');
const data=JSON.parse(file(process.argv.includes('--demo')?'test/fixtures/visual-demo.json':'public/data.json'));
let app=file('public/app.js').replace(/^import .*;\n/gm,'').replace(/const data=await fetch\([^\n]+/,'const data='+JSON.stringify(data)+';');
app=app.replaceAll('location.pathname+location.search','route().pathname+route().search').replaceAll('location.pathname','route().pathname').replaceAll('location.search','route().search').replace('a.href=href;','a.href="#"+href;').replace("const prefix='rebuild:v4:'","const prefix='rebuild:preview:v4:'");
const files=readdirSync(new URL('../public/media/',import.meta.url)).filter(p=>p.endsWith('.webp') && (data.media||[]).some(m=>m.approved===true && m.permission?.trim() && m.path==='/media/'+p)).sort();
const photos=['const previewPhotos = {'];
for(const name of files){ const bytes=read(new URL('../public/media/'+name,import.meta.url)).toString('base64'); photos.push("  '/media/"+name+"': [",...(bytes.match(/.{1,900}/g)||[]).map(x=>"    '"+x+"',"),"  ].join(''),"); }
photos.push('};');
app=app.replace("const main=document.querySelector('#app')",photos.join('\n')+"\nconst main=document.querySelector('#app')");
app=app.replace('img.src=media.path;', "img.src=media.referenceRemote?media.path:(previewPhotos[media.path]?'data:image/webp;base64,'+previewPhotos[media.path]:'.'+media.path);");
app=app.replace(/render\(\);\s*$/,"addEventListener('hashchange',()=>{status.textContent='';render();window.scrollTo(0,0)});\nrender();");
const modules=['src/core.js','src/content.js'].map(p=>file(p).replace(/^export /gm,'')).join('\n');
let html=file('public/index.html').replace('<link rel="stylesheet" href="/styles.css"><script type="module" src="/app.js"></script>','<meta name="robots" content="noindex,nofollow"><style>'+file('public/styles.css')+'</style>').replace(/href="\//g,'href="#/').replace('Локальный стенд, без отправки данных.','Демонстрационный стенд, без отправки данных.');
html=html.replace('</body>',`<script>\n'use strict';\nfunction route(){return new URL(location.hash.slice(1)||'/','https://preview.invalid')}\n${modules}\n${app}\n</script></body>`);
write(new URL('../docs/index.html',import.meta.url),html);
