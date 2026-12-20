import {test} from 'node:test';
import assert from 'node:assert/strict';
import {transcriptPanel} from '../public/view/transcript.js';

test('Debugger is off by default, caps final rows and clears drafts and filtered text',t=>{
  const node=()=>({children:[],append(n){this.children.push(n);},setAttribute(){},replaceChildren(...n){this.children=n;}});
  const nodes={},get=id=>nodes[id]??=node();
  globalThis.document={createElement:node};
  t.after(()=>delete globalThis.document);
  const panel=transcriptPanel(get);
  panel.show('private words',.91,false,'hi-IN');
  assert.equal(get('speechRows').children.length,0);
  get('debugSpeech').checked=true;get('debugSpeech').onchange();
  panel.show('train',null,true,'hi-IN');
  assert.match(get('draftSpeech').textContent,/Draft · train/);
  for(let i=0;i<12;i++)panel.show('<test> '+i,.82,false,'hi-IN','No clear train number');
  const rows=get('speechRows').children;
  assert.equal(rows.length,8);
  assert.match(rows[0].children[0].textContent,/hi-IN · 82% · No clear train number/);
  assert.equal(rows[0].children[1].textContent,'<test> 11');
  assert.equal(get('draftSpeech').textContent,'');
  panel.finish();
  get('clearSpeech').onclick();
  assert.equal(get('transcriptPanel').hidden,true);
  assert.equal(get('speechRows').children.length,0);
});
