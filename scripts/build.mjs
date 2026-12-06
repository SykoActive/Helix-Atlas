import fs from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {archiveSources} from '../src/zip.mjs';
const {version}=JSON.parse(await fs.readFile('package.json','utf8')),source={},dir='src';
const excluded=new Set(['app.mjs','viewer.mjs','model-ui.mjs','chem-ui.mjs','rna-ui.mjs','discovery-ui.mjs','research-client.mjs','zip.mjs','server.mjs','mcp-bootstrap.mjs']);
for(const name of (await fs.readdir(dir)).sort()){
  if((name.endsWith('.mjs')||name.endsWith('.py')||name==='README.md')&&!excluded.has(name))source[name]=await fs.readFile(path.join(dir,name),'utf8');
}
for (const name of ['LICENSE','THIRD_PARTY_NOTICES.md']) source[name]=await fs.readFile(name,'utf8');
for (const name of (await fs.readdir('licenses')).sort()) source['licenses/'+name]=await fs.readFile(path.join('licenses',name),'utf8');
for (const name of ['inter-license.txt','instrument-serif-license.txt']) source['src/fonts/'+name]=await fs.readFile(path.join(dir,'fonts',name),'utf8');
const sourcePlugin={name:'embedded-research-files',setup(api){
  api.onResolve({filter:/generated-source\.mjs$/},()=>({path:'generated-source',namespace:'embedded'}));
  api.onLoad({filter:/.*/,namespace:'embedded'},()=>({contents:'export const sourceFiles='+JSON.stringify(source),loader:'js'}));
}};
const compiled=await build({entryPoints:['src/app.mjs'],bundle:true,platform:'browser',format:'iife',target:'es2022',minify:true,write:false,plugins:[sourcePlugin]});
const webScript=compiled.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const fonts=[];
for(const [family,file,weight] of [['Instrument Serif','instrument-serif','400'],['Inter','inter','100 900']]){
  const bytes=await fs.readFile('src/fonts/'+file+'.woff2');
  const license=await fs.readFile('src/fonts/'+file+'-license.txt','utf8');
  fonts.push('/* '+license.replaceAll('*/','* /')+' */\n@font-face{font-family:"'+family+'";font-style:normal;font-weight:'+weight+';font-display:swap;src:url(data:font/woff2;base64,'+bytes.toString('base64')+') format("woff2")}');
}
const raw=await fs.readFile('src/index.html','utf8'),style=fonts.join('\n')+await fs.readFile('src/style.css','utf8');
const html=raw.replace('/*__STYLE__*/',()=>style).replace('/*__APP__*/',()=>webScript);
const compressed=gzipSync(html,{level:9}),sha256=createHash('sha256').update(compressed).digest('hex');
const release='lab-'+sha256.slice(0,20);
const chunks=[];for(let i=0;i<compressed.length;i+=21*1024)chunks.push(compressed.subarray(i,i+21*1024).toString('base64'));
const manifest={release,sha256,total:chunks.length,compressedBytes:compressed.length,payloadBytes:Buffer.byteLength(html)};
const bootstrap=(await build({entryPoints:['src/mcp-bootstrap.mjs'],bundle:true,format:'iife',platform:'browser',minify:true,write:false,target:'es2022',define:{HELIX_RELEASE:JSON.stringify(manifest)}})).outputFiles[0].text;
let fallback='<span id="boot-site" hidden>Open the standalone helix-atlas.html from the build to work offline.</span>';
if(process.env.HELIX_LAB_URL){
  const url=new URL(process.env.HELIX_LAB_URL);
  if(url.protocol!=='https:'||url.username||url.password||url.search)throw Error('HELIX_LAB_URL must be an HTTPS URL without credentials or query parameters.');
  url.hash='discovery';
  fallback='<a id="boot-site" hidden target="_blank" rel="noopener" href="'+url.href.replaceAll('&','&amp;').replaceAll('"','&quot;')+'">Open the standalone laboratory</a>';
}
const shell='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Helix Atlas</title></head><body><main style="font:16px/1.55 system-ui;color:#193c30;padding:24px"><h1>Helix Atlas</h1><p id="boot-status" role="status">Opening the research laboratory…</p><button type="button" id="boot-retry" hidden>Retry loading</button> '+fallback+'</main><script>'+bootstrap.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
await fs.mkdir('dist/server',{recursive:true});
const output=await build({entryPoints:['src/server.mjs'],bundle:true,platform:'browser',format:'esm',target:'es2022',minify:true,write:false,define:{
  LAB_CHUNKS:JSON.stringify(chunks),LAB_RELEASE:JSON.stringify(release),LAB_SHA256:JSON.stringify(sha256),LAB_SHELL:JSON.stringify(shell)}});
await fs.writeFile('dist/server/index.js',output.outputFiles[0].contents);
await fs.mkdir('dist/offline',{recursive:true});await fs.writeFile('dist/offline/helix-atlas.html',html);await fs.writeFile('dist/offline/research-workflows.zip',archiveSources(source));
console.log('Built Helix Atlas '+version+' with '+Object.keys(source).length+' research files and a '+output.outputFiles[0].contents.length+'-byte Worker.');

