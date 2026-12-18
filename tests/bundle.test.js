import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from '../scripts/build.js';

// Run the exact inline module with the WebAssembly web build and small DOM test doubles.
test('Standalone bundle boots, suppresses noise, changes platform and isolates live sessions',async()=>{
  const html=build();
  const nodes=new Map();
  const next=[];
  function node(){
    return {style:{},setAttribute(){},focus(){},children:[],classList:{toggle(){}},
      replaceChildren(){this.children=[];},append(el){this.children.push(el);},
      showModal(){this.open=true;},close(){this.open=false;}};
  }
  const get=id=>nodes.get(id);
  for(const [,id] of html.matchAll(/ id="(\w+)"/g))nodes.set(id,node());
  for(const id of ['ack','go'])nodes.set(id,node());
  globalThis.window={scrollTo(){}};
  globalThis.document={getElementById:get,querySelector:s=>get(s.slice(1)),querySelectorAll:()=>[],createElement:node,body:node(),addEventListener(){}};
  const script=html.split('<script type="module">')[1].split('</script>')[0];
  const url='data:text/javascript;base64,'+Buffer.from(script).toString('base64');
  try{await import(url);}catch(err){assert.fail(err.message.slice(0,160));}
  assert.equal(get('platform').textContent,'05');
  assert.equal(get('departure').textContent,'21:55');
  assert.equal(get('events').children.length,3);
  const old=globalThis.setTimeout;
  globalThis.setTimeout=fn=>{next.push(fn);return 1;};
  try{
    get('start').onclick();
    next.shift()();next.shift()();
    assert.ok(!get('modal').open);
    next.shift()();
    assert.equal(get('modal').open,true);
    assert.equal(get('platform').textContent,'12');
    assert.match(get('content').innerHTML,/5 → 12/);
    get('ack').onclick();
    get('all').onclick();
    get('ignored').onclick();
    assert.equal(get('records').children.length,3);
    get('back').onclick();
    get('live').onclick();
    assert.equal(get('platform').textContent,'05');
    assert.equal(get('events').children.length,0);
    get('start').onclick();
    assert.match(get('sub').textContent,/unavailable/);
  }finally{globalThis.setTimeout=old;}
});
