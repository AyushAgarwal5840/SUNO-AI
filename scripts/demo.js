import cedar from '@cedar-policy/cedar-wasm/nodejs';
import {readFileSync} from 'node:fs';
import {decide} from '../core/monitor.js';
import {sample,earlier,scenario} from '../core/scenario.js';
const policy=readFileSync('aws/interrupt.cedar','utf8');
let trip={...sample};
console.log('SUNO AI • AWS Cedar '+cedar.getCedarVersion()+' • watching '+trip.train);
for(const [heading,lines] of [['Initial history',earlier.map(row=>row[1])],['Demo replay',scenario]]){
  console.log('\n'+heading);
  for(const text of lines){
    const result=decide(cedar,policy,trip,text,{delayAlerts:false});
    trip=result.next;
    console.log(text+'\n  '+(result.allow?'ALLOW':'DENY')+' · '+result.reason+' · Platform '+trip.platform);
  }
}
