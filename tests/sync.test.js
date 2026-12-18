import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyQueue,enqueue,acknowledge,extractUpdate} from '../core/queue.js';
import {createSync,watchConnection} from '../public/sync.js';

function item(order=1,event={kind:'platform',platform:12}){
  return Object.freeze({order,profile:'railway',tier:'high',applies:true,duplicate:false,
    text:'private transcript',next:{name:'private'},source:'Mic',
    event:Object.freeze({...event,train:'01234',text:'private',target:'private'})});
}

test('Only validated railway fields pass through extraction',()=>{
  for(const event of [{kind:'platform',platform:8},{kind:'delay',minutes:8},
    {kind:'departure',departure:'08:01'},{kind:'boarding'},{kind:'boarding',platform:3},{kind:'cancel'}]){
    assert.deepEqual(extractUpdate(item(1,event)),{order:1,train:'01234',...event});
  }
  for(const event of [{kind:'delay',minutes:'secret'},{kind:'platform',platform:99},
    {kind:'departure',departure:'25:15'},{kind:'keyword'},{kind:'emergency'}]){
    assert.equal(extractUpdate(item(1,event)),null);
  }
  for(const fields of [{tier:'medium'},{profile:'custom'},{duplicate:true},{applies:false},{source:'Demo'},{source:'Text'},
    {order:0},{event:{kind:'cancel',train:'private'}}]){
    assert.equal(extractUpdate({...item(),...fields}),null);
  }
});

test('Queue is immutable, bounded and removes only the acknowledged head',()=>{
  const original=Object.freeze(emptyQueue());
  let queue=enqueue(original,item());
  assert.equal(original.pending.length,0);
  assert.equal(enqueue(queue,item()),queue);
  for(let i=2;i<=61;i++)queue=enqueue(queue,item(i));
  assert.equal(queue.pending.length,60);
  assert.equal(queue.overflow,1);
  assert.equal(acknowledge(queue,2),queue);
  assert.equal(acknowledge(queue,1).pending[0].order,2);
});

test('Connection events flush only new, enabled updates in order, once',async()=>{
  const target=new EventTarget();
  target.navigator={onLine:false};
  let state,task;
  const sent=[];
  const sync=createSync(true,s=>{state=s;});
  const stop=watchConnection(target,value=>{task=sync.setOnline(value);});
  sync.record(item(1));
  sync.connect(async update=>{sent.push(update.order);return update.order;});
  sync.record(item(2));
  sync.record(item(3));
  assert.equal(state.pending,2);
  assert.deepEqual(sent,[]);
  target.dispatchEvent(new Event('online'));
  target.dispatchEvent(new Event('online'));
  await task;
  assert.deepEqual(sent,[2,3]);
  assert.equal(state.pending,0);
  await sync.record(item(3));
  assert.deepEqual(sent,[2,3]);
  target.dispatchEvent(new Event('offline'));
  stop();
  target.dispatchEvent(new Event('online'));
  assert.equal(state.online,false);
});

test('A failed or mismatched acknowledgement keeps the original order for retry',async()=>{
  const received=new Map();
  let state,attempt=0;
  const sync=createSync(true,s=>{state=s;});
  sync.connect(async update=>{
    received.set(update.order,update);
    if(++attempt===1)throw Error('acknowledgement lost');
    if(attempt===2)return 99;
    return update.order;
  });
  await sync.record(item());
  assert.ok(state.failed && state.pending===1);
  await sync.retry();
  assert.ok(state.failed && state.pending===1);
  await sync.setOnline(false);
  await sync.setOnline(true);
  assert.equal(received.size,1);
  assert.ok(!state.failed && state.pending===0);
});

test('Disconnect aborts delivery and stale acknowledgements cannot affect a new receiver',async()=>{
  let finish,signal,state;
  const sync=createSync(true,s=>{state=s;});
  sync.connect((update,abort)=>new Promise(resolve=>{signal=abort;finish=resolve;}));
  const old=sync.record(item());
  sync.record(item(2));
  sync.disconnect();
  assert.ok(signal.aborted && !state.enabled && state.pending===0);
  await sync.setOnline(false);
  const sent=[];
  sync.connect(async update=>{sent.push(update.order);return update.order;});
  sync.record(item());
  finish(1);
  await old;
  assert.equal(state.pending,1);
  await sync.setOnline(true);
  assert.deepEqual(sent,[1]);
});

test('Going offline during delivery retries the same item before newer updates',async()=>{
  const sync=createSync(true);
  const attempts=[];
  sync.connect((update,signal)=>{
    attempts.push(update.order);
    if(attempts.length>1)return update.order;
    return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('offline'))));
  });
  const pending=sync.record(item(1));
  await sync.setOnline(false);
  await pending;
  await sync.record(item(2));
  await sync.setOnline(true);
  assert.deepEqual(attempts,[1,1,2]);
});
