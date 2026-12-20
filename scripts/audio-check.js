// Local integration check. Pipe a permitted recording through FFmpeg, never a live device.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {once} from 'node:events';
import cedar from '@cedar-policy/cedar-wasm/nodejs';
import {createApp} from '../server.js';
import {installed} from './local-speech.js';
import {windows,toPCM,levels} from '../public/audio/station.js';
import {decide} from '../core/monitor.js';
import {sample,scenario,earlier} from '../core/scenario.js';
import {changesFor} from '../core/journey.js';
import {answer,questions} from '../core/assistant.js';

if(!installed())throw Error('Run npm run setup:speech first.');
const path=process.argv[2]||'public/assets/announcement.flac';
const audio=execFileSync('ffmpeg',['-loglevel','error','-i',path,'-af','highpass=f=115,apad=pad_dur=2',
  '-t','60','-ar','16000','-ac','1','-f','f32le','pipe:1'],{maxBuffer:4e6});
const clips=[], chunks=windows(frame=>clips.push(frame));
for(let n=0;n+6400<=audio.length;n+=6400){
  chunks.push(new Float32Array(audio.buffer,audio.byteOffset+n,1600));
}
chunks.flush();
const app=createApp().listen(0,'127.0.0.1');
await once(app,'listening');
const origin='http://127.0.0.1:'+app.address().port;
const policy=readFileSync('aws/interrupt.cedar','utf8');
const output={cedar:cedar.getCedarVersion(),audio:[],replay:[]};
try{
  for(const clip of clips){
    const res=await fetch(origin+'/local/'+(process.argv[3]||'en'),{method:'POST',
      headers:{origin,'content-type':'application/octet-stream','x-suno-audio':'pcm16'},body:toPCM(clip)});
    if(!res.ok)throw Error('Speech check failed '+res.status);
    const result=await res.json();
    const item=decide(cedar,policy,{...sample,platform:5},result.text,{confidence:result.confidence});
    output.audio.push({...result,level:levels(clip).db,event:item.event,allow:item.allow,reason:item.reason});
  }
}finally{app.close();}
let trip={...sample};
const changes=[];
for(const [time,text] of [...earlier,...scenario.map((s,i)=>['16:'+(33+i),s])]){
  const item=decide(cedar,policy,trip,text,{delayAlerts:false});
  changes.push(...changesFor(trip,item,{time,confidence:1,text}));
  trip=item.next;
  output.replay.push({time,text,allow:item.allow,reason:item.reason,platform:trip.platform,train:item.event.train});
}
output.answer=answer(questions[1],{trip,changes});
console.log(JSON.stringify(output,null,2));
if(!process.argv[2]&&!(output.audio.length===1&&output.audio[0].allow&&output.audio[0].event.platform===12))
  process.exitCode=1;
