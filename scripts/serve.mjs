// A development viewer with a single, fixed public asset.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
const file=new URL('../dist/index.html',import.meta.url);
const bytes=await readFile(file);
const port=Number(process.env.PORT||4173);
const host='127.0.0.1';
const server=createServer((req,res)=>{
  if(req.headers.host!==host+':'+port||req.method!=='GET'||!['/','/index.html'].includes(req.url)){
    res.writeHead(404);res.end();return;
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':bytes.length,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
  res.end(bytes);
});
server.listen(port,host,()=>console.log('Open http://'+host+':'+port+'/'));
