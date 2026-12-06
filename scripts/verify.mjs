import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import server from '../dist/server/index.js';
const endpoint='http://localhost/mcp';
async function rpc(method,params={}){return (await server.fetch(new Request(endpoint,{method:'POST',body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}))).json();}
async function call(name,args={}){const {result,error}=await rpc('tools/call',{name,arguments:args});assert.ok(!error&&!result?.isError,JSON.stringify(result?.content??error));return result.structuredContent;}
const samples={open_laboratory:{},list_reference_data:{},inspect_structure:{id:'1URN'},analyze_sequence:{},fold_teaching_rna:{},simulate_motion:{},compare_binding_poses:{seed:17,samples:32,limit:3},compare_reference_ligands:{},describe_compound:{id:'aspirin'},convert_compound:{id:'ethanol',outputFormat:'sdf'},prepare_chemistry_dataset:{input:'ethanol\nCCO\nunknown'},predict_compound_property:{id:'ethanol'},explore_molecular_candidates:{targetMass:100}};
samples.predict_protein_flexibility={target:'CA2',mode:'consensus'};
const pair=['acetazolamide','brinzolamide'].map(ligand=>({target:'CA2',mode:'consensus',receptor:'computed-fold',ligand,seed:17,samples:80,limit:3}));
Object.assign(samples,{list_fold_dock_inputs:{},predict_protein_fold:{target:'CA2'},dock_candidate:pair[0],compare_docking_runs:{runs:pair}});
assert.ok((await rpc('server/discover')).result.capabilities.tools);
const advertised=(await rpc('tools/list')).result.tools;
const component=advertised.find(x=>x.name==='read_laboratory_bundle');
assert.deepEqual(component._meta.ui.visibility,['app']);assert.equal(component._meta['openai/widgetAccessible'],true);
const componentRelease=component.inputSchema.properties.release.enum[0],lastIndex=component.inputSchema.properties.index.maximum;
samples.read_laboratory_bundle={release:componentRelease,index:lastIndex};
assert.deepEqual(advertised.map(x=>x.name).sort(),Object.keys(samples).sort());
for(const args of [{release:'old',index:0},{release:componentRelease,index:-1},{release:componentRelease,index:lastIndex+1},{release:componentRelease,index:0.5}]){
  assert.equal((await rpc('tools/call',{name:component.name,arguments:args})).result.isError,true);
}
const result={};for(const [name,args] of Object.entries(samples))result[name]=await call(name,args);
assert.equal(result.inspect_structure.contactCount,237);assert.equal(result.fold_teaching_rna.dotBracket,'(((...)))');assert.equal(result.simulate_motion.frames.length,25);assert.equal(result.predict_compound_property.validation.count,10);assert.equal(result.explore_molecular_candidates.best.name.toLowerCase(),'1-hexanol');assert.equal(result.prepare_chemistry_dataset.summary.duplicates,1);
assert.equal((await call('inspect_structure',{id:'P69905',coordinates:true})).points.length,142);
assert.equal((await call('inspect_structure',{id:'1TUP'})).contactCount,79);
assert.deepEqual(result.compare_binding_poses,await call('compare_binding_poses',samples.compare_binding_poses));
assert.equal(result.predict_protein_flexibility.validation.heldOutPdb,'3HS4');
const fold=result.predict_protein_fold, dock=result.dock_candidate, compared=result.compare_docking_runs;
assert.equal(fold.coordinateSignature,dock.target.coordinateSignature);
assert.equal(fold.validation.referenceId,'3HS4');
assert.equal(compared.sameReceptor,true);
assert.equal(compared.runs[0].bestScore,dock.poses[0].score);
assert.deepEqual([...compared.ranking].sort(),[1,2]);
assert.equal(compared.runs[0].coordinateSignature,compared.runs[1].coordinateSignature);
const cross=await call('compare_docking_runs',{runs:[pair[0],{...pair[0],target:'CA1',mode:'single'}]});
assert.equal(cross.sameReceptor,false);assert.equal(cross.ranking,null);
assert.notEqual(cross.runs[0].coordinateSignature,cross.runs[1].coordinateSignature);
assert.equal((await call('open_laboratory',{view:'discovery'})).view,'discovery');
const web=async(path,input)=>server.fetch(new Request('http://localhost'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)}));
const foldWeb=await (await web('/api/folds',{target:'CA2',mode:'consensus'})).json(),dockWeb=await (await web('/api/docking',pair[0])).json();
assert.equal(foldWeb.receptor.coordinateSignature,dockWeb.target.coordinateSignature);
assert.equal(dockWeb.poses[0].score,dock.poses[0].score);
assert.equal((await web('/api/folds',{target:'custom-sequence'})).status,400);
assert.equal((await web('/api/docking',{...pair[0],samples:99999})).status,400);
assert.equal((await web('/api/docking',{...pair[0],pocket:'arbitrary'})).status,400);
const onCrystal=await call('dock_candidate',{...pair[0],receptor:'experimental'});
assert.ok(Number.isFinite(onCrystal.benchmark.topRankRmsd));
for(const [name,args] of [['simulate_motion',{cutoff:17}],['inspect_structure',{id:'arbitrary'}],['compare_binding_poses',{seed:-1}],['convert_compound',{input:'?',inputFormat:'smiles'}],['explore_molecular_candidates',{objective:'activity'}]])assert.equal((await rpc('tools/call',{name,arguments:args})).result.isError,true);
assert.equal((await rpc('resources/read',null)).error.code,-32602);
const uri=advertised.find(t=>t.name==='open_laboratory')._meta.ui.resourceUri;
assert.equal(advertised.find(t=>t.name==='open_laboratory')._meta['openai/outputTemplate'],uri);
const view=(await rpc('resources/read',{uri})).result.contents[0];assert.equal(view.mimeType,'text/html;profile=mcp-app');assert.ok(view.text.includes('Helix Atlas'));
assert.equal((await rpc('resources/read',{uri:'ui://helix-atlas/laboratory'})).result.contents[0].text,view.text);
assert.ok(Buffer.byteLength(view.text)<10000);assert.ok(!view.text.includes('fold-validation-data.mjs'));
const site=await server.fetch(new Request('http://localhost/')),download=await readFile(new URL('../dist/offline/helix-atlas.html',import.meta.url),'utf8');
assert.equal(await site.text(),download);
assert.equal((await server.fetch(new Request(endpoint,{method:'POST',headers:{origin:'https://invalid.example'},body:'{}'}))).status,403);
// Exercise the two interactive transports through the packaged Worker.
const events=new Map(), hostOrigin='https://chatgpt.com';
const host={async postMessage(message,origin){
  assert.equal(origin,hostOrigin);
  const reply=await rpc(message.method,message.params);
  events.get('message')({source:host,origin:hostOrigin,data:{...reply,id:message.id}});
}};
globalThis.window={parent:host,addEventListener:(name,fn)=>events.set(name,fn)};
globalThis.location={protocol:'http:',hostname:'127.0.0.1'};
globalThis.fetch=(path,init)=>server.fetch(new Request('https://'+location.hostname+path,init));
const {researchClient}=await import('../src/research-client.mjs');
const siteFold=await researchClient.runFold({target:'CA1',mode:'single'});
const siteDock=await researchClient.runDock({...pair[0],target:'CA1',mode:'single'});
assert.equal(siteFold.receptor.coordinateSignature,siteDock.target.coordinateSignature);
researchClient.connectHost(hostOrigin,{serverTools:{}});
const hostFold=await researchClient.runFold({target:'CA1',mode:'single'});
const hostDock=await researchClient.runDock({...pair[0],target:'CA1',mode:'single'});
assert.deepEqual(hostFold,siteFold);assert.deepEqual(hostDock,siteDock);
researchClient.connectHost(hostOrigin,{});
await assert.rejects(researchClient.runFold({target:'CA1'}),/cannot call/);
console.log('Passed all '+advertised.length+' MCP tool calls, reference calculations, input bounds, deterministic replay, HTTP routing and fullscreen resource checks.');

