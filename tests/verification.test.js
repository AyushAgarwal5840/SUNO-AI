import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

test('A missing recognition score cannot inherit full confidence, even for a safety phrase',async()=>{
  let recognition;
  globalThis.window={SpeechRecognition:class{start(){recognition=this;}abort(){}}};
  const {listen}=await import('../public/audio/listen.js');
  const heard=[];
  const stop=listen('en-IN',(text,score)=>heard.push([text,score]),()=>{});
  const results=[undefined,null,NaN,Infinity,'1',.72].map(confidence=>({
    isFinal:true,0:{transcript:'Evacuate the station',confidence}
  }));
  recognition.onresult({resultIndex:0,results});
  assert.deepEqual(heard,[['Evacuate the station',.72]]);
  stop();
});

test('Terminal replay follows the browser defaults with exactly one interruption',()=>{
  const output=execFileSync(process.execPath,['scripts/demo.js'],{encoding:'utf8'});
  const [history,replay]=output.split('Demo replay');
  assert.match(history,/DENY · Alerts muted/);
  assert.deepEqual(replay.match(/ALLOW|DENY/g),['DENY','DENY','ALLOW']);
  assert.match(replay,/ALLOW · Matches your trip · Platform 12/);
});
