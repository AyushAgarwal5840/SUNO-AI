import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from './scripts/build.js';
import {createRelay,serveRelay} from './relay.js';
import {pathToFileURL} from 'node:url';
import {installed,localEndpoint} from './scripts/local-speech.js';
const port=Number(process.env.PORT||4173);
export function createApp(speech=installed()?localEndpoint():null){
  const relay=createRelay();
  const timer=setInterval(relay.prune,30000);
  timer.unref();
  const app=createServer((req,res)=>{
    if(speech && req.url.startsWith('/local/'))return speech(req,res);
    if(req.url==='/sample.flac'&&req.method==='GET'){
      try{
        const clip=readFileSync('public/assets/announcement.flac');
        res.writeHead(200,{'Content-Type':'audio/flac'});
        return res.end(clip);
      }catch{res.writeHead(404);return res.end();}
    }
    if(req.url==='/relay')return serveRelay(req,res,relay);
    if(req.url==='/favicon.ico'){res.writeHead(204);return res.end();}
    if(req.method!=='GET'||!['/','/index.html'].includes(req.url)){
      res.writeHead(404);return res.end('Not found');
    }
    try{
      const page=build(Boolean(speech));
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
        'Content-Security-Policy':"frame-ancestors 'none'",'Referrer-Policy':'no-referrer'});
      res.end(page);
    }catch(err){console.error(err);res.writeHead(500);res.end('Build failed. Check terminal.');}
  });
  app.on('close',()=>clearInterval(timer));
  return app;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(installed()?'Local Whisper ready.':'Browser speech only. Install Whisper with npm run setup:speech.');
  createApp().listen(port,'127.0.0.1',()=>console.log('SUNO AI at http://127.0.0.1:'+port));
}
