import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

const workerPath=process.argv[2]?pathToFileURL(process.argv[2]):new URL('../dist/server/index.js',import.meta.url);
const {default:worker}=await import(workerPath);
const version='2026-07-28';
const modernMeta={'io.modelcontextprotocol/protocolVersion':version,'io.modelcontextprotocol/clientCapabilities':{}};
async function rpc(method,params={},headerVersion) {
  const headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream'};
  if(headerVersion) headers['MCP-Protocol-Version']=headerVersion;
  const reply=await worker.fetch(new Request('http://localhost/mcp',{method:'POST',headers,
    body:JSON.stringify({jsonrpc:'2.0',id:9,method,params})}));
  return {status:reply.status,...await reply.json()};
}
function complete(response,cacheable=false) {
  assert.equal(response.status,200);
  assert.equal(response.id,9);
  assert.equal(response.error,undefined);
  assert.equal(response.result.resultType,'complete');
  assert.equal(response.result.ttlMs,cacheable?0:undefined);
  assert.equal(response.result.cacheScope,cacheable?'private':undefined);
  return response.result;
}
const modern=(method,params={})=>rpc(method,{...params,_meta:modernMeta},version);
const discovered=complete(await modern('server/discover'),true);
assert(discovered.supportedVersions.includes(version));
assert.equal(discovered._meta['io.modelcontextprotocol/serverInfo'].name,'helix-atlas');
complete(await rpc('server/discover'),true);
const listed=complete(await modern('tools/list'),true);
const launch=listed.tools.find(t=>t.name==='open_laboratory');
const uri=launch._meta.ui.resourceUri;
assert(complete(await modern('resources/list'),true).resources.some(r=>r.uri===uri));
complete(await modern('resources/templates/list'),true);
assert(complete(await modern('resources/read',{uri}),true).contents[0].text.includes('Helix Atlas'));
assert(complete(await modern('tools/call',{name:'open_laboratory',arguments:{}})).structuredContent);
assert.equal(complete(await modern('tools/call',{name:'open_laboratory',arguments:{view:'unknown'}})).isError,true);
assert.equal((await modern('tools/call',{name:'unregistered'})).error.code,-32602);
complete(await modern('ping'));
const legacyInit=await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}});
assert.equal(legacyInit.result.protocolVersion,'2025-11-25');
assert.equal(legacyInit.result.resultType,undefined);
for(const legacy of ['2025-03-26','2025-06-18','2025-11-25']) {
  const old=await rpc('resources/read',{uri},legacy);
  assert.equal(old.result.resultType,undefined);
  assert.equal(old.result.cacheScope,undefined);
  assert.equal(old.result.contents[0].mimeType,'text/html;profile=mcp-app');
}
assert.equal((await rpc('tools/list')).result.resultType,undefined);
const mismatch=await rpc('tools/list',{_meta:modernMeta},'2025-11-25');
assert.equal(mismatch.status,400);
assert.equal(mismatch.error.code,-32020);
const unknownVersion=await rpc('tools/list',{_meta:{...modernMeta,'io.modelcontextprotocol/protocolVersion':'2099-01-01'}},'2099-01-01');
assert.equal(unknownVersion.status,400);
assert.equal(unknownVersion.error.code,-32022);
assert(unknownVersion.error.data.supported.includes(version));
console.log('Passed modern result and private-cache envelopes, global resource launch, tool error handling, three legacy protocol versions and negotiation errors.');
