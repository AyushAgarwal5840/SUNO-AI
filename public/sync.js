import {emptyQueue,enqueue,acknowledge} from '../core/queue.js';

// No destination is configured by default. Each receiver must acknowledge the
// order it accepted and treat retries of that order as the same update.
export function createSync(online,onChange=()=>{}){
  let receiver=null, queue=emptyQueue(), active=null, failed=false;
  const report=()=>onChange({online,enabled:!!receiver,pending:queue.pending.length,
    overflow:queue.overflow,failed});

  function interrupt(){
    const previous=active;
    active=null;
    previous?.abort();
  }
  function flush(){
    if(active)return active.task;
    if(!online || !receiver || !queue.pending.length)return;
    const request=new AbortController();
    active=request;
    request.task=deliver(request);
    return request.task;
  }
  async function deliver(request){
    failed=false;
    try{
      while(queue.pending.length && active===request){
        const update=queue.pending[0];
        const order=await receiver({...update},request.signal);
        if(active!==request)return;
        if(order!==update.order){failed=true;break;}
        queue=acknowledge(queue,order);
        report();
      }
    }catch{
      if(active===request)failed=true;
    }finally{
      if(active===request){active=null;report();}
    }
  }
  function connect(send){
    interrupt();
    queue=emptyQueue();
    receiver=send;
    failed=false;
    report();
  }
  return {
    connect,
    disconnect(){connect(null);},
    setOnline(value){
      online=value;
      if(!online)interrupt();
      report();
      return flush();
    },
    record(item){
      if(!receiver)return;
      queue=enqueue(queue,item);
      report();
      return flush();
    },
    retry:flush
  };
}

export function watchConnection(target,update){
  const online=()=>update(true), offline=()=>update(false);
  target.addEventListener?.('online',online);
  target.addEventListener?.('offline',offline);
  update(target.navigator?.onLine!==false);
  return ()=>{
    target.removeEventListener?.('online',online);
    target.removeEventListener?.('offline',offline);
  };
}
