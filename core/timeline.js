import {expected} from './time.js';

export function snapshot({trip,changes}){
  const delay=changes.findLast(change=>change.kind==='delay');
  return {
    status:trip.cancelled?'Cancelled':trip.boarding?'Boarding':trip.minutes?'Delayed':'Watching',
    platform:trip.platform??'Unknown',
    departure:trip.cancelled?'Cancelled':expected(trip),
    departureLabel:trip.departure||trip.minutes?'Expected departure':'Scheduled departure',
    delay:delay?delay.value+' min':'Not announced'
  };
}

function description({kind,previous,value}){
  const label={platform:'Platform',delay:'Delay',departure:'Departure',status:'Status'}[kind];
  const from=previous==null||previous==='—'?'':previous+' → ';
  return label+' '+from+value+(kind==='delay'?' min':'');
}

// Sequence numbers keep facts from one announcement together, even in the same millisecond.
export function timeline({changes,items}){
  const rows=[];
  for(const change of changes){
    if(!rows.length || rows.at(-1).order!==change.order){
      const {order,label,confidence,text,sleepId,urgency}=change;
      rows.push({order,label,confidence,text,sleepId,urgency,parts:[]});
    }
    rows.at(-1).parts.push(description(change));
  }
  for(const item of items){
    if(item.allow && item.event.kind==='emergency'){
      const {order,time,confidence,text,sleepId,urgency}=item;
      rows.push({order,label:time,confidence,text,sleepId,urgency,parts:['Emergency instruction']});
    }
  }
  return rows.sort((a,b)=>b.order-a.order);
}
