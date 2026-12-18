import {matchTrain} from './match.js';
import {keywordEvent} from './profiles/index.js';
import {confidenceTier,urgencyFor} from './urgency.js';
import {recentRepeat} from './journey.js';
import {expected} from './time.js';
export {expected};

export function decide(engine, policy, trip, raw, {
  confidence=1,delayAlerts=true,history=[],now=0,profile='railway',target='',sleep=false
}={}) {
  const parsed=matchTrain(raw,trip);
  const event=profile==='railway' || parsed.kind==='emergency' ? parsed : keywordEvent(profile,target,raw);
  const keyword=event.kind==='keyword';
  const tier=confidenceTier(confidence);
  const reliable=tier==='high';
  const emergency=event.kind==='emergency';
  const relevant=emergency || keyword || (event.kind!=='unknown' && event.train===trip.train &&
    (!trip.cancelled || event.kind==='cancel'));
  const platformChange = event.platform != null && trip.platform !== event.platform;
  const changed = {
    delay: trip.minutes !== event.minutes || Boolean(trip.departure),
    departure: expected(trip)!==event.departure,
    platform: platformChange,
    boarding: !trip.boarding || platformChange,
    cancel: !trip.cancelled
  }[event.kind] === true && !trip.cancelled;
  // State changes always win over text similarity. Emergencies have no trip state.
  const nearDuplicate=relevant && !changed && recentRepeat(history,raw,event,now);
  const duplicate=nearDuplicate || (relevant && !changed && !emergency && !keyword);
  const urgency=urgencyFor(event.kind,relevant,tier,duplicate);
  const routeMatch=event.matchedBy==='nameAndDestination';
  const context = {observed:routeMatch?'':event.train,watched:trip.train,routeMatch,reliable,changed,event:event.kind,
    delayAlerts,urgency,duplicate,sleep,profile};
  const answer = engine.isAuthorized({
    principal:{type:'Passenger',id:'current'},action:{type:'Action',id:'interrupt'},
    resource:{type:'Announcement',id:'incoming'},context,entities:[],policies:{staticPolicies:policy}
  });
  if(answer.type!=='success' || answer.response.diagnostics.errors.length)
    throw new Error('Cedar evaluation failed. Monitoring paused.');
  const allow = answer.response.decision === 'allow';
  const reason = tier==='low' ? 'Low confidence' :
    relevant && tier==='medium' ? 'Unconfirmed, please verify with station staff' :
    duplicate ? 'Repeated update' :
    emergency ? (allow?'Emergency instruction':'Emergency denied') :
    keyword ? (allow?'Profile match':'Profile alerts muted') :
    !event.train ? event.reason : event.train!==trip.train ? 'Another train' :
    event.kind==='unknown'? event.reason : trip.cancelled ? 'Trip cancelled' :
    !allow ? 'Alerts muted' : routeMatch?'Exact train name and destination':'Matches your trip';
  const next = {...trip};
  const applies = reliable && relevant && changed;
  if(applies){
    if(event.platform) next.platform=event.platform;
    if(event.kind==='delay'){
      delete next.departure;
      Object.assign(next,{minutes:event.minutes,fog:event.fog});
    }
    if(event.kind==='departure'){
      delete next.minutes;
      delete next.fog;
      next.departure=event.departure;
    }
    if(event.kind==='boarding') next.boarding=true;
    if(event.kind==='cancel') next.cancelled=true;
  }
  return {event,allow,reason,next,applies,previous:trip.platform,urgency,duplicate,nearDuplicate,tier,profile};
}

export function duration(n) {
  return [n>=60?Math.floor(n/60)+'h':'',n%60?n%60+'m':''].filter(Boolean).join(' ');
}
