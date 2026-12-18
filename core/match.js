import {parse,parseUpdate} from './parse.js';
import {words} from './profiles/index.js';

export function matchTrain(raw,trip){
  const parsed=parse(raw);
  // An explicit number, multiple numbers or a safety instruction always takes priority.
  if(parsed.reason!=='No clear train number' || !trip.name || !trip.to ||
     !/^\d{5}$/.test(trip.train) || /[\d०-९]{4,}|\?/.test(raw))return parsed;
  const name=words(trip.name), destination=words(trip.to);
  if(!name || !destination)return parsed;
  const text=words(raw).replace(/^(?:train|गाड़ी) /,'');
  const routes=[name+' to '+destination,name+' for '+destination,name+' '+destination+' के लिए'];
  const route=routes.find(prefix=>text.startsWith(prefix+' '));
  if(!route)return parsed;
  const update=text.slice(route.length+1);
  const action=update.replace(/^(?:is |has been |will |now |at |on |from |moved to |moves to |depart from |अब )*/,'');
  if(!/^(?:platform|boarding|final call|cancelled|canceled|delayed|running|departure|depart|प्लेटफॉर्म|बोर्डिंग|रद्द|देरी|प्रस्थान)(?: |$)/.test(action) ||
     /(?:^| )(?:train|express|and|or|गाड़ी|या|और)(?: |$)/.test(update))return parsed;
  const event=parseUpdate(raw,trip.train);
  return event.kind==='unknown'?parsed:{...event,matchedBy:'nameAndDestination'};
}
