// A queue belongs to one trip and one receiver. Order is local to that trip.
export const emptyQueue=()=>({pending:[],lastOrder:0,overflow:0});

export function extractUpdate(item){
  if(item.source!=='Mic' || item.profile!=='railway' || !item.applies || item.tier!=='high' || item.duplicate ||
    !Number.isSafeInteger(item.order) || item.order<1)return null;
  return validatedUpdate({...item.event,order:item.order});
}

export function validatedUpdate({order,train,kind,platform,minutes,departure}){
  if(!Number.isSafeInteger(order) || order<1)return null;
  if(typeof train!=='string' || !/^\d{5}$/.test(train))return null;
  const update={order,train,kind};
  if(kind==='cancel' || (kind==='boarding' && platform==null))return update;
  if((kind==='platform'||kind==='boarding') && Number.isInteger(platform) && platform>=1 && platform<=50)
    return {...update,platform};
  if(kind==='delay' && Number.isInteger(minutes) && minutes>=1 && minutes<=1440)
    return {...update,minutes};
  if(kind==='departure' && typeof departure==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(departure))
    return {...update,departure};
  return null;
}

export function enqueue(queue,item){
  const update=extractUpdate(item);
  if(!update || update.order<=queue.lastOrder)return queue;
  if(queue.pending.length>=60)return {...queue,lastOrder:update.order,overflow:queue.overflow+1};
  return {...queue,lastOrder:update.order,pending:[...queue.pending,update]};
}

export function acknowledge(queue,order){
  if(!queue.pending.length || queue.pending[0].order!==order)return queue;
  return {...queue,pending:queue.pending.slice(1)};
}
