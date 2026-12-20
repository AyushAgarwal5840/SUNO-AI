import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {parse} from '../core/parse.js';
import {localEndpoint,decodeResult,wave} from '../scripts/local-speech.js';
import {levels,toPCM,windows,stationListen} from '../public/audio/station.js';

test('PA greeting and grouped train digits survive without relaxing questions or uncertainty',()=>{
  const expected={train:'12952',kind:'platform',platform:12};
  for(const text of [
    'May I have your attention please? Training #12952, departing from New Delhi, will now leave from Platform #12.',
    'Passengers, may I have your attention, please? Train number 12 95 2 platform twelve.',
    'गाड़ी संख्या १२ ९५ २ प्लेटफॉर्म बारह'
  ])assert.deepEqual(parse(text),expected);
  assert.equal(parse('Train 12952 platform zero three').platform,3);
  for(const text of [
    'May I have your attention please? Train 12952 may use platform 12',
    'May I have your attention please? Train 12952 platform 12?',
    'Train 129 52 passengers at platform twelve',
    'Train 12952 platform 1 2',
    'Train 12952 platform 5. Train 12951 platform 12'
  ])assert.equal(parse(text).kind,'unknown',text);
});

const frame=(x=0)=>new Float32Array(1600).fill(x);
test('Quiet audio is amplified with a cap and packaged as mono 16 kHz PCM',()=>{
  assert.equal(levels(frame(.01)).db,-40);
  const pcm=Buffer.from(toPCM(new Float32Array([.01,-.01,0])));
  assert.equal(pcm.readInt16LE(0),7864);
  assert.equal(pcm.readInt16LE(2),-7864);
  assert.equal(pcm.readInt16LE(4),0);
  const out=wave(pcm);
  assert.equal(out.readUInt32LE(24),16000);
  assert.equal(out.readUInt32LE(40),6);
  assert.deepEqual(out.subarray(44),pcm);
  assert.ok(Buffer.from(toPCM(frame(1))).readInt16LE(0)<32767);
});

test('Pauses inside a sentence stay together, silence and short clicks never transcribe',()=>{
  const clips=[],b=windows(data=>clips.push(data.length/1600));
  const add=(n,x)=>{for(let i=0;i<n;i++)b.push(frame(x));};
  add(400);add(1,.8);add(25);assert.deepEqual(clips,[]);
  add(7,.01);add(12);add(10,.02);add(16);assert.deepEqual(clips,[51]);
  add(5,.02);b.flush();b.flush();assert.deepEqual(clips,[51,5]);
  add(225,.02);b.flush();assert.deepEqual(clips,[51,5,210,75]);
});

test('Unscored or uncertain digits cannot authorize an alert',()=>{
  const result=p=>decodeResult({transcription:[{text:'Train 12952 platform 12',
    tokens:[{text:'Train',p:.99},{text:'12952',p:.99},{text:'platform',p:.99},{text:'12',p}]}]});
  assert.equal(result(undefined).confidence,null);
  assert.equal(result(1.1).confidence,null);
  assert.ok(result(.12).confidence<.72);
  assert.ok(result(.93).confidence>.9);
});

test('Speech accepts bounded, same-origin PCM only',async t=>{
  let count=0;
  const app=createServer(localEndpoint(async (pcm,lang)=>{count++;return {bytes:pcm.length,lang};}));
  app.listen(0,'127.0.0.1');await once(app,'listening');t.after(()=>app.close());
  const origin='http://127.0.0.1:'+app.address().port;
  const request=(from=origin,n=16000,path='en')=>fetch(origin+'/local/'+path,{method:'POST',
    headers:{origin:from,'content-type':'application/octet-stream','x-suno-audio':'pcm16'},body:Buffer.alloc(n)});
  assert.equal((await request('https://example.com')).status,403);
  assert.equal((await request(origin,16001)).status,413);
  assert.equal((await request(origin,16000,'fr')).status,404);
  assert.deepEqual(await (await request()).json(),{bytes:16000,lang:'en'});
  assert.equal(count,1);
});

function mockInput(t,wait){
  let constraints,stops=0,port;
  const track={label:'Test input',stop(){stops++;}};
  const stream={getTracks:()=>[track],getAudioTracks:()=>[track]};
  const patch=(target,key,value)=>{
    const prev=Object.getOwnPropertyDescriptor(target,key);
    Object.defineProperty(target,key,{value,configurable:true});
    t.after(()=>{if(prev)Object.defineProperty(target,key,prev);else delete target[key];});
  };
  patch(globalThis,'AudioContext',class{
    sampleRate=16000;
    audioWorklet={async addModule(){}};
    async resume(){}
    async close(){}
    createMediaStreamSource(){return {connect:x=>x};}
    createBiquadFilter(){return {frequency:{},connect(){}};}
  });
  patch(globalThis,'AudioWorkletNode',class{constructor(){this.port=port={};}disconnect(){}});
  patch(navigator,'mediaDevices',{async getUserMedia(input){constraints=input.audio;await wait;return stream;}});
  return {info:()=>({constraints,stops}),feed:()=>port.onmessage({data:frame(.01)})};
}

test('Stop releases the device immediately and delivers the last utterance exactly once',async t=>{
  const mic=mockInput(t),texts=[],ended=[];
  let respond;
  t.mock.method(globalThis,'fetch',(url,{body})=>{
    assert.equal(url,'/local/en');
    assert.equal(body.byteLength,6*3200);
    return new Promise(resolve=>{respond=()=>resolve(Response.json({text:'Train 12952 platform 12',confidence:.88}));});
  });
  const stop=stationListen('en-IN',s=>texts.push(s),(s,data)=>ended.push(data.finals),()=>{},()=>{},()=>{},'laptop');
  await new Promise(setImmediate);
  assert.deepEqual(mic.info().constraints,{channelCount:1,noiseSuppression:false,autoGainControl:false,
    echoCancellation:false,deviceId:{exact:'laptop'}});
  for(let i=0;i<6;i++)mic.feed();
  stop.finish();stop.finish();
  assert.equal(mic.info().stops,1);assert.deepEqual(ended,[]);
  respond();await new Promise(setImmediate);
  assert.deepEqual(texts,['Train 12952 platform 12']);assert.deepEqual(ended,[1]);
});

test('Cancelling before permission resolves releases a late mic and discards audio',async t=>{
  let grant;
  const mic=mockInput(t,new Promise(resolve=>{grant=resolve;}));
  let calls=0;
  const stop=stationListen('hi-IN',assert.fail,()=>calls++,()=>{},assert.fail,assert.fail);
  await new Promise(setImmediate);stop();grant();await new Promise(setImmediate);
  assert.equal(mic.info().stops,1);assert.equal(calls,1);
});
