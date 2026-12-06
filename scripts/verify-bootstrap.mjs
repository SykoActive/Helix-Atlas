import assert from 'node:assert/strict';
import {webcrypto,createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {gunzipSync} from 'node:zlib';
import worker from '../dist/server/index.js';

const origin='https://chatgpt.com';
const rpcEndpoint='http://localhost/mcp';
async function rpc(method,params) {
  const version='2026-07-28';
  const request=new Request(rpcEndpoint,{method:'POST',headers:{
    'MCP-Protocol-Version':version,'Content-Type':'application/json',Accept:'application/json, text/event-stream'
  },body:JSON.stringify({jsonrpc:'2.0',id:7,method,params:{...params,_meta:{'io.modelcontextprotocol/protocolVersion':version,'io.modelcontextprotocol/clientCapabilities':{}}}})});
  const response=await worker.fetch(request);
  const message=await response.json();
  assert.equal(response.status,200);
  assert(!message.error,JSON.stringify(message.error));
  assert.equal(message.result.resultType,'complete');
  return message.result;
}

const tools=(await rpc('tools/list',{})).tools;
const launcher=tools.find(t=>t.name==='open_laboratory');
const reader=tools.find(t=>t.name==='read_laboratory_bundle');
assert(launcher&&reader);
assert.deepEqual(reader._meta.ui.visibility,['app']);
const uri=launcher._meta.ui.resourceUri;
assert((await rpc('resources/list',{})).resources.some(r=>r.uri===uri));
const resource=(await rpc('resources/read',{uri})).contents[0];
assert.equal(resource.mimeType,'text/html;profile=mcp-app');
assert(Buffer.byteLength(resource.text)<100000,'The bootstrap should fit comfortably in one host resource read.');
const code=resource.text.match(/<script\b[^>]*>([\s\S]*?)<\/script>/i)?.[1];
assert(code?.includes('ui/initialize'),'Missing inline MCP bootstrap script.');
const stale=await rpc('tools/call',{name:'read_laboratory_bundle',arguments:{release:'stale-release',index:0}});
assert.equal(stale.isError,true,'A stale release must never receive current bundle bytes.');

async function exercise(fault='') {
  const sent=[],parts=[],injected=[],listeners=new Set(),startupErrors=[];
  let parsedHtml,initialResult,declaredTotal,declaredHash,session,firstRequest=false;
  const timeouts=new Set();
  let resolveComplete;
  const finished=new Promise(resolve=>{resolveComplete=resolve;});
  const target={};
  function dispatch(msg,source=host,messageOrigin=origin){
    for(const listener of [...listeners]) listener({data:msg,source,origin:messageOrigin});
  }
  function schedule(callback){queueMicrotask(()=>Promise.resolve().then(callback).catch(err=>{startupErrors.push(err);resolveComplete();}));}
  const host={postMessage(msg,targetOrigin){
    sent.push({msg,targetOrigin});
    if(msg.method==='ui/initialize'){
      assert.equal(targetOrigin,'*');
      schedule(()=>{
        // A nonparent window must never initialize the interaction.
        const response={jsonrpc:'2.0',id:msg.id,result:{protocolVersion:'2026-01-26',hostInfo:{name:'test',version:'1'},hostCapabilities:{serverTools:{}},hostContext:{}}};
        dispatch(response,{});
        dispatch(response);
      });
    } else if(msg.method==='tools/call') {
      assert.equal(targetOrigin,origin);
      assert.equal(msg.params.name,'read_laboratory_bundle');
      schedule(async()=>{
        const args=msg.params.arguments;
        if(!firstRequest){
          firstRequest=true;
          initialResult=await rpc('tools/call',{name:'open_laboratory',arguments:{view:'discovery'}});
          dispatch({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:initialResult});
          dispatch({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:{structuredContent:{view:'notebook'}}},host,'https://wrong.example');
        }
        const result=await rpc('tools/call',msg.params);
        assert(!result.isError,JSON.stringify(result.content));
        const part=result.structuredContent;
        assert.equal(part.index,args.index);
        assert.equal(part.release,args.release);
        assert.equal(part.encoding,'gzip+base64');
        assert.match(part.sha256,/^[0-9a-f]{64}$/);
        if(declaredTotal!==undefined) assert.equal(part.total,declaredTotal);
        if(declaredHash!==undefined) assert.equal(part.sha256,declaredHash);
        declaredTotal=part.total;declaredHash=part.sha256;parts[part.index]=part.data;
        const invalid={jsonrpc:'2.0',id:msg.id,error:{code:-32603,message:'foreign response'}};
        dispatch(invalid,{},origin);dispatch(invalid,host,'https://wrong.example');
        if(fault==='metadata') result.structuredContent={...part,sha256:'0'.repeat(64)};
        if(fault==='bytes'&&part.index===0){
          const altered=Buffer.from(part.data,'base64');altered[0]^=1;
          result.structuredContent={...part,data:altered.toString('base64')};
        }
        dispatch({jsonrpc:'2.0',id:msg.id,result});
      });
    }
  }};
  function makeElement(name,text=''){
    const element={tagName:name.toUpperCase(),nodeName:name.toUpperCase(),textContent:text,children:[],childNodes:[],style:{},classList:{add(){},remove(){}},
      getAttribute(){return null;},setAttribute(){},removeAttribute(){},remove(){},addEventListener(){},
      cloneNode(){return makeElement(name,this.textContent);},
      replaceChildren(...nodes){this.children=nodes;this.childNodes=nodes;for(const n of nodes) track(n);},
      append(...nodes){this.children.push(...nodes);for(const n of nodes) track(n);},
      appendChild(node){this.append(node);return node;},
    };
    return element;
  }
  function track(node) {
    if(node?.tagName==='SCRIPT'&&node.textContent?.length>1000) {
      injected.push(node.textContent);session=target.helixHostSession.takeOver();resolveComplete();
    }
  }
  const status=makeElement('p'),button=makeElement('button');
  let statusText='';
  Object.defineProperty(status,'textContent',{get:()=>statusText,set:value=>{
    statusText=value;
    if(/integrity check|different or incomplete laboratory release/.test(value)) resolveComplete();
  }});
  const document={getElementById:id=>id.includes('retry')?button:status,querySelector:s=>s.includes('retry')?button:status,
    head:makeElement('head'),body:makeElement('body'),documentElement:makeElement('html'),createElement:name=>makeElement(name),importNode:node=>node.cloneNode(true)};
  class DOMParser {
    parseFromString(html,type){
      assert.equal(type,'text/html');parsedHtml=html;
      const script=makeElement('script',html.match(/<script\b[^>]*>([\s\S]+?)<\/script>/i)?.[1]);
      const style=makeElement('style',html.match(/<style\b[^>]*>([\s\S]+?)<\/style>/i)?.[1]);
      const app=makeElement('main'),body=makeElement('body'),head=makeElement('head');
      body.children=body.childNodes=[app,script];head.children=head.childNodes=[style];
      script.remove=()=>{body.children=body.childNodes=[app];};
      const select=s=>s.includes('script')?[script]:s.includes('style')?[style]:[];
      body.querySelectorAll=select;body.querySelector=s=>select(s)[0];head.querySelectorAll=select;
      body.innerHTML=html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1];
      return {body,head,title:'Helix Atlas',querySelector:s=>select(s)[0],querySelectorAll:select};
    }
  }
  Object.assign(target,{window:target,parent:host,self:target,document,DOMParser,URL,URLSearchParams,Response,Blob,
    DecompressionStream,Uint8Array,TextDecoder,TextEncoder,crypto:webcrypto,atob,btoa,console,location:{origin:'https://sandbox.example',hash:''},
    addEventListener:(name,fn)=>{if(name==='message')listeners.add(fn);},removeEventListener:(name,fn)=>{if(name==='message')listeners.delete(fn);},
    setTimeout:(fn,ms)=>{const h=setTimeout(fn,ms);timeouts.add(h);return h;},clearTimeout:h=>{clearTimeout(h);timeouts.delete(h);}});
  try {
    vm.runInNewContext(code,target,{filename:'MCP-lab-bootstrap.js',timeout:2000});
    await Promise.race([finished,new Promise((_,reject)=>{const h=setTimeout(()=>reject(new Error('Global launcher timed out: '+status.textContent)),5000);timeouts.add(h);})]);
    if(!fault){
      assert.ifError(startupErrors[0]);
      assert.equal(injected.length,1);
      assert.equal(session.origin,origin);assert(session.capabilities.serverTools);
      assert.equal(session.view,'discovery');
      assert.equal(parts.filter(Boolean).length,declaredTotal);
      const packed=Buffer.concat(parts.map(p=>Buffer.from(p,'base64')));
      const inflated=gunzipSync(packed);
      const contents=inflated.toString('utf8');
      const standalone=await readFile(new URL('../dist/offline/helix-atlas.html',import.meta.url),'utf8');
      const digest=value=>createHash('sha256').update(value).digest('hex');
      assert.equal(digest(inflated),digest(standalone),'Private chunk tool must reconstruct this exact release.');
      assert.equal(parsedHtml,contents);
      const original=standalone.match(/<script\b[^>]*>([\s\S]+?)<\/script>/i)[1];
      assert.equal(digest(injected[0]),digest(original),'Both surfaces should execute the same application script.');
      assert(injected[0].includes('helixHostSession'));
      assert(parsedHtml.includes('panel-mount'));
      assert.equal(digest(packed),declaredHash);
    } else {
      assert.ifError(startupErrors[0]);assert.equal(injected.length,0);
      assert.match(statusText,fault==='metadata'?/different or incomplete laboratory release/:/integrity check/);
      assert.equal(parts.filter(Boolean).length>0,true);
    }
    assert.equal(sent.filter(e=>e.msg.method==='ui/initialize').length,1);
    assert.equal(sent.filter(e=>e.msg.method==='ui/notifications/initialized').length,1);
  } finally {for(const h of timeouts) clearTimeout(h);}
}
await exercise();
await exercise('metadata');
await exercise('bytes');
console.log('Verified compact MCP resource, one handshake, private bundle calls, exact reconstruction, origin checks, integrity rejection, and preservation of the initial tool view.');
