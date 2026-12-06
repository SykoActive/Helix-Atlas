import {execFile} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {promisify} from 'node:util';

// Runs against the compiled standalone document in an isolated Chromium profile.
async function interact() {
  const pause=()=>new Promise(resolve=>setTimeout(resolve,25));
  const get=selector=>{const el=document.querySelector(selector);if(!el)throw Error('Missing '+selector);return el;};
  const expect=(value,label)=>{if(!value)throw Error(label);};
  const change=(selector,value)=>{
    const el=get(selector);el.value=value;
    el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
  };
  const visit=async name=>{location.hash=name;await pause();expect(get('.nav-item[aria-current="page"]').hash==='#'+name,'Route '+name);};
  const click=async selector=>{get(selector).click();await pause();};
  try {
    const pages=[...document.querySelectorAll('.nav-item')].map(el=>el.hash.slice(1));
    expect(pages.length===12,'Expected twelve workspaces');
    for(const page of pages){await visit(page);expect(get('#panel-mount').children.length,'Empty '+page);}
    await visit('dynamics');
    change('form select[name="target"]','CA1');
    change('form select[name="mode"]','single');
    await click('form:has(select[name="target"]) button[type="submit"]');
    expect(get('[data-report] [data-row]').options.length===261,'CA I flexibility profile');
    change('[data-report] [data-row]','12');
    expect(get('[data-report] [data-detail]').textContent.includes('Observed'),'Residue benchmark');
    await click('[data-report] [data-save]');
    await visit('notebook');expect(get('.note-item').textContent.includes('flexibility'),'Saved flexibility profile');
    await visit('design');
    change('[data-key=mode]','branched');change('[data-key=mass]',74.123);change('[data-key=budget]',200);
    expect(!get('[data-branch-settings]').hidden,'Graph settings hidden');
    await click('[data-action=search]');
    expect(get('[data-ranking]').textContent.includes('161'),'Full isomer ranking');
    expect(get('[data-ranking]').querySelector('svg'),'Missing depiction');
    await click('[data-action=saveSearch]');
    await visit('notebook');expect(get('.note-item').textContent.includes('74.123'),'Notebook run');
    await visit('compounds');change('[data-key=compound]','glycine');change('[data-key=format]','sdf');
    expect(get('[data-key=preview]').value.includes('V2000'),'MOL conversion');
    await visit('discovery');expect(get('[data-disc=dock]').disabled,'Docking must await a fold');
    await click('[data-disc=fold]');expect(!get('[data-disc=dock]').disabled,'Fold should enable docking');
    await click('[data-disc=dock]');expect(get('[data-disc=fold-canvas]'),'Fold trace');
    expect(get('[data-disc=pose-canvas]'),'Pose trace');
    document.body.innerHTML='<p id="browser-test-result">PASS</p>';
  } catch(error){
    document.body.replaceChildren();const p=document.createElement('p');p.id='browser-test-result';p.textContent=error.message;document.body.append(p);
  }
}
const executable=process.argv[2]||process.env.CHROME_BIN;
if(!executable)throw Error('Pass a Chromium-based browser executable path as the first argument or set CHROME_BIN.');
const tempRoot=path.resolve(tmpdir()),temp=await mkdtemp(path.join(tempRoot,'helix-browser-'));
try {
  const html=await readFile(new URL('../dist/offline/helix-atlas.html',import.meta.url),'utf8');
  const fixture=path.join(temp,'laboratory.html');
  const hook='<script>window.addEventListener("load",('+interact.toString()+'));</script>';
  await writeFile(fixture,html.replace('</body>',()=>hook+'</body>'));
  const {stdout}=await promisify(execFile)(executable,['--headless','--no-first-run','--disable-extensions','--disable-component-update','--disable-gpu','--virtual-time-budget=15000','--user-data-dir='+path.join(temp,'profile'),'--dump-dom',pathToFileURL(fixture).href],{windowsHide:true,timeout:60000,maxBuffer:6_000_000});
  const status=stdout.match(/<body[^>]*>\s*<p id="browser-test-result">([^<]*)<\/p>\s*<\/body>/)?.[1];
  if(status!=='PASS')throw Error(status||'Browser did not finish the interactive checks.');
  console.log('Passed real-browser route navigation, protein flexibility, branched graph search, notebook saving, file conversion and fold-to-dock controls.');
} finally {
  if(path.dirname(temp)===tempRoot)await rm(temp,{force:true,recursive:true,maxRetries:5,retryDelay:250});
}
