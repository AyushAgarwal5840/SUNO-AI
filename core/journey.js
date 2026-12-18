import {expected} from './time.js';

// Each session owns its history. An update can change several facts at once.
export function changesFor(trip, decision, {time, confidence, text}) {
  if (!decision.applies) return [];
  const {next}=decision;
  const status=t=>t.cancelled?'cancelled':t.boarding?'boarding':'watching';
  return [
    ['platform',trip.platform,next.platform],
    ['delay',trip.minutes,next.minutes],
    ['departure',expected(trip),expected(next)],
    ['status',status(trip),status(next)]
  ].filter(([kind,before,after])=>before!==after && !(kind==='delay' && after==null))
    .map(([kind,previous,value])=>({kind,previous:previous??null,value:value??null,time,confidence,text}));
}

export function changeCounts(log) {
  const counts={platform:0,delay:0,departure:0,status:0};
  for(const entry of log) counts[entry.kind]++;
  return counts;
}

// Ignore courtesy words and punctuation, never numbers or location words.
function key(text) {
  return text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\d०-९]+/gu,' ')
    .split(' ').filter(word=>word && !['attention','please','kindly','कृपया'].includes(word)).join(' ');
}

export function recentRepeat(history, text, event, now) {
  const current=key(text);
  return history.some(item=>!item.redacted && item.tier==='high' && item.event.kind===event.kind &&
    item.event.profile===event.profile && item.event.target===event.target &&
    item.event.train===event.train && now>=item.at && now-item.at<=60000 && key(item.text)===current);
}
