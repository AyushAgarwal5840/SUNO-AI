import {timeline,snapshot} from './timeline.js';
import {changeCounts} from './journey.js';

export const questions=[
  'What did I miss while sleeping?',
  'Has my platform changed?',
  'When is my train expected?',
  'How many times has my train been delayed?',
  'Summarize important announcements.'
];

function summarize(session,sleep){
  const {sleepId,items,order}=session;
  if(sleep && !sleepId)return 'No sleep-mode listening session has been recorded for this trip.';
  const rows=timeline(session).filter(row=>!sleep || row.sleepId===sleepId);
  const heading=sleep?'Latest sleep-mode session':'Important updates';
  const lines=rows.map(row=>row.label+' · '+(row.urgency==='emergency'?'Safety announcement — '+row.text:row.parts.join(', ')));
  if(!lines.length)lines.push('No confirmed updates found in the available history.');
  if(order>items.length && (!sleep || session.sleepStart<order-items.length))
    lines.push('Older safety announcements may be missing from the last 60 records.');
  return heading+'\n'+lines.join('\n');
}

export function answer(question,session){
  const q=question.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const {trip,changes}=session;
  if(/\b(arrive|arrival|arriving)\b/.test(q))
    return 'I only have departure information. There is no arrival estimate in this history.';
  if(/\b(sleep|sleeping|asleep|slept|nap)\b/.test(q) && /\b(miss|missed|updates|happened|changed)\b/.test(q))
    return summarize(session,true);
  if(/\bplatform\b/.test(q) && /\b(change|changed|moved|switch|switched)\b/.test(q)){
    const last=changes.findLast(c=>c.kind==='platform' && c.previous!=null);
    if(last)return 'Yes. The latest platform change was from '+last.previous+' to '+last.value+'.';
    const first=changes.findLast(c=>c.kind==='platform');
    return first?'Platform '+first.value+' was announced. I have no earlier platform to compare.':
      'No platform change is recorded for this trip.';
  }
  if(/\b(delay|delays|delayed|late)\b/.test(q) && /\b(how many|count|number of|how often)\b/.test(q)){
    const count=changeCounts(changes).delay;
    return count?'I recorded '+count+' distinct delay update'+(count===1?'':'s')+'.':'No delay updates are recorded for this trip.';
  }
  if(/\b(when|time|what is|what s)\b/.test(q) && /\b(expected|depart|departure|leave|leaving)\b/.test(q)){
    if(trip.cancelled)return 'The train was cancelled. No departure is expected.';
    const {departure,departureLabel}=snapshot(session);
    if(departure==='—')return 'I have no departure time for this trip.';
    if(!trip.departure && !trip.minutes)return 'Scheduled departure is '+departure+'. No updated estimate has been recorded.';
    return departureLabel+' is '+departure.replace(' +1',' the next day')+'.';
  }
  if(/\b(summari[sz]e|summary|recap|important announcements|important updates)\b/.test(q))
    return summarize(session,false);
  return 'I can only answer questions about recorded sleep updates, platform changes, departure, delay counts and important announcements.';
}
