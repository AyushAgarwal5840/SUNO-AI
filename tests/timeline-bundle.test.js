import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from '../scripts/build.js';

test('Bundled History keeps questions and sleep windows scoped to each railway trip',async()=>{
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
  let rec;
  globalThis.window={scrollTo(){},SpeechRecognition:class{start(){rec=this;}abort(){}}};
  globalThis.document={getElementById:get,querySelectorAll:()=>[],createElement:node,
    querySelector:s=>get(s.slice(1)),body:node(),addEventListener(){}};
  const script=build().split('<script type="module">')[1].split('</script>')[0];
  await import('data:text/javascript;base64,'+Buffer.from(script).toString('base64'));
  const click=id=>get(id).onclick();
  function speak(transcript,confidence=1){
    rec.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript,confidence}}]});
  }
  click('history');
  assert.match(get('journeyFacts').innerHTML,/21:55/);
  assert.match(get('updates').innerHTML,/16:25/);
  assert.equal(get('suggestions').children.length,5);
  get('suggestions').children[3].onclick();
  assert.match(get('answer').textContent,/1 distinct delay update/);
  click('back');click('live');click('history');
  assert.ok(get('answer').hidden);
  assert.match(get('updates').innerHTML,/No confirmed/);
  click('back');
  get('options').elements={language:{},sleep:{checked:true}};
  click('settings');
  get('options').onsubmit({preventDefault(){}});
  click('start');click('go');
  speak('12952 delayed by 20 minutes <b>test</b>',.83);
  speak('12952 delayed by 20 minutes');
  speak('12952 platform 9',.61);
  speak('12951 cancelled');
  click('history');
  assert.match(get('updates').innerHTML,/83% confidence/);
  assert.match(get('updates').innerHTML,/&lt;b&gt;test&lt;\/b&gt;/);
  assert.equal(get('updates').innerHTML.match(/<details>/g).length,1);
  get('question').value='What did I miss while sleeping?';
  get('askForm').onsubmit({preventDefault(){}});
  assert.match(get('answer').textContent,/Delay 20 min/);
  assert.doesNotMatch(get('answer').textContent,/Platform|cancelled/);
  speak('12952 delayed by 10 minutes');
  assert.match(get('answer').textContent,/20 → 10 min/);
  get('suggestions').children[3].onclick();
  assert.match(get('answer').textContent,/2 distinct delay updates/);
  click('back');click('start');click('start');click('go');click('history');
  get('suggestions').children[0].onclick();
  assert.match(get('answer').textContent,/No confirmed/);
  speak('Evacuate the station');
  assert.match(get('answer').textContent,/Evacuate the station/);
  assert.doesNotMatch(get('answer').textContent,/Delay/);
});
