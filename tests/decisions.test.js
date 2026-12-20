import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import cedar from '@cedar-policy/cedar-wasm/nodejs';
import {decide,expected} from '../core/monitor.js';
import {sample,scenario,earlier} from '../core/scenario.js';
const policy=readFileSync('aws/interrupt.cedar','utf8');
const trip=Object.freeze({...sample,platform:5});
const check=(text,options)=>decide(cedar,policy,trip,text,options);

for(const [phrase,platform] of [
  ['Train number 12,952 is standing on platform number three.',3],
  ['Train number twelve thousand nine hundred fifty two is standing on platform three',3],
  ['Train number twelve thousand nine hundred and fifty-two platform 3',3],
  ['गाड़ी क्रमांक बारह हज़ार नौ सौ बावन प्लेटफॉर्म नंबर तीन पर है।',3],
  ['गाड़ी संख्या बारह हजार नौ सौ बावन प्लेटफॉर्म तीन',3],
  ['Train number one two nine five two now departs from platform twelve',12],
  ['Train 1 2 9 5 2 shifted from platform 5 to platform 12.',12],
  ['12952 has moved from platform 5 to 12',12],
  ['Train 12952 from platform 12 instead of platform 5',12],
  ['गाड़ी संख्या एक दो नौ पांच दो अब प्लेटफॉर्म बारह से रवाना होगी',12],
  ['गाड़ी १२९५२ प्लेटफ़ॉर्म नंबर ६ से रवाना होगी',6],
  [scenario[2],12]
]) test(phrase,()=>{
  const item=check(phrase);
  assert.equal(item.allow,true);
  assert.equal(item.next.platform,platform);
  assert.equal(item.previous,5);
});

for(const phrase of [
  'Train number twelve thousand nine hundred fifty one platform three',
  'गाड़ी क्रमांक बारह हज़ार नौ सौ इक्यावन प्लेटफॉर्म नंबर तीन',
  'Train number 12,952 and train 12953 platform three',
  'Train twelve thousand nine hundred fifty two and train twelve thousand nine hundred fifty one platform three',
  'Train 12952 and train twelve thousand nine hundred fifty one platform three',
  'Twelve thousand nine hundred fifty two passengers on platform three',
  'Train number twelve thousand nine hundred fifty two zero platform three',
  'Train 12951 Mumbai Rajdhani platform 12',
  'Mumbai Rajdhani moves to platform twelve',
  'Train 12952 remains on platform 5',
  'Train 12952 is not cancelled',
  'Train 12952 might depart from platform 9',
  'Train 12952 and train 12951 are at platform 7',
  'Train 12952 at platform 7 or platform 11',
  'Train 12952 at platform 7 and platform 11',
  'Train 12952 at platform 0',
  'Train 12952 has changed from platform 5',
  '129520 boarding at platform 14',
  'Dense fog has delayed all the trains',
  'गाड़ी १२९५२ रद्द नहीं है',
  'Train 12952 delayed by 1.5 hours'
]) test('Quiet • '+phrase,()=>{
  const item=check(phrase);
  assert.equal(item.allow,false);
  assert.deepEqual(item.next,trip);
});
test('Cedar is authoritative and fails closed on policy errors',()=>{
  assert.equal(decide(cedar,'forbid(principal,action,resource);',trip,scenario[2]).allow,false);
  assert.throws(()=>decide(cedar,'invalid policy',trip,scenario[2]),/Cedar/);
});
test('Low confidence does not silently change the platform',()=>{
  const item=check(scenario[2],{confidence:.2});
  assert.equal(item.allow,false);assert.equal(item.next.platform,5);
});
test('Muted delays update the screen quietly',()=>{
  const item=check(scenario[1],{delayAlerts:false});
  assert.equal(item.allow,false);assert.equal(item.next.minutes,300);
  assert.equal(expected(item.next),'21:55');
});
test('Overnight Hindi delay',()=>{
  const item=check('कोहरे के कारण गाड़ी संख्या १२९५२ ८ घंटे १५ मिनट की देरी से चल रही है');
  assert.equal(item.allow,true);assert.equal(expected(item.next),'01:10 +1');
});
test('Boarding, cancellation and duplicate handling',()=>{
  const board=check('Train 12952 is now boarding on platform 12');
  assert.ok(board.allow && board.next.boarding);
  assert.equal(board.next.platform,12);
  const cancelled=check('Train 12952 cancelled');
  assert.ok(cancelled.allow && cancelled.next.cancelled);
  assert.equal(decide(cedar,policy,cancelled.next,scenario[2]).allow,false);
});
test('Only the platform change interrupts the replay',()=>{
  let t=sample;
  const apply=raw=>{const x=decide(cedar,policy,t,raw);t=x.next;return x.allow;};
  earlier.forEach(([,raw])=>apply(raw));
  assert.deepEqual(scenario.map(apply),[false,false,true]);
  assert.equal(t.platform,12);
  assert.equal(apply(scenario[2]),false);
});
