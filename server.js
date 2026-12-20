import {createServer} from 'node:http';
import {build} from './scripts/build.js';
import {createRelay,serveRelay} from './relay.js';
import {pathToFileURL} from 'node:url';
const port=Number(process.env.PORT||4173);
export function createApp(){
  const relay=createRelay();
  const timer=setInterval(relay.prune,30000);
  timer.unref();
  const app=createServer((req,res)=>{
    if(req.url==='/relay')return serveRelay(req,res,relay);
    if(req.url==='/favicon.ico'){res.writeHead(204);return res.end();}
    if(req.method!=='GET'||!['/','/index.html'].includes(req.url)){
      res.writeHead(404);return res.end('Not found');
    }
    try{
      const page=build();
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
        'Content-Security-Policy':"frame-ancestors 'none'",'Referrer-Policy':'no-referrer'});
      res.end(page);
    }catch(err){console.error(err);res.writeHead(500);res.end('Build failed. Check terminal.');}
  });
  app.on('close',()=>clearInterval(timer));
  return app;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  createApp().listen(port,'127.0.0.1',()=>console.log('SUNO AI at http://127.0.0.1:'+port));
