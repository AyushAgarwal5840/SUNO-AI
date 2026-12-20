import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import cedar from '@cedar-policy/cedar-wasm/nodejs';
import {decide,expected} from '../core/monitor.js';
import {changesFor,changeCounts} from '../core/journey.js';
import {describe} from '../public/view/summary.js';

const policy=readFileSync('aws/interrupt.cedar','utf8');
const trip=Object.freeze({train:'12952',platform:5,scheduled:'16:55'});
const check=(text,options={},state=trip)=>decide(cedar,policy,state,text,options);
const move='Train 12952 platform 12';
const warning='Please evacuate the station immediately!';

for(const [confidence,tier,urgency] of [
  [NaN,'low','irrelevant'],[1.1,'low','irrelevant'],[.499,'low','irrelevant'],
  [.5,'medium','informational'],[.719,'medium','informational'],
  [.72,'high','critical'],[1,'high','critical']
]) test('Platform confidence '+confidence,()=>{
  const result=check(move,{confidence});
  assert.equal(result.tier,tier);
  assert.equal(result.urgency,urgency);
  assert.equal(result.allow,tier==='high');
  assert.equal(result.applies,result.allow);
  if(!result.allow)assert.deepEqual(result.next,trip);
  if(tier==='medium'){
    assert.match(describe(result).join(' '),/Unconfirmed Please verify with station staff/);
    assert.match(describe(result,true)[1],/अपुष्ट/);
    assert.deepEqual(changesFor(trip,result,{}),[]);
  }
});

test('Unknown and unrelated events are irrelevant',()=>{
  for(const text of ['Train 12951 cancelled','Train 12952 may be cancelled','Crowd noise']){
    assert.equal(check(text).urgency,'irrelevant');
    assert.equal(check(text).allow,false);
  }
});

for(const text of [warning,'Emergency! Evacuate train 12951','Move away from the platform edge',
  'कृपया स्टेशन तुरंत खाली करें।','प्लेटफॉर्म के किनारे से दूर रहें।']){
  test('Emergency across trips and preferences • '+text,()=>{
    const state={...trip,cancelled:true};
    const item=check(text,{delayAlerts:false},state);
    assert.equal(item.urgency,'emergency');
    assert.equal(item.allow,true);
    assert.equal(item.applies,false);
    assert.deepEqual(item.next,state);
    assert.equal(describe(item)[1],'Emergency');
    assert.equal(check(text,{confidence:.71}).allow,false);
    assert.equal(check(text,{confidence:.2}).allow,false);
  });
}

test('No override for drills, speculation, negation or ordinary announcements',()=>{
  for(const text of ['Do not evacuate the station','Emergency drill. Evacuate the station',
    'Evacuate the station if instructed','Emergency exit near platform 3','Evacuate the station?',
    'स्टेशन खाली न करें','अभ्यास के लिए स्टेशन खाली करें']){
    assert.equal(check(text).allow,false,text);
    assert.notEqual(check(text).event.kind,'emergency',text);
  }
});

test('Cedar can deny emergencies and fails closed on syntax and evaluation errors',()=>{
  assert.equal(decide(cedar,'forbid(principal,action,resource);',trip,warning).allow,false);
  for(const broken of ['invalid',policy+' permit(principal,action,resource) when {context.missing};']){
    assert.throws(()=>decide(cedar,broken,trip,warning),/Cedar/);
  }
});

test('Courtesy words and punctuation repeat within 60 seconds, changed instructions do not',()=>{
  const history=[Object.freeze({...check(warning),text:warning,at:100})];
  const repeat='Attention, evacuate the station immediately.';
  const result=check(repeat,{history,now:60100});
  assert.ok(result.nearDuplicate && result.duplicate && !result.allow);
  assert.equal(check(repeat,{history,now:60101}).allow,true);
  assert.equal(check('Evacuate platform 2',{history,now:101}).allow,true);
  assert.equal(check(repeat,{history:[{...history[0],tier:'medium'}],now:101}).allow,true);
});

test('Fact repeats persist beyond the window, and a real reversal wins over text similarity',()=>{
  const first=check(move);
  const history=[{...first,text:move,at:0}];
  const repeat=check('Please train 12952 platform 12!',{history,now:1},first.next);
  assert.ok(repeat.duplicate && repeat.nearDuplicate && !repeat.allow);
  const late=check(move,{history,now:90000},first.next);
  assert.ok(late.duplicate && !late.nearDuplicate);
  const reversal=check(move,{history,now:2},trip);
  assert.ok(reversal.allow && !reversal.duplicate);
  const cancelled=check('12952 cancelled');
  assert.ok(check('12952 cancelled',{},cancelled.next).duplicate);
});

test('Per-trip log records all changes, including muted time updates and combined boarding',()=>{
  let state=trip;
  const log=[];
  function apply(text){
    const item=check(text,{delayAlerts:false},state);
    log.push(...changesFor(state,item,{text,time:123,confidence:1}));
    state=Object.freeze(item.next);
    return item;
  }
  const delay=apply('Train 12952 delayed by 30 minutes');
  assert.equal(delay.urgency,'important');
  assert.ok(delay.applies && !delay.allow);
  assert.equal(expected(state),'17:25');
  const update=apply('Train 12952 will now depart at 18:05');
  assert.ok(update.applies && !update.allow);
  assert.equal(describe(update)[2],'18:05');
  assert.equal(expected(state),'18:05');
  assert.equal(state.scheduled,'16:55');
  assert.equal(apply('Train 12952 departure at 18:05').duplicate,true);
  apply('Train 12952 delayed by 45 minutes');
  assert.equal(expected(state),'17:40');
  assert.equal(apply('12952 now boarding platform 9').urgency,'critical');
  apply('12952 cancelled');
  assert.deepEqual(changeCounts(log),{delay:2,departure:3,status:2,platform:1});
  assert.deepEqual(log[0],{kind:'delay',previous:null,value:30,time:123,confidence:1,text:'Train 12952 delayed by 30 minutes'});
  assert.equal(log[2].previous,'17:25');
  assert.equal(log.at(-1).previous,'boarding');
  assert.equal(log.at(-1).value,'cancelled');
  assert.equal(changeCounts([]).delay,0);
});

test('Departure grammar uses a single 24-hour time and respects delay preferences',()=>{
  const item=check('गाड़ी १२९५२ प्रस्थान समय १८:३०');
  assert.ok(item.allow && item.urgency==='important');
  assert.equal(expected(item.next),'18:30');
  for(const time of ['25:00','11:60','11:00 or 12:00','11:30 pm']){
    assert.equal(check('12952 departure at '+time).allow,false);
  }
});
