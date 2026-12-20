// Keep a reason and timestamp for filtered live records, without retaining
// the transcript, other train number, keyword, or a copy of the trip.
export function historyRecord(item){
  if(item.source!=='Mic' || (!item.duplicate && item.urgency!=='irrelevant'))return item;
  const {source,time,at,order,tier,confidence,reason,urgency,profile,duplicate,sleepId}=item;
  return {source,time,at,order,tier,confidence,reason,urgency,profile,duplicate,sleepId,
    event:{kind:'unknown',train:''},applies:false,allow:false,redacted:true};
}
