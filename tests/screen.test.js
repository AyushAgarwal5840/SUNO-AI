import {test} from 'node:test';
import assert from 'node:assert/strict';
globalThis.window={};
const {holdScreen}=await import('../public/audio/listen.js');
test('Releases a pending wake lock when the passenger stops',async()=>{
  let released=false,reported=false;
  const end=holdScreen(()=>{reported=true;},{request:async()=>({async release(){released=true;}})});
  end();
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(released);
  assert.equal(reported,false);
});
test('Wake lock denial leaves an explicit warning',async()=>{
  let status='';
  const end=holdScreen(message=>{status=message;},{request:async()=>{throw new Error('denied');}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(status,/unavailable/);
  end();
});
