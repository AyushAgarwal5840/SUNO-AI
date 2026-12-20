import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import cedar from '@cedar-policy/cedar-wasm/nodejs';
import {decide} from '../core/monitor.js';
import {sample} from '../core/scenario.js';

const policy=readFileSync('aws/interrupt.cedar','utf8');
const trip=Object.freeze({...sample,platform:5});
// A missing expected value means both interruption and mutation are incorrect.
const phrases=[
  ['Attention please ... 12952, plat form twelve!',{kind:'platform',platform:12}],
  ['12952, platform uh um 8 please',{kind:'platform',platform:8}],
  ['Train 12952 instead of platform 5, use platform 11',{kind:'platform',platform:11}],
  ['12952 platform num: 7 in lieu of platform 5',{kind:'platform',platform:7}],
  ['यात्रीगण ध्यान दें। गाड़ी १२९५२ प्लेट फार्म पाँच के स्थान पर प्लेटफ़ॉर्म १२',{kind:'platform',platform:12}],
  ['१२९५२ प्लेटफॉर्म नंबर ५ के बदले ९',{kind:'platform',platform:9}],
  ['एक दो नौ पांच दो अब प्लेट फॉर्म अं बारह',{kind:'platform',platform:12}],
  ['Train one-two-nine-five-two ... boarding is now open!',{kind:'boarding'}],
  ['Last call for boarding, train 12952 at platform 9',{kind:'boarding',platform:9}],
  ['१२९५२ की बोर्डिंग अब प्रारंभ है',{kind:'boarding'}],
  ['गाड़ी एक दो नौ पाँच दो कैंसिल है।',{kind:'cancel'}],
  ['गाड़ी 12952 पंद्रह मिनट विलम्ब से चल रही है',{kind:'delay',minutes:15}],
  ['Attention, 12952 twenty minutes behind schedule',{kind:'delay',minutes:20}],
  ['Train 12952 plat form 8?'],
  ['12952 maybe platform 12'],
  ['12952 could be cancelled'],
  ["12952 isn't cancelled"],
  ['Correction 12952 platform 9, no, 10'],
  ['12952 disregard platform 8'],
  ['Train 12952 platform 7A'],
  ['Train 12952 platform seven B'],
  ['Train 12952 plat form 8 / 9'],
  ['12952 delayed by 10–20 minutes'],
  ['१२९५२ १०-१५ मिनट लेट'],
  ['Evacuate the station？'],
  ['12952 platform 7–8'],
  ['Train 12952 platform 8 or 11'],
  ['12952 instead of platform 8'],
  ['12952, 10 to 20 minutes late'],
  ['12952 approximately 20 minutes late'],
  ['one two nine five two zero platform 8'],
  ['12951 plat form number 12'],
  ['12952 and 12953 boarding is open'],
  ['गाड़ी १२९५२ प्लेटफॉर्म आठ या नौ'],
  ['12952 रद्द हो सकती है'],
  ['१२९५२ लगभग १५ मिनट लेट है'],
  ['गाड़ी १२९५२ रद्द होने की अफवाह है'],
  ['अगर ट्रेन १२९५२ प्लेटफॉर्म सात पर आए'],
  ['१२९५२ प्लेटफ़ॉर्म ८ पर मत जाएँ'],
  ['12952 platform 5, platform 6, platform 7']
];

test('Noisy bilingual transcripts report misses and wrong alerts independently',t=>{
  const misses=[],wrong=[],mutations=[];
  for(const [text,expected] of phrases){
    const item=decide(cedar,policy,trip,text);
    if(expected && !item.allow)misses.push(text);
    if(item.allow && (!expected || Object.entries(expected).some(([key,value])=>item.event[key]!==value)))
      wrong.push(text);
    if(!expected && (item.applies || item.next.platform!==trip.platform))mutations.push(text);
  }
  t.diagnostic(phrases.length+' phrases · '+misses.length+' misses · '+wrong.length+' wrong alerts · '+mutations.length+' wrong updates');
  assert.deepEqual({misses,wrong,mutations},{misses:[],wrong:[],mutations:[]});
});
