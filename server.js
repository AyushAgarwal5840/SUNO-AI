import {createServer} from 'node:http';
import {build} from './scripts/build.js';
const port=Number(process.env.PORT||4173);
createServer((req,res)=>{
  if(req.url==='/favicon.ico'){res.writeHead(204);return res.end();}
  if(req.method!=='GET'||!['/','/index.html'].includes(req.url)){
    res.writeHead(404);return res.end('Not found');
  }
  try{
    const page=build();
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
    res.end(page);
  }catch(err){console.error(err);res.writeHead(500);res.end('Build failed. Check terminal.');}
}).listen(port,'127.0.0.1',()=>console.log('SUNO AI at http://127.0.0.1:'+port));
