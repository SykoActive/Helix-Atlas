import http from 'node:http';
import worker from '../dist/server/index.js';
const port=Number(process.env.PORT||4287);
const server=http.createServer(async(req,res)=>{
  try{
    const chunks=[];for await(const chunk of req)chunks.push(chunk);
    const response=await worker.fetch(new Request('http://127.0.0.1:'+port+req.url,{method:req.method,headers:req.headers,...(chunks.length?{body:Buffer.concat(chunks)}:{})}));
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(500);res.end('Preview request failed.');}
});server.listen(port,'127.0.0.1',()=>console.log('Helix Atlas local preview: http://127.0.0.1:'+port));

