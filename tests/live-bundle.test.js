import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from '../scripts/build.js';

test('Standalone live session filters confidence, applies preferences and suppresses repeated warnings',async()=>{
  const nodes=new Map();
  function node(){
    return {style:{},children:[],classList:{toggle(){}},setAttribute(){},focus(){},
      replaceChildren(...children){this.children=children;},append(child){this.children.push(child);},
      showModal(){this.open=true;},close(){this.open=false;}};
  }
  function get(id){
    if(!nodes.has(id))nodes.set(id,node());
    return nodes.get(id);
  }
  let recognizer;
  globalThis.window={SpeechRecognition:class {
    start(){recognizer=this;}
    stop(){this.finishing=true;}
    abort(){this.aborted=true;}
  }};
  globalThis.document={getElementById:get,querySelectorAll:()=>[],createElement:node,
    querySelector:s=>get(s.slice(1)),body:node(),addEventListener(){}};
  const script=build().split('<script type="module">')[1].split('</script>')[0];
  await import('data:text/javascript;base64,'+Buffer.from(script).toString('base64'));
  function speak(transcript,confidence){
    recognizer.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript,confidence}}]});
  }
  get('live').onclick();
  get('speechProvider').value='auto';
  get('speechProvider').onchange();
  assert.equal(get('start').disabled,true);
  get('speechProvider').value='browser';
  get('speechProvider').onchange();
  get('debugSpeech').checked=true;
  get('debugSpeech').onchange();
  get('start').onclick();
  get('go').onclick();
  recognizer.onaudiostart();
  assert.match(get('sub').textContent,/Mic connected/);
  recognizer.onresult({resultIndex:0,results:[{isFinal:false,0:{transcript:'12952 platform three'}}]});
  assert.match(get('sub').textContent,/Speech detected/);
  assert.match(get('draftSpeech').textContent,/12952 platform three/);
  assert.equal(get('records').children.length,0);
  get('start').onclick();
  assert.equal(recognizer.finishing,true);
  assert.equal(get('start').disabled,true);
  recognizer.onend();
  assert.match(get('sub').textContent,/no final transcript/);
  assert.equal(get('start').disabled,false);
  get('start').onclick();
  get('go').onclick();
  speak('private words',undefined);
  speak('12952 platform 3',.3);
  assert.match(get('speechRows').children[0].children[0].textContent,/30% · Low confidence/);
  assert.equal(get('speechRows').children[1].children[1].textContent,'private words');
  get('start').onclick();
  recognizer.onend();
  assert.match(get('sub').textContent,/0 saved.*1 discarded for low confidence.*1 without a confidence score/);
  assert.equal(get('records').children.length,0);
  get('start').onclick();
  get('go').onclick();
  get('start').onclick();
  get('demo').onclick();
  assert.equal(get('speechRows').children.length,0);
  assert.equal(get('debugSpeech').checked,false);
  assert.equal(recognizer.aborted,true);
  speak('12952 platform three',.99);
  get('live').onclick();
  assert.equal(get('records').children.length,0);
  get('start').onclick();
  get('go').onclick();
  speak('12952 platform 7',.4);
  assert.equal(get('records').children.length,0);
  speak('12952 platform 7',.6);
  assert.match(get('events').children[0].innerHTML,/Unconfirmed/);
  assert.equal(get('platform').textContent,'05');
  speak('12952 departure at 20:00',.9);
  assert.equal(get('departure').textContent,'20:00');
  assert.equal(get('modal').open,false);
  speak('Evacuate the station',1);
  assert.equal(get('heading').textContent,'Emergency');
  get('ack').onclick();
  speak('Please evacuate the station!',1);
  assert.equal(get('modal').open,false);
  get('options').elements={language:{},delayAlerts:{checked:true}};
  get('settings').onclick();
  get('options').onsubmit({currentTarget:get('options'),preventDefault(){}});
  get('start').onclick();
  get('go').onclick();
  speak('12952 delayed by 10 minutes <test>',1);
  assert.match(get('content').innerHTML,/&lt;test&gt;/);
  assert.equal(get('departure').textContent,'17:05');
  assert.equal(get('modal').open,true);
  get('ack').onclick();
  get('start').onclick();
  speak('Train number twelve thousand nine hundred fifty two on platform three',.95);
  recognizer.onend();
  assert.equal(get('platform').textContent,'03');
  assert.match(get('sub').textContent,/2 saved in History · 2 alerts/);
  assert.equal(get('start').disabled,false);
  speak('12952 platform 4',1);
  assert.equal(get('platform').textContent,'03');
});
