import {test} from 'node:test';
import assert from 'node:assert/strict';
import {answer,questions} from '../core/assistant.js';
import {snapshot,timeline} from '../core/timeline.js';

const empty=Object.freeze({trip:{},changes:[],items:[],order:0,sleepId:0});
const [sleep,platform,departure,count,summary]=questions;
function change(kind,previous,value,order,sleepId=0){
  return Object.freeze({kind,previous,value,order,sleepId,label:'17:0'+order,
    text:'source '+order,confidence:.92,urgency:kind==='platform'?'critical':'important'});
}

test('All five questions disclose missing information',()=>{
  for(const [i,pattern] of [/No sleep-mode/,/No platform change/,/no departure time/,/No delay updates/,/No confirmed/].entries())
    assert.match(answer(questions[i],empty),pattern);
  assert.match(answer('What is the weather?',empty),/only answer/);
});

test('A timetable alone is not a live estimate and an arrival is not a departure',()=>{
  const session={...empty,trip:{scheduled:'16:55'}};
  assert.match(answer(departure,session),/Scheduled departure is 16:55.*No updated/);
  assert.match(answer('When will my train arrive?',session),/no arrival estimate/);
  assert.match(answer(departure,{...empty,trip:{cancelled:true,scheduled:'16:55'}}),/cancelled/);
});

test('Overnight departure and explicit time take precedence correctly',()=>{
  const trip={scheduled:'23:55',minutes:20};
  assert.match(answer('When will we leave?',{...empty,trip}),/00:15 the next day/);
  assert.match(answer(departure,{...empty,trip:{scheduled:'23:55',departure:'00:45'}}),/00:45/);
});

test('An initial platform is distinct from a change or reversal',()=>{
  const initial=change('platform',null,5,1);
  assert.match(answer(platform,{...empty,changes:[initial]}),/no earlier platform/);
  const changes=[initial,change('platform',5,9,2),change('platform',9,5,3)];
  assert.match(answer('HAS THE PLATFORM CHANGED??',{...empty,changes}),/from 9 to 5/);
});

test('A shorter delay is another update, and the latest total replaces earlier totals',()=>{
  const changes=[change('delay',null,40,1),change('delay',40,15,2)];
  const session={...empty,trip:{platform:8,scheduled:'10:00',minutes:15},changes};
  assert.match(answer(count,session),/2 distinct delay updates/);
  assert.deepEqual(snapshot(session),{status:'Delayed',platform:8,departure:'10:15',
    departureLabel:'Expected departure',delay:'15 min'});
  assert.equal(snapshot({...session,trip:{departure:'10:30'}}).delay,'15 min');
  assert.equal(snapshot({...session,trip:{cancelled:true}}).departure,'Cancelled');
});

test('One row per announcement, newest first, including permitted emergencies only',()=>{
  const changes=Object.freeze([change('platform',5,12,1),change('status','watching','boarding',1)]);
  const warning={order:2,event:{kind:'emergency'},urgency:'emergency',allow:true,
    text:'Evacuate the station',time:'17:02',confidence:.88};
  const session={...empty,changes,items:[{...warning,allow:false,text:'unconfirmed'},warning]};
  const rows=timeline(session);
  assert.equal(rows.length,2);
  assert.equal(rows[0].confidence,.88);
  assert.deepEqual(rows[1].parts,['Platform 5 → 12','Status watching → boarding']);
  const recap=answer(summary,session);
  assert.match(recap,/Evacuate the station/);
  assert.match(recap,/Platform 5 → 12/);
  assert.doesNotMatch(recap,/unconfirmed/);
  assert.equal(timeline(empty).length,0);
});

test('A sleep recap excludes earlier sessions and subsequent awake updates',()=>{
  const changes=[change('delay',null,20,1,1),change('platform',2,5,2,2),change('delay',20,15,3)];
  const session={...empty,changes,sleepId:2};
  assert.match(answer(sleep,session),/Platform 2 → 5/);
  assert.doesNotMatch(answer(sleep,session),/Delay/);
  assert.match(answer(sleep,{...session,sleepId:3}),/No confirmed/);
  assert.match(answer(summary,{...session,order:61}),/Older safety announcements/);
  assert.doesNotMatch(answer(sleep,{...session,order:61,sleepStart:61}),/Older safety/);
});
