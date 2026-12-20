import {existsSync} from 'node:fs';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

const cli=resolve('.local-speech/Release/whisper-cli'+(process.platform==='win32'?'.exe':''));
const model=resolve('.local-speech/ggml-small-q5_1.bin');
export const installed=()=>existsSync(cli)&&existsSync(model);
const limit=25*32000;

export function wave(pcm){
  const head=Buffer.alloc(44);
  head.write('RIFF');head.writeUInt32LE(36+pcm.length,4);head.write('WAVEfmt ',8);
  head.writeUInt32LE(16,16);head.writeUInt16LE(1,20);head.writeUInt16LE(1,22);
  head.writeUInt32LE(16000,24);head.writeUInt32LE(32000,28);
  head.writeUInt16LE(2,32);head.writeUInt16LE(16,34);head.write('data',36);
  head.writeUInt32LE(pcm.length,40);
  return Buffer.concat([head,pcm]);
}

// Token likelihood is a screening heuristic, not a calibrated accuracy percentage.
// Never inject a watched train, a destination or a platform into the model prompt.
export function decodeResult(result){
  const rows=result.transcription??[];
  const text=rows.map(x=>x.text.trim()).join(' ').trim();
  const tokens=rows.flatMap(x=>x.tokens??[]).filter(t=>!t.text.startsWith('[_')&&t.text.trim());
  const scores=tokens.map(t=>t.p);
  if(!text||!scores.length||scores.some(p=>!Number.isFinite(p)||p<0||p>1))
    return {text,confidence:null};
  const avg=xs=>xs.reduce((n,x)=>n+x,0)/xs.length;
  const numbers=tokens.filter(t=>/\d|[०-९]|\b(?:one|two|three|four|five|six|seven|eight|nine|zero|ten|eleven|twelve)\b/i.test(t.text));
  const uncertain=numbers.some(t=>t.p<.15);
  const score=Math.min(avg(scores),numbers.length?avg(numbers.map(t=>t.p)):1,uncertain ? 0.69 : 1);
  return {text,confidence:score,language:result.result?.language};
}

export async function transcribe(pcm,lang,signal){
  const folder=await mkdtemp(join(tmpdir(),'suno-'));
  try{
    const output=join(folder,'result');
    const args=['-m',model,'-ng','-t','6','-bs','2','-l',lang,'-np','-ojf','-of',output,'-f','-'];
    const child=spawn(cli,args,{stdio:['pipe','ignore','ignore'],windowsHide:true,timeout:45000});
    child.stdin.on('error',()=>{}); // child exit handles early closes
    const kill=()=>child.kill();
    signal?.addEventListener('abort',kill,{once:true});
    try{
      const done=once(child,'close');
      if(signal?.aborted)kill();
      child.stdin.end(wave(pcm));
      const [status]=await done;
      if(status!==0)throw Error('Local transcription stopped');
      return decodeResult(JSON.parse(await readFile(output+'.json','utf8')));
    }finally{signal?.removeEventListener('abort',kill);}
  }finally{await rm(folder,{force:true,recursive:true,maxRetries:3});}
}

export function localEndpoint(recognize=transcribe,uploadTimeout=15000){
  let busy=false;
  return async function serve(req,res){
    const host='127.0.0.1:'+req.socket.localPort;
    const send=(status,data={})=>{
      if(res.destroyed)return;
      res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});
      res.end(JSON.stringify(data));
    };
    if(req.method!=='POST'||req.headers.host!==host||req.headers.origin!=='http://'+host||
      req.headers['content-type']!=='application/octet-stream'||req.headers['x-suno-audio']!=='pcm16')return send(403);
    const lang=/^\/local\/(hi|en|auto)$/.exec(req.url)?.[1];
    if(!lang)return send(404);
    const length=Number(req.headers['content-length']);
    if(!Number.isInteger(length)||length>limit||length<16000||length%2)return send(413);
    if(busy)return send(429);
    busy=true;
    const controller=new AbortController();
    res.once('close',()=>controller.abort());
    req.setTimeout(uploadTimeout,()=>req.destroy());
    try{
      const chunks=[];
      for await(const chunk of req)chunks.push(chunk);
      // The socket is idle while Whisper runs. Its own process timeout bounds inference.
      req.setTimeout(0);
      const pcm=Buffer.concat(chunks);
      if(pcm.length!==length)return send(400);
      send(200,await recognize(pcm,lang,controller.signal));
    }catch{send(503);}finally{busy=false;}
  };
}
