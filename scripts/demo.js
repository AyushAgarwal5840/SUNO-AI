import cedar from '@cedar-policy/cedar-wasm/nodejs';
import {readFileSync} from 'node:fs';
import {decide} from '../core/monitor.js';
import {sample,earlier,scenario} from '../core/scenario.js';
const policy=readFileSync('aws/interrupt.cedar','utf8');
let trip={...sample};
console.log('SUNO AI • AWS Cedar '+cedar.getCedarVersion()+' • watching '+trip.train);
for(const text of [...earlier.map(row=>row[1]),...scenario]){
  const result=decide(cedar,policy,trip,text);
  trip=result.next;
  console.log(text+'\n  '+(result.allow?'ALLOW':'DENY')+' · '+result.reason+' · Platform '+trip.platform);
}
