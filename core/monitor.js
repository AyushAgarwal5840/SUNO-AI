import {parse} from './parse.js';

export function decide(engine, policy, trip, raw, {confidence=1,delayAlerts=true}={}) {
  const event = parse(raw);
  const reliable = Number.isFinite(confidence) && confidence >= 0.72 && confidence<=1;
  const platformChange = event.platform != null && trip.platform !== event.platform;
  const changed = {
    delay: trip.minutes !== event.minutes,
    platform: platformChange,
    boarding: !trip.boarding || platformChange,
    cancel: !trip.cancelled
  }[event.kind] === true && !trip.cancelled;
  const context = {observed:event.train,watched:trip.train,reliable,changed,event:event.kind,delayAlerts};
  const answer = engine.isAuthorized({
    principal:{type:'Passenger',id:'current'},action:{type:'Action',id:'interrupt'},
    resource:{type:'Announcement',id:'incoming'},context,entities:[],policies:{staticPolicies:policy}
  });
  if(answer.type!=='success' || answer.response.diagnostics.errors.length)
    throw new Error('Cedar evaluation failed. Monitoring paused.');
  const allow = answer.response.decision === 'allow';
  const reason = !event.train ? event.reason : event.train!==trip.train ? 'Another train' :
    !reliable ? 'Low confidence' : event.kind==='unknown'? event.reason :
    trip.cancelled ? 'Trip cancelled' : !changed ? 'Repeated update' :
    !allow ? 'Alerts muted' : 'Matches your trip';
  const next = {...trip};
  const applies = reliable && event.train===trip.train && changed;
  if(applies){
    if(event.platform) next.platform=event.platform;
    if(event.kind==='delay') Object.assign(next,{minutes:event.minutes,fog:event.fog});
    if(event.kind==='boarding') next.boarding=true;
    if(event.kind==='cancel') next.cancelled=true;
  }
  return {event,allow,reason,next,applies,previous:trip.platform};
}

export function expected({scheduled,minutes=0}) {
  if(!scheduled) return '—';
  const [h,m]=scheduled.split(':').map(Number);
  const n=h*60+m+minutes;
  return [Math.floor(n/60)%24,n%60].map(a=>String(a).padStart(2,'0')).join(':')+(n>=1440?' +1':'');
}

export function duration(n) {
  return [n>=60?Math.floor(n/60)+'h':'',n%60?n%60+'m':''].filter(Boolean).join(' ');
}
