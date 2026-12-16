import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {mediaPath,validateContent,mediaFor} from './content.js';
const root=new URL('../public/',import.meta.url);
const dataFile=process.env.QA_MODE==='1'?'../test/fixtures/qa-data.json':'data.json';
const content=JSON.parse(await readFile(new URL(dataFile,root),'utf8'));
const errors=validateContent(content);if(errors.length)throw Error('Content validation failed: '+errors.join('; '));
const allowedMedia=new Set((content.media||[]).filter(m=>mediaFor(content,m.id)).map(m=>m.path));
const routes=new Set(['/','/shop','/constructor','/cart','/favorites','/about','/delivery','/returns','/privacy','/terms','/profile','/checkout']);
const assets={'/app.js':['app.js','text/javascript; charset=utf-8'],'/styles.css':['styles.css','text/css; charset=utf-8'],'/data.json':[dataFile,'application/json; charset=utf-8'],'/core.js':['../src/core.js','text/javascript; charset=utf-8'],'/content.js':['../src/content.js','text/javascript; charset=utf-8']};
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(req.method!=='GET'){res.writeHead(405);return res.end();}
  const mime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',avif:'image/avif'};
  const a=Object.hasOwn(assets,path)?assets[path]:mediaPath.test(path)&&allowedMedia.has(path)?[path.slice(1),mime[path.split('.').pop().toLowerCase()]]:null; const valid=routes.has(path)||/^\/products\/[\w-]+$/.test(path);
  if(!a&&!valid){res.writeHead(404);return res.end('Not found');}
  try {const [file,type]=a||['index.html','text/html; charset=utf-8']; const data=await readFile(new URL(file,root));res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; img-src 'self' https://zeroflowers.ru; frame-ancestors 'none'; form-action 'none'"});res.end(data);}catch(e){res.writeHead(e.code==='ENOENT'?404:500);res.end(e.code==='ENOENT'?'Not found':'Internal error');}
});
server.listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('Local only: http://127.0.0.1:'+server.address().port));
