import {createSync} from './sync.js';
import {describeUpdate} from '../core/sharing.js';

async function post(body,signal){
  const response=await fetch('/relay',{method:'POST',credentials:'omit',redirect:'error',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
    signal,keepalive:body.action==='stop'});
  if(!response.ok){
    const error=new Error('Relay unavailable');
    error.denied=response.status===403;
    throw error;
  }
  return response.json();
}

function controls(mode,label){
  return '<label class="tick"><input type="checkbox" id="'+mode+'Consent">I agree to share with '+label+'</label>'+
    '<button class="primary" id="'+mode+'Start" disabled>Start '+mode+' sharing</button>'+
    '<div hidden id="'+mode+'Active">'+
    (mode==='family'?'<label>Read-only viewing code<input id="familyCode" readonly autocomplete="off"></label>':'')+
    '<button class="revoke" id="'+mode+'Stop">Stop '+mode+' sharing and erase</button>'+
    '<div class="sample"><strong>Synthetic test only</strong><p>Send a sample separately from real updates.</p>'+
    '<button id="'+mode+'Seven">Sample platform 7</button><button id="'+mode+'Twelve">Sample platform 12</button></div>'+
    '<button id="'+mode+'Retry" hidden>Retry delivery</button></div>'+
    '<p role="status" id="'+mode+'Status"></p>';
}

function reportText(groups){
  return groups.map(group=>group.status+' · '+group.counts.map(c=>c.label+' × '+c.count).join(', ')).join('\n');
}

export function setupSharing(get,train){
  const location=window.location;
  if(location?.protocol!=='http:' || !['127.0.0.1','localhost'].includes(location.hostname))return null;
  get('shareUnavailable').hidden=true;
  get('shareControls').hidden=false;
  const channels=[];
  function status(){
    const names=channels.filter(c=>c.active()).map(c=>c.name);
    get('shareBadge').textContent=names.length?names.join(' + '):'Off';
    return names.length?'Sharing enabled for '+names.join(' and ')+'.':'Sharing is off.';
  }
  function channel(mode,name,label){
    get(mode+'Controls').innerHTML=controls(mode,label);
    const field=suffix=>get(mode+suffix);
    const consent=field('Consent'),start=field('Start'),output=field('Status');
    let session=null,generation=0,timer,checking=false;
    const queue=createSync(window.navigator.onLine!==false,state=>{
      field('Retry').hidden=!state.failed;
      if(!state.enabled)return;
      output.textContent=(state.failed?'Delivery failed':state.online?'Active':'Offline')+
        ' · '+state.pending+' pending'+(state.overflow?' · '+state.overflow+' skipped because queue was full':'');
    });
    function reset(){
      generation++;
      clearInterval(timer);
      session=null;
      queue.disconnect();
      field('Active').hidden=true;
      if(mode==='family')get('familyCode').value='';
      else get('comparisons').textContent='';
      consent.checked=false;
      consent.disabled=false;
      start.hidden=false;
      start.disabled=true;
      output.textContent='Off';
      status();
    }
    async function erase(owner){
      try{await post({action:'stop',owner});}
      catch(error){
        if(!error.denied && !session)output.textContent='Stopped locally. Relay removal unconfirmed. Data expires within 30 minutes.';
      }
    }
    function stop(){
      const previous=session;
      reset();
      if(previous)void erase(previous.owner);
    }
    async function refresh(){
      if(!session)return;
      if(Date.now()>=session.until){stop();output.textContent='Expired. Start again to share.';return;}
      if(mode!=='crowd'|| checking)return;
      const current=session;
      checking=true;
      try{
        const data=await post({action:'compare',owner:current.owner});
        if(current!==session)return;
        get('comparisons').textContent=(reportText(data.reports)||'No recent live reports.')+
          (data.samples.length?'\nSynthetic only · '+reportText(data.samples):'');
      }catch(error){
        if(session!==current)return;
        get('comparisons').textContent='Comparison unavailable.';
        if(error.denied){reset();output.textContent='Session unavailable. Sharing stopped.';}
      }finally{checking=false;}
    }
    consent.checked=false;
    start.disabled=true;
    consent.onchange=()=>{start.disabled=!consent.checked;};
    start.onclick=async()=>{
      if(!consent.checked || start.disabled || session)return;
      const attempt=++generation;
      start.disabled=consent.disabled=true;
      output.textContent='Connecting…';
      try{
        const result=await post({action:'start',mode,train:train(),consent:true});
        if(attempt!==generation){void erase(result.owner);return;}
        session=result;
        start.hidden=true;
        field('Active').hidden=false;
        if(mode==='family')get('familyCode').value=result.code;
        queue.connect(async(update,signal)=>{
          const ack=await post({action:'publish',owner:result.owner,update},signal);
          return ack.order;
        });
        status();
        timer=setInterval(refresh,3000);
        void refresh();
      }catch{
        if(attempt===generation){reset();output.textContent='Could not connect. Check the local server.';}
      }
    };
    field('Stop').onclick=stop;
    field('Retry').onclick=()=>queue.retry();
    for(const [suffix,platform] of [['Seven',7],['Twelve',12]]){
      field(suffix).onclick=async()=>{
        const current=session;
        if(!current)return;
        try{
          await post({action:'sample',owner:current.owner,platform});
          if(current!==session)return;
          output.textContent='Active · Synthetic platform '+platform+' sent.';
          void refresh();
        }catch{if(current===session)output.textContent='Sample failed. Check the relay.';}
      };
    }
    return {name,stop,queue,active:()=>!!session};
  }
  channels.push(channel('family','Family','anyone who has my family code'),
    channel('crowd','Crowd','other participating tabs'));
  get('shareTrain').textContent=train();
  let viewer=null;
  function closeViewer(message=''){
    clearInterval(viewer?.timer);
    viewer=null;
    get('viewCode').value='';
    get('joinFamily').hidden=false;
    get('leaveFamily').hidden=true;
    get('familyFeed').textContent='';
    get('viewerStatus').textContent=message;
  }
  get('leaveFamily').onclick=()=>closeViewer();
  get('joinFamily').onsubmit=e=>{
    e.preventDefault();
    const code=get('viewCode').value.trim();
    closeViewer('Connecting…');
    get('joinFamily').hidden=true;
    get('leaveFamily').hidden=false;
    const current={busy:false};
    viewer=current;
    async function poll(){
      if(current.busy)return;
      current.busy=true;
      try{
        const data=await post({action:'view',code});
        if(viewer!==current)return;
        get('viewerStatus').textContent='Train '+data.train+' · Refreshes every 3 seconds · Latest first';
        const lines=data.updates.map(row=>new Date(row.at).toLocaleTimeString()+' · '+describeUpdate(row));
        get('familyFeed').textContent=(lines.join('\n')||'Waiting for live updates.')+
          (data.sample?'\nSynthetic only · '+describeUpdate(data.sample):'');
      }catch(error){
        if(viewer!==current)return;
        if(error.denied)closeViewer('Invalid, revoked or expired viewing code.');
        else{
          get('familyFeed').textContent='';
          get('viewerStatus').textContent='Local relay unavailable. Retrying…';
        }
      }finally{current.busy=false;}
    }
    current.timer=setInterval(poll,3000);
    void poll();
  };
  function reset(){
    for(const channel of channels)channel.stop();
    get('shareTrain').textContent=train();
  }
  window.addEventListener('pagehide',()=>{reset();closeViewer();});
  return {reset,status,record:item=>channels.forEach(c=>c.queue.record(item)),
    setOnline:online=>channels.forEach(c=>c.queue.setOnline(online))};
}
