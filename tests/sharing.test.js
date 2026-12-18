import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setupSharing} from '../public/sharing.js';
import {createRelay} from '../relay.js';

test('Standalone mode cannot start a relay session',()=>{
  globalThis.window={location:{protocol:'file:'}};
  assert.equal(setupSharing(assert.fail,assert.fail),null);
});

test('Sender controls isolate consent, queue only future changes and revoke on trip replacement',async t=>{
  globalThis.window=Object.assign(new EventTarget(),{
    location:{protocol:'http:',hostname:'127.0.0.1'},navigator:{onLine:true}
  });
  const relay=createRelay(),requests=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'/relay');
    const body=JSON.parse(options.body);
    requests.push(body);
    const data=relay.handle(body);
    return {ok:!!data,status:data?200:403,json:async()=>data};
  });
  const nodes=new Map();
  function get(id){
    if(!nodes.has(id))nodes.set(id,{});
    return nodes.get(id);
  }
  let train='12952';
  const sharing=setupSharing(get,()=>train);
  t.after(()=>sharing.reset());
  const record=order=>sharing.record({order,source:'Mic',profile:'railway',tier:'high',applies:true,
    event:{kind:'platform',platform:12,train},text:'never send this'});
  record(1);
  await get('familyStart').onclick();
  assert.equal(requests.length,0);
  async function enable(mode){
    get(mode+'Consent').checked=true;
    get(mode+'Consent').onchange();
    await get(mode+'Start').onclick();
  }
  await enable('family');
  const code=get('familyCode').value;
  const view=()=>relay.handle({action:'view',code});
  assert.equal(view().updates.length,0);
  sharing.setOnline(false);
  record(2);
  assert.equal(view().updates.length,0);
  await enable('crowd');
  sharing.setOnline(true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(view().updates.length,1);
  assert.equal(requests.filter(r=>r.action==='publish').length,1);
  await get('familyTwelve').onclick();
  assert.equal(view().sample.platform,12);
  get('familyStop').onclick();
  assert.equal(view(),null);
  assert.equal(get('familyCode').value,'');
  assert.equal(get('shareBadge').textContent,'Crowd');
  record(3);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(requests.filter(r=>r.action==='publish').length,2);
  assert.doesNotMatch(JSON.stringify(requests),/never send this/);
  train='12345';
  sharing.reset();
  assert.equal(get('shareTrain').textContent,train);
  assert.equal(get('shareBadge').textContent,'Off');
  assert.equal(get('crowdConsent').checked,false);
  assert.equal(requests.filter(r=>r.action==='stop').length,2);
  await enable('family');
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(requests.filter(r=>r.action==='stop').length,3);
});
