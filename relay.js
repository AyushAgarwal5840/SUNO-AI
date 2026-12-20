import {randomBytes} from 'node:crypto';
import {validatedUpdate} from './core/queue.js';
import {compareReports} from './core/sharing.js';

const token=()=>randomBytes(16).toString('hex');
const exact=(body,keys)=>Object.keys(body).length===keys.length && keys.every(key=>Object.hasOwn(body,key));
const lifetime=30*60_000;
const recent=5*60_000;

export function createRelay(now=Date.now){
  const sessions=new Map();
  function prune(){
    for(const [key,s] of sessions){
      if(s.until<=now())sessions.delete(key);
      else if(s.mode==='crowd'){
        s.updates=s.updates.filter(row=>row.at>now()-recent);
        if(s.sample?.at<=now()-recent)s.sample=null;
      }
    }
  }
  function handle(body){
    prune();
    if(!body || typeof body!=='object' || Array.isArray(body))return null;
    const {action,mode,train,owner}=body;
    if(action==='start'){
      if(!exact(body,['action','mode','train','consent']) || body.consent!==true ||
        !['family','crowd'].includes(mode) || typeof train!=='string' || !/^\d{5}$/.test(train) ||
        sessions.size>=100)return null;
      const key=token(),code=mode==='family'?token():null,until=now()+lifetime;
      sessions.set(key,{mode,train,code,until,updates:[],last:0,sample:null});
      return {owner:key,code,until};
    }
    if(action==='view' && exact(body,['action','code']) && typeof body.code==='string'){
      const family=[...sessions.values()].find(s=>s.mode==='family' && s.code===body.code);
      if(!family)return null;
      return {train:family.train,updates:family.updates,sample:family.sample};
    }
    const s=sessions.get(owner);
    if(!s)return null;
    if(action==='stop' && exact(body,['action','owner'])){
      sessions.delete(owner);
      return {stopped:true};
    }
    if(action==='sample' && exact(body,['action','owner','platform']) && [7,12].includes(body.platform)){
      s.sample={kind:'platform',platform:body.platform,at:now()};
      return {accepted:true};
    }
    if(action==='publish' && exact(body,['action','owner','update']) && body.update){
      const update=validatedUpdate(body.update);
      if(!update || update.train!==s.train || !exact(body.update,Object.keys(update)))return null;
      const {order,train:ignored,...fact}=update;
      if(order>s.last){
        s.last=order;
        if(s.mode==='crowd')s.updates=s.updates.filter(row=>row.kind!==fact.kind);
        s.updates.unshift({...fact,at:now()});
        if(s.updates.length>60)s.updates.pop();
      }
      return {order};
    }
    if(action==='compare' && s.mode==='crowd' && exact(body,['action','owner'])){
      const group=[...sessions.values()].filter(peer=>peer.mode==='crowd' && peer.train===s.train);
      return {reports:compareReports(group.flatMap(peer=>peer.updates)),
        samples:compareReports(group.map(peer=>peer.sample).filter(Boolean))};
    }
    return null;
  }
  return {handle,prune};
}

export async function serveRelay(req,res,relay){
  const respond=(status,data={})=>{
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify(data));
  };
  const host=req.headers.host;
  const port=req.socket.localPort;
  if(req.method!=='POST' || !['127.0.0.1:'+port,'localhost:'+port].includes(host) ||
    req.headers.origin!=='http://'+host || req.headers['content-type']!=='application/json')
    return respond(403);
  try{
    let raw='';
    for await(const chunk of req){
      if(raw.length+chunk.length>1024)return respond(413);
      raw+=chunk.toString('utf8');
    }
    const result=relay.handle(JSON.parse(raw));
    if(!result)return respond(403);
    respond(200,result);
  }catch{respond(400);}
}
