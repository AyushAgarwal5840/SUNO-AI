import {test} from 'node:test';
import assert from 'node:assert/strict';
import {historyRecord} from '../core/privacy.js';
import {recentRepeat} from '../core/journey.js';
import {build} from '../scripts/build.js';

test('Live discarded records contain no raw text, unrelated identities or trip copy',()=>{
  const source=Object.freeze({source:'Mic',time:'18:00',at:500,order:3,reason:'Another train',
    urgency:'irrelevant',tier:'high',text:'private phrase',event:{train:'12951',target:'private'},
    next:{name:'private name'}});
  for(const input of [source,{...source,urgency:'informational',duplicate:true}]){
    const record=historyRecord(input);
    assert.equal(record.reason,source.reason);
    assert.equal(record.time,source.time);
    assert.doesNotMatch(JSON.stringify(record),/private|12951/);
    assert.equal(recentRepeat([record],'private phrase',record.event,600),false);
  }
  for(const input of [{...source,source:'Demo'},{...source,urgency:'critical'},
    {...source,urgency:'informational',tier:'medium'}]){
    assert.equal(historyRecord(input),input);
  }
});

test('Standalone app reflects connection hints and never renders discarded mic text',async()=>{
  const nodes=new Map();
  function node(){
    return {style:{},classList:{toggle(){}},focus(){},setAttribute(){},children:[],
      append(child){this.children.push(child);},replaceChildren(){this.children=[];},
      showModal(){this.open=true;},close(){this.open=false;}};
  }
  function get(id){
    if(!nodes.has(id))nodes.set(id,node());
    return nodes.get(id);
  }
  let rec;
  globalThis.window=new EventTarget();
  window.navigator={onLine:false};
  window.SpeechRecognition=class{start(){rec=this;}abort(){}};
  globalThis.document={getElementById:get,querySelectorAll:()=>[],createElement:node,
    querySelector:s=>get(s.slice(1)),body:node(),addEventListener(){}};
  const script=build().split('<script type="module">')[1].split('</script>')[0];
  await import('data:text/javascript;base64,'+Buffer.from(script).toString('base64'));
  const click=id=>get(id).onclick();
  assert.equal(get('offline').hidden,false);
  click('privacy');
  assert.match(get('content').innerHTML,/Sharing is off/);
  assert.match(get('connection').textContent,/offline/);
  window.dispatchEvent(new Event('online'));
  assert.equal(get('offline').hidden,true);
  assert.match(get('connection').textContent,/online/);
  click('close');
  get('records').children[0].onclick();
  assert.match(get('content').innerHTML,/12951 Rajdhani Express/);
  click('ack');click('live');click('start');click('go');
  const speak=transcript=>rec.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript,confidence:.96}}]});
  for(const text of ['12951 private sentence platform 9','12952 private sentence platform 5','private sentence']){
    speak(text);
    assert.doesNotMatch(get('sub').textContent,/private sentence/);
    get('records').children[0].onclick();
    assert.match(get('content').innerHTML,/Transcript discarded/);
    assert.doesNotMatch(get('content').innerHTML,/private sentence|12951/);
    click('ack');
  }
  speak('12952 platform 7');
  assert.match(get('content').innerHTML,/12952 platform 7/);
  click('ack');
  window.dispatchEvent(new Event('offline'));
  assert.equal(get('offline').hidden,false);
  speak('12952 delayed by 10 minutes');
  assert.equal(get('departure').textContent,'17:05');
  window.dispatchEvent(new Event('online'));
  assert.equal(get('records').children.length,5);
});
