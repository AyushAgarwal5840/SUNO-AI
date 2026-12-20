import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import cedar from '@cedar-policy/cedar-wasm/nodejs';
import {sample} from '../core/scenario.js';
import {decide} from '../core/monitor.js';
import {messageFor} from '../core/messages.js';
import {profiles} from '../core/profiles/index.js';
import {describe} from '../public/view/summary.js';

const policy=readFileSync('aws/interrupt.cedar','utf8');
const trip=Object.freeze({...sample,platform:5});
const check=(text,options={},state=trip)=>decide(cedar,policy,state,text,options);
const route='Mumbai Rajdhani to Mumbai Central';

test('Exact name and destination authorize a numberless update through Cedar',()=>{
  const text='Train MUMBAI Rajdhani for Mumbai Central, now boarding on platform twelve.';
  const item=check(text);
  assert.equal(item.event.matchedBy,'nameAndDestination');
  assert.ok(item.allow && item.next.boarding);
  assert.equal(item.next.platform,12);
  assert.equal(check(text,{},item.next).duplicate,true);
  assert.equal(check(text,{confidence:.6}).applies,false);
  assert.equal(decide(cedar,'forbid(principal,action,resource);',trip,text).allow,false);
  assert.equal(check('मुंबई राजधानी मुंबई सेंट्रल के लिए अब प्लेटफॉर्म ८',{},
    {...trip,name:'मुंबई राजधानी',to:'मुंबई सेंट्रल'}).next.platform,8);
});

for(const subject of ['Mumbai Rajdhani','Mumbai Central','Rajdhani to Mumbai Central',
  'Mumbai Rajdhani Express to Mumbai Central','Mumbai Rajdhani to Mumbai',
  'Mumbai Rajdhani to Mumbai Central West','Mumbai Rajdhani to Mumbai Centrall',
  'New Mumbai Rajdhani to Mumbai Central','12951 '+route,route+' and 12952 and 12953',
  route+' 129520',route+' might be at',route+' or another train']){
  test('Uncertain route stays silent • '+subject,()=>{
    const result=check(subject+' platform 8');
    assert.equal(result.allow,false);
    assert.deepEqual(result.next,trip);
  });
}

for(const [profile,target,text] of [
  ['airport','AI 101','Flight AI 101 now boarding at gate 3'],
  ['hospital','Token 42','Token 42 please proceed to room 7'],
  ['campus','Physics','Physics lecture in room 3'],
  ['queue','Token 42','Now serving token 42 at counter 2'],
  ['custom','Blue group','Please welcome the BLUE group']
]){
  test(profile+' keyword alerts are scoped and Cedar controlled',()=>{
    const options={profile,target};
    const item=check(text,options);
    assert.ok(item.allow && !item.applies);
    assert.deepEqual(item.next,trip);
    assert.equal(describe(item)[2],target);
    assert.ok(messageFor(item,true).includes(target));
    assert.equal(check(text,{...options,target:target+'s'}).allow,false);
    assert.equal(check(text,{...options,confidence:.6}).allow,false);
    assert.equal(check(text,{...options,sleep:true}).allow,false);
    assert.equal(check(text,{...options,history:[{...item,text,at:0}],now:100}).duplicate,true);
    assert.equal(check('12952 cancelled',options).allow,false);
    assert.ok(check('Evacuate the station',{...options,sleep:true}).allow);
    assert.equal(decide(cedar,'forbid(principal,action,resource);',trip,text,options).allow,false);
    if(profiles[profile].terms.length)assert.equal(check(target,options).allow,false);
  });
}

test('Unknown profiles, empty targets and partial tokens fail closed',()=>{
  for(const [profile,target] of [['missing','Token 42'],['custom','.*'],['queue','Token 4']])
    assert.equal(check('Token 42 counter 3',{profile,target}).allow,false);
});

test('Sleep mutes important interruptions without losing changes',()=>{
  const options={sleep:true,delayAlerts:true};
  for(const text of ['12952 delayed by 15 minutes','12952 departure at 18:00']){
    const item=check(text,options);
    assert.ok(!item.allow && item.applies);
  }
  for(const text of ['12952 cancelled','12952 platform 9','12952 now boarding','Evacuate the station'])
    assert.ok(check(text,options).allow);
});

for(const [text,en,hi] of [
  [route+' platform 12','from 5 to 12','5 से बदलकर 12'],
  ['12952 now boarding on platform 7','Go to platform 7','प्लेटफ़ॉर्म 7'],
  ['12952 now boarding','Confirm the platform','प्लेटफ़ॉर्म की पुष्टि'],
  ['12952 cancelled','alternatives','दूसरे विकल्प'],
  ['12952 delayed by 15 minutes','17:10','17:10'],
  ['12952 departure at 18:05','18:05','18:05'],
  ['Evacuate the station','safety instruction','सुरक्षा'],
  ['12951 cancelled','No new trip','कोई नया'],
]){
  test('Bilingual guidance • '+text,()=>{
    const item=check(text);
    assert.ok(messageFor(item).includes(en));
    assert.ok(messageFor(item,true).includes(hi));
  });
}

test('Medium confidence gives verification guidance without directing a move',()=>{
  const item=check('12952 platform 12',{confidence:.5});
  assert.match(messageFor(item),/verify/);
  assert.match(messageFor(item,true),/पुष्टि/);
  assert.doesNotMatch(messageFor(item),/12/);
});
