import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localVoice,speakAlert,stopSpeech} from '../public/audio/speech.js';
import {bindSettings,settingsHTML} from '../public/view/settings.js';
import {describe} from '../public/view/summary.js';
import {messageFor} from '../core/messages.js';

const english={lang:'en-IN',localService:true};
const hindi={lang:'hi-IN',localService:true};
const remote={lang:'hi-IN',localService:false};
const spoken=[];
let voices=[],cancelled=0;
globalThis.window={
  SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},
  speechSynthesis:{getVoices:()=>voices,speak:item=>spoken.push(item),cancel:()=>cancelled++}
};

test('Only local voices in the summary language qualify, preferring Indian variants',()=>{
  voices=[remote,{lang:'hi-IN'},{lang:'en-US',localService:true},english];
  assert.equal(localVoice(false),english);
  assert.equal(localVoice(true),undefined);
  assert.equal(localVoice(false,{getVoices(){throw Error();}}),undefined);
  const warnings=[];
  speakAlert('सूचना',true,text=>warnings.push(text));
  assert.equal(spoken.length,0);
  assert.match(warnings[0],/स्थानीय/);
  voices=[remote,hindi,english];
  speakAlert('सूचना',true,text=>warnings.push(text));
  assert.equal(spoken[0].voice,hindi);
  assert.equal(spoken[0].lang,'hi-IN');
  speakAlert('Second alert',false,text=>warnings.push(text));
  assert.equal(cancelled,1);
  spoken[0].onerror();
  assert.equal(warnings.length,1);
  spoken[1].onerror();
  assert.match(warnings[1],/Speech failed/);
  stopSpeech();
  assert.equal(cancelled,1);
  speakAlert('Third',false,assert.fail);
  stopSpeech();
  assert.equal(cancelled,2);
});

test('Settings warn when the selected language has no local voice and save both options',()=>{
  voices=[english,remote];
  const prefs={language:'en-IN',accessible:false,spoken:false,hi:false};
  const fields={language:{},spoken:{checked:true},accessible:{checked:true},hi:{checked:false}};
  const form={elements:fields};
  const nodes={voiceWarning:{},modal:{addEventListener(){}}};
  let saved;
  bindSettings(form,prefs,id=>nodes[id],next=>{saved=next;});
  assert.ok(nodes.voiceWarning.hidden);
  fields.hi.checked=true;
  fields.hi.onchange();
  assert.equal(nodes.voiceWarning.hidden,false);
  form.onsubmit({preventDefault(){}});
  assert.deepEqual(saved,{...prefs,hi:true,accessible:true,spoken:true});
  assert.match(settingsHTML(saved),/name="spoken" checked/);
  assert.match(settingsHTML(saved),/name="accessible" checked/);
});

test('Accessible vibration is longer but respects the vibration preference',async()=>{
  const {notify}=await import('../public/audio/listen.js');
  const calls=[];
  navigator.vibrate=pattern=>calls.push(pattern);
  notify({accessible:true,vibrate:false},'critical');
  notify({vibrate:true},'important');
  notify({vibrate:true,accessible:true},'important');
  assert.equal(calls.length,2);
  assert.ok(calls[1][0]>calls[0][0]);
});

test('Short English and Hindi alerts preserve action and important numbers',()=>{
  for(const [kind,en,hi] of [
    ['platform','Platform 12','प्लेटफ़ॉर्म 12'],['boarding','Board now','बोर्डिंग'],
    ['cancel','cancelled','रद्द'],['delay','30 minutes','30 मिनट'],
    ['departure','17:25','17:25'],['emergency','Emergency','आपातकाल']
  ]){
    const item={event:{kind,platform:12,minutes:30,departure:'17:25'},allow:true,applies:true};
    assert.ok(messageFor(item,false,true).includes(en));
    assert.ok(messageFor(item,true,true).includes(hi));
  }
  const item={event:{kind:'boarding'},applies:true};
  assert.match(messageFor(item,false,true),/Check the board/);
  assert.match(messageFor(item,true,true),/बोर्ड देखें/);
});

test('Hindi summaries explain filtered records and expected departure',()=>{
  const item={event:{kind:'delay',train:'12952',minutes:30},reason:'Repeated update',
    next:{scheduled:'16:55',minutes:30}};
  assert.match(describe(item,true)[1],/दोहराई/);
  assert.match(describe({...item,applies:true},true)[2],/प्रस्थान 17:25/);
});
