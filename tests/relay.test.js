import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createRelay} from '../relay.js';
import {createApp} from '../server.js';
import {describeUpdate} from '../core/sharing.js';
import {createSync} from '../public/sync.js';

const start=(mode,train='01234')=>({action:'start',mode,train,consent:true});
const fact=(order,platform=7,train='01234')=>({train,kind:'platform',platform,order});
const send=(owner,update)=>({owner,update,action:'publish'});
const sample=(owner,platform)=>({owner,platform,action:'sample'});
const stop=owner=>({action:'stop',owner});
const view=code=>({action:'view',code});
const compare=owner=>({action:'compare',owner});

test('Each mode needs explicit consent, and capabilities have separate roles',()=>{
  const {handle}=createRelay();
  for(const mode of ['family','crowd']){
    for(const consent of [false,undefined,'true',1])assert.equal(handle({...start(mode),consent}),null);
    assert.equal(handle({...start(mode),name:'private'}),null);
  }
  assert.equal(handle(start('other')),null);
  assert.equal(handle(start('family','name')),null);
  const family=handle(start('family')), crowd=handle(start('crowd'));
  assert.notEqual(family.owner,family.code);
  assert.equal(crowd.code,null);
  for(const request of [view(null),view(family.owner),view(crowd.owner),compare(family.owner),
    compare(family.code),stop(family.code),send(family.code,fact(1)),sample(family.code,7)]){
    assert.equal(handle(request),null);
  }
});

test('Family feed accepts only validated facts and rejects personal fields and cross-trip writes',()=>{
  const {handle}=createRelay(()=>5000);
  const {owner,code}=handle(start('family'));
  for(const field of ['name','destination','transcript','audio','location','token','extra']){
    assert.equal(handle(send(owner,{...fact(1),[field]:'private'})),null);
  }
  assert.equal(handle(send(owner,fact(1,7,'12345'))),null);
  assert.equal(handle(send(owner,fact(1,90))),null);
  assert.equal(handle(send(owner,{kind:'unknown',train:'01234',order:1})),null);
  assert.deepEqual(handle(send(owner,fact(1))),{order:1});
  handle(send(owner,fact(1,12)));
  assert.deepEqual(handle(view(code)),{train:'01234',updates:[{kind:'platform',platform:7,at:5000}],sample:null});
  for(let i=2;i<=62;i++)handle(send(owner,fact(i,i%2?7:12)));
  const feed=handle(view(code));
  assert.equal(feed.updates.length,60);
  assert.equal(feed.updates[0].platform,12);
  handle(sample(owner,7));
  assert.equal(handle(view(code)).sample.platform,7);
  assert.ok(handle(stop(owner)).stopped);
  for(const request of [view(code),send(owner,fact(63)),sample(owner,12)])assert.equal(handle(request),null);
});

test('Crowd returns anonymous counts grouped by train and type, one latest report per session',()=>{
  let time=100;
  const {handle}=createRelay(()=>time);
  const a=handle(start('crowd')).owner,b=handle(start('crowd')).owner;
  const other=handle(start('crowd','12345')).owner;
  const family=handle(start('family')).owner;
  handle(send(other,fact(1,12,'12345')));
  handle(send(family,fact(1,12)));
  handle(send(a,fact(1)));
  handle(send(a,fact(2)));
  handle(sample(a,12));
  handle(sample(b,7));
  const single=handle(compare(a));
  assert.deepEqual(single.reports,[{kind:'platform',status:'Single report',counts:[{label:'Platform 7',count:1}]}]);
  assert.equal(single.samples[0].status,'Conflicting reports');
  handle(send(b,fact(1)));
  assert.equal(handle(compare(a)).reports[0].status,'Matching reports');
  handle(send(b,fact(2,12)));
  handle(send(b,{order:3,train:'01234',kind:'delay',minutes:15}));
  const results=handle(compare(a));
  assert.equal(results.reports[0].status,'Conflicting reports');
  assert.equal(results.reports[1].counts[0].label,'Delay of 15 min');
  assert.doesNotMatch(JSON.stringify(results),/owner|train|order|01234|timestamp|sessionId/);
  handle(stop(b));
  assert.equal(handle(compare(b)),null);
  assert.equal(handle(compare(a)).reports.length,1);
  assert.equal(handle(compare(a)).samples[0].status,'Single report');
  time+=300000;
  assert.deepEqual(handle(compare(a)),{reports:[],samples:[]});
  time+=1500000;
  assert.equal(handle(compare(a)),null);
  assert.equal(handle(send(family,fact(2))),null);
});

test('Remaining dashboard labels identify only the announced fact',()=>{
  assert.equal(describeUpdate({kind:'boarding'}),'Boarding');
  assert.equal(describeUpdate({kind:'boarding',platform:8}),'Boarding on platform 8');
  assert.equal(describeUpdate({kind:'departure',departure:'03:05'}),'Departure at 03:05');
  assert.equal(describeUpdate({kind:'cancel'}),'Cancelled');
});

test('Loopback HTTP relay checks origin and content type and accepts queued updates after reconnect',async t=>{
  const server=createApp().listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  const url=origin+'/relay';
  const post=(body,headers={})=>fetch(url,{method:'POST',headers:{origin,'content-type':'application/json',...headers},
    body:JSON.stringify(body)});
  assert.equal((await fetch(url)).status,403);
  assert.equal((await post(start('family'),{origin:'https://example.org'})).status,403);
  assert.equal((await post(start('family'),{'content-type':'text/plain'})).status,403);
  assert.equal((await post({extra:'x'.repeat(1200)})).status,413);
  const {owner,code}=await (await post(start('family'))).json();
  const sync=createSync(false);
  sync.connect(async update=>(await (await post(send(owner,update))).json()).order);
  const record=order=>sync.record({source:'Mic',profile:'railway',applies:true,tier:'high',
    order,event:fact(order),text:'private'});
  await record(1);
  assert.equal((await (await post(view(code))).json()).updates.length,0);
  await sync.setOnline(true);
  await record(1);
  const response=await post(view(code));
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal((await response.json()).updates.length,1);
  await post(stop(owner));
  assert.equal((await post(view(code))).status,403);
});
