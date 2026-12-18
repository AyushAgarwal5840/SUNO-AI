import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from '../scripts/build.js';

test('Standalone live session filters confidence, applies preferences and suppresses repeated warnings',async()=>{
  const nodes=new Map();
  function node(){
    return {style:{},children:[],classList:{toggle(){}},setAttribute(){},focus(){},
      replaceChildren(){this.children=[];},append(child){this.children.push(child);},
      showModal(){this.open=true;},close(){this.open=false;}};
  }
  function get(id){
    if(!nodes.has(id))nodes.set(id,node());
    return nodes.get(id);
  }
  let recognizer;
  globalThis.window={SpeechRecognition:class {
    start(){recognizer=this;}
    abort(){}
  }};
  globalThis.document={getElementById:get,querySelectorAll:()=>[],createElement:node,
    querySelector:s=>get(s.slice(1)),body:node(),addEventListener(){}};
  const script=build().split('<script type="module">')[1].split('</script>')[0];
  await import('data:text/javascript;base64,'+Buffer.from(script).toString('base64'));
  function speak(transcript,confidence){
    recognizer.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript,confidence}}]});
  }
  get('live').onclick();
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
});
