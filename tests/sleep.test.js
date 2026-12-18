import {test} from 'node:test';
import assert from 'node:assert/strict';
import {settingsHTML,bindSettings} from '../public/view/settings.js';

test('Sleep overrides both app mutes for critical and emergency signals only',async()=>{
  globalThis.window={};
  const vibrations=[];
  navigator.vibrate=pattern=>vibrations.push(pattern);
  let notes=0;
  globalThis.AudioContext=class{
    currentTime=0;
    async resume(){}
    createOscillator(){return {frequency:{},connect:g=>g,start(){notes++;},stop(){}};}
    createGain(){return {connect(){},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}};}
  };
  const {enableTone,notify}=await import('../public/audio/listen.js');
  enableTone();
  const muted={vibrate:false,sound:false};
  notify(muted,'critical');
  notify({sleep:true,vibrate:true,sound:true},'important');
  assert.equal(notes,0);
  assert.equal(vibrations.length,0);
  notify({sound:true,vibrate:true},'critical');
  const normal=notes;
  for(const urgency of ['critical','emergency']){
    const before=notes;
    notify({...muted,sleep:true},urgency);
    assert.ok(notes-before>normal);
    assert.ok(vibrations.at(-1)[0]>vibrations[0][0]);
  }
});

test('Settings warn before sleep, validate phrases and preserve wake lock preference',()=>{
  const prefs=Object.freeze({language:'en-IN',profile:'railway',target:'',awake:true,sleep:false});
  const html=settingsHTML(prefs);
  assert.equal(html.match(/Experimental/g).length,5);
  assert.match(html,/overrides both app mute settings/);
  const fields={language:{},profile:{},sleep:{checked:false},target:{setCustomValidity(v){this.error=v;}}};
  const nodes={targetField:{},targetHint:{},sleepWarning:{}};
  const form={elements:fields};
  let saved;
  bindSettings(form,prefs,id=>nodes[id],next=>{saved=next;});
  assert.ok(fields.target.disabled && nodes.sleepWarning.hidden);
  fields.sleep.checked=true;
  fields.sleep.onchange();
  assert.equal(nodes.sleepWarning.hidden,false);
  fields.profile.value='airport';
  fields.profile.onchange();
  assert.match(nodes.targetHint.textContent,/gate/);
  assert.ok(fields.target.required && !fields.target.disabled);
  fields.target.value='  ';
  fields.target.oninput();
  assert.ok(fields.target.error);
  fields.target.value=' AI 101 ';
  fields.target.oninput();
  assert.equal(fields.target.error,'');
  form.onsubmit({preventDefault(){}});
  assert.deepEqual(saved,{...prefs,sleep:true,profile:'airport',target:'AI 101'});
});
