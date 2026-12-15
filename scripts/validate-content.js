import {readFile,stat} from 'node:fs/promises';import {validateContent,mediaPath} from '../src/content.js';
const file=process.argv[2]||'public/data.json';const data=JSON.parse(await readFile(file,'utf8'));const errors=validateContent(data);
for(const m of data.media||[]){if(!mediaPath.test(m.path||''))continue;try{const s=await stat(new URL('../public'+m.path,import.meta.url));if(!s.isFile()||!s.size)errors.push(m.path+': empty or not a file')}catch{errors.push(m.path+': missing file')}}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1}else console.log(`Content valid: ${(data.media||[]).length} approved media records; ${(data.products||[]).length} products`);
