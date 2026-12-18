import {test} from 'node:test';
import assert from 'node:assert/strict';

test('Opt-in speech adapter emits final results only and stops on permission denial',async()=>{
  let rec;
  globalThis.window={SpeechRecognition:class{
    start(){rec=this;}
    abort(){this.aborted=true;}
  }};
  const {listen}=await import('../public/audio/listen.js');
  const words=[],errors=[];
  const stop=listen('hi-IN',(...args)=>words.push(args),e=>errors.push(e));
  assert.equal(rec.lang,'hi-IN');
  const results=[{isFinal:false},{isFinal:true,0:{transcript:' १२९५२ ',confidence:.89}}];
  rec.onresult({resultIndex:0,results});
  assert.deepEqual(words,[['१२९५२',.89]]);
  rec.onerror({error:'not-allowed'});
  assert.ok(rec.aborted);assert.match(errors[0],/denied/);
  rec.onresult({resultIndex:1,results});
  stop();assert.equal(words.length,1);assert.equal(errors.length,1);
});
