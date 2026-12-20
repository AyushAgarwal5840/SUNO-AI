import {icon,draw} from './view/icons.js';
import {describe} from './view/summary.js';
import {listen,enableTone,notify,supported,holdScreen} from './audio/listen.js';
import {sample,earlier,scenario} from '../core/scenario.js';
import {expected,decide,duration} from '../core/monitor.js';
import {changesFor} from '../core/journey.js';
import {profiles} from '../core/profiles/index.js';
import {messageFor} from '../core/messages.js';
import {settingsHTML,bindSettings} from './view/settings.js';
import {setupTimeline} from './view/timeline.js';
import {speakAlert,stopSpeech} from './audio/speech.js';
import {historyRecord} from '../core/privacy.js';
import {watchConnection} from './sync.js';
import {setupSharing} from './sharing.js';
import {privacyHTML} from './view/privacy.js';

const $=id=>document.getElementById(id);
const safe=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clock=()=>new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const prefs={sound:true,vibrate:true,delayAlerts:false,hi:false,awake:false,language:'en-IN',
  sleep:false,accessible:false,spoken:false,profile:'railway',target:''};
const modal=$('modal');
const show=(title,html,urgent=false,lang='en')=>{
  stopSpeech();
  modal.setAttribute('role',urgent?'alertdialog':'dialog');
  modal.setAttribute('aria-describedby',urgent?'instruction':'');
  modal.classList.toggle('urgent',urgent);
  $('heading').lang=lang;
  $('heading').textContent=title;
  $('content').innerHTML=html;
  if(!modal.open)modal.showModal();
  (urgent?$('heading'):$('close')).focus();
};
const dismiss=()=>modal.close();
$('close').onclick=dismiss;
modal.onclose=()=>{
  if(modal.open)return;
  stopSpeech();
  navigator.vibrate?.(0);
};
function showEvent(item,urgent=false){
  const [,title,detail]=describe(item,prefs.hi);
  const lang=prefs.hi?'hi':'en';
  const message=messageFor(item,prefs.hi,prefs.accessible);
  const transcript=item.redacted?
    (prefs.hi?'गोपनीयता के लिए मूल पाठ नहीं रखा गया।':'Transcript discarded for privacy.'):item.text;
  const label=item.event.kind==='emergency'?'Safety notice':item.profile==='railway'?
    'Train '+(item.event.train||'unknown'):profiles[item.profile].label+' · Experimental';
  show((item.source==='Demo'?'Demo · ':item.source==='Text'?'Text test · ':'')+title,
    '<h3 class="big" id="instruction" lang="'+lang+'">'+safe(message)+'</h3><p role="status" id="speechStatus" lang="'+lang+'" hidden></p>'+
    '<p><span lang="'+lang+'">'+safe(detail)+'</span> · '+safe(label)+' · '+safe(item.time)+' · '+safe(item.urgency)+' · '+safe(item.tier)+' confidence'+
    '</p><blockquote dir="auto" lang="'+(/[ऀ-ॿ]/.test(transcript)?'hi':'en')+'">'+safe(transcript)+'</blockquote><p><strong>AWS Cedar · '+(item.allow?'Allow':'Deny')+
    '</strong> — '+safe(item.reason)+'</p><button id="ack" class="primary" lang="'+lang+'">'+
    (prefs.hi?(urgent?'समझ गया':'बंद करें'):(urgent?'Got it':'Close'))+'</button>',urgent,lang);
  $('ack').onclick=dismiss;
  if(urgent && item.allow){
    notify(prefs,item.urgency);
    if(prefs.spoken)speakAlert(message,prefs.hi,warning=>{
      $('speechStatus').hidden=false;
      $('speechStatus').textContent=warning;
    });
  }
}
function list(id,items){
  const list=$(id);
  list.replaceChildren();
  if(!items.length){
    list.innerHTML='<p class="empty">No announcements here yet.</p>';
    return;
  }
  for(const item of items){
    const [symbol,title,detail]=describe(item,prefs.hi);
    const button=document.createElement('button');
    button.className='event';
    button.lang=prefs.hi?'hi':'en';
    const color=!item.applies?'quiet':item.event.kind==='platform'?'platform':'';
    button.innerHTML='<span class="badge '+color+'">'+icon(symbol)+'</span><span class="copy"><b>'+safe(title)+'</b><small>'+safe(detail)+(id==='records'?' · '+safe(item.source)+' · '+Math.round(item.confidence*100)+'% confidence · '+(item.allow?'Allow':'Deny'):'')+'</small></span><time>'+safe(item.time)+'</time>';
    button.onclick=()=>showEvent(item);
    list.append(button);
  }
}

export function mount(engine,policy,license){
  draw();
  const fresh=trip=>({trip,items:[],changes:[],order:0,sleepId:0,sleepStart:0});
  const demo=fresh({...sample}), live=fresh({...sample,platform:5});
  const experimental=fresh({train:''});
  const activeLive=()=>prefs.profile==='railway'?live:experimental;
  const subject=()=>session===experimental?profiles[prefs.profile].label+' · '+prefs.target:'Train '+session.trip.train;
  const options=()=>({delayAlerts:prefs.delayAlerts,sleep:prefs.sleep,
    profile:session===experimental?prefs.profile:'railway',target:prefs.target});
  let session=demo,running=false,filter='everything',cancel=null,step=0,releaseScreen=null;
  const renderTimeline=setupTimeline($,safe,()=>session);
  const sharing=setupSharing($,()=>live.trip.train);
  function showConnection(online){
    $('offline').hidden=online;
    const label=$('connection');
    if(label)label.textContent=online?'Browser reports online. Speech service availability is unknown.':
      'Browser reports offline. Live speech may be unavailable.';
  }
  watchConnection(window,online=>{
    showConnection(online);
    sharing?.setOnline(online);
  });
  $('privacy').onclick=()=>{
    show('Privacy & connectivity',privacyHTML(sharing?.status()??'Sharing is off.'));
    showConnection($('offline').hidden);
  };
  function record(text,source,confidence=1,time=clock()){
    const at=Date.now();
    const result=decide(engine,policy,session.trip,text,{...options(),confidence,history:session.items,now:at});
    if(result.tier==='low')return null;
    const order=++session.order;
    const sleepId=session===live && prefs.sleep?session.sleepId:0;
    const changes=changesFor(session.trip,result,{time:at,confidence,text});
    for(const change of changes){
      session.changes.push({...change,order,sleepId,label:time,urgency:result.urgency});
    }
    session.trip=result.next;
    const item=historyRecord({...result,text,source,time,at,confidence,order,sleepId});
    if(session===live && source==='Mic')sharing?.record(item);
    session.items.unshift(item);
    session.items.length=Math.min(session.items.length,60);
    return item;
  }
  function seed(){
    Object.assign(demo,fresh({...sample}));
    earlier.forEach(([time,text])=>record(text,'Demo',1,time));
  }
  function render(){
    const t=session.trip, simulated=session===demo;
    const keywords=session===experimental;
    $('ticket').hidden=keywords;
    $('profileCard').hidden=!keywords;
    $('listenerTitle').textContent=keywords?'Keyword listener':'Station listener';
    $('matches').textContent=keywords?'Matches':'Your train';
    if(keywords){
      $('profileTitle').textContent=subject();
      const terms=profiles[prefs.profile].terms;
      $('profileDetails').textContent=terms.length?'Listen for this phrase with '+terms.join(', ')+'.':'Listen for this exact phrase.';
    }
    for(const key of ['train','name','from','to'])$(key).textContent=t[key];
    $('platform').textContent=t.platform?String(t.platform).padStart(2,'0'):'—';
    $('departure').textContent=t.cancelled?'—':expected(t);
    $('oldTime').textContent=(t.minutes||t.departure)&&!t.cancelled?t.scheduled:'';
    $('delay').innerHTML=t.cancelled?'Cancelled':t.boarding?'Boarding':t.minutes?icon(t.fog?'fog':'clock')+duration(t.minutes)+' late':'Watching';
    $('demoBadge').hidden=!simulated;
    $('notice').textContent=simulated?'Simulated journey · No live railway data':keywords?'Experimental · Verify with staff':'Verify updates with station staff';
    $('scope').textContent=(simulated?'Demo trip':keywords?'Experimental':'Your trip')+' · '+subject()+' · Last 60 announcements in this session';
    renderTimeline(!keywords);
    $('demo').setAttribute('aria-pressed',simulated);
    $('live').setAttribute('aria-pressed',!simulated);
    for(const key of ['everything','matches','ignored'])$(key).setAttribute('aria-pressed',key===filter);
    list('events',session.items.slice(0,3));
    list('records',session.items.filter(i=>filter==='everything'||(filter==='matches')===(i.applies||i.allow)));
    $('engine').textContent='Filtered on this device with AWS Cedar';
    $('start').disabled=false;
    $('start').innerHTML=running?icon('stop')+(simulated?'Stop demo':'Stop listening'):simulated?icon('play')+'Start demo':icon('mic')+'Start listening';
    document.body.classList.toggle('running',running);
    document.body.classList.toggle('accessible',prefs.accessible);
    document.body.classList.toggle('sleeping',running && !simulated && prefs.sleep);
  }
  function idle(message){
    releaseScreen?.();releaseScreen=null;
    $('awakeState').hidden=true;
    running=false;cancel=null;
    $('status').textContent='Ready to listen';
    $('sub').textContent=message||(session===demo?'Try a simulated station announcement.':'Keep this page open while listening.');
    render();
  }
  function stop(){
    cancel?.();
    idle();
  }
  function select(next){
    stop();session=next;filter='everything';idle();
  }
  function receive(text,source,confidence,time){
    let item;
    try{item=record(text,source,confidence,time);}
    catch(err){stop();$('sub').textContent=err.message;return;}
    if(!item)return;
    render();
    $('sub').textContent=item.redacted?item.reason:item.reason+' · '+text.slice(0,240);
    if(item.allow||source==='Text')showEvent(item,item.allow);
    return item;
  }
  function play(){
    enableTone();seed();step=0;running=true;
    $('status').textContent='Listening to the demo…';
    $('sub').textContent='Checking train 12952 against station updates.';
    render();
    const tick=()=>{
      const item=receive(scenario[step++],'Demo',1,'16:'+(32+step));
      if(!item)return;
      if(step===scenario.length){
        idle('Demo complete · Platform changed from 5 to 12.');
        return;
      }
      schedule(2700);
    };
    function schedule(ms){const handle=setTimeout(tick,ms);cancel=()=>clearTimeout(handle);}
    schedule(900);
  }
  function begin(){
    if(!supported){idle('Speech recognition unavailable here. Try Chrome or test with text.');return;}
    show('Start live listening?', '<p>Listening for <strong>'+safe(subject())+'</strong> in '+(prefs.language==='hi-IN'?'Hindi':'Indian English')+'.</p><p>Your browser may send microphone audio to its speech provider. This tab keeps up to 60 records and a trip change log with source text. Unrelated, unclear and repeated transcript text is discarded. Reload to clear history. Use only where permitted.</p><p>Keep this tab visible and the screen unlocked. Alerts can be missed. Confirm updates with staff.</p>'+(prefs.sleep?'<p><strong>Sleep mode overrides muted sound and vibration for critical and emergency alerts.</strong> Keep this tab open and visible.</p>':'')+'<label class="tick">Keep screen awake while listening<input id="awake" type="checkbox" '+(prefs.sleep?'checked disabled':prefs.awake?'checked':'')+'></label><p>Uses extra battery on supported devices.</p><button id="go" class="primary">Enable microphone</button>');
    $('go').onclick=()=>{
      if(!prefs.sleep)prefs.awake=$('awake').checked;
      dismiss();enableTone();
      try{
        cancel=listen(prefs.language,(raw,c)=>receive(raw,'Mic',c),idle);
        if(session===live && prefs.sleep){
          session.sleepId++;
          session.sleepStart=session.order;
        }
        running=true;
        if(prefs.awake||prefs.sleep) releaseScreen=holdScreen(message=>{
          $('awakeState').hidden=false;
          $('awakeState').textContent=message;
        });
        $('status').textContent=(prefs.sleep?'Sleep mode · ':'')+'Listening for '+subject();
        $('sub').textContent='Keep this tab open and your screen unlocked.';
        render();
      }catch{idle('Microphone unavailable. Check permission or try text.');}
    };
  }
  $('start').onclick=()=>running?stop():session===demo?play():begin();
  $('live').onclick=()=>select(activeLive());
  $('demo').onclick=()=>select(demo);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && running && session!==demo){
      stop();idle('Stopped when the page was hidden. Start listening again.');
    }
  });
  function navigate(history){
    $('log').hidden=!history;$('monitor').hidden=history;
    $('home').classList.toggle('selected',!history);
    $('history').classList.toggle('selected',history);
    $('home').setAttribute('aria-current',history?'false':'page');
    $('history').setAttribute('aria-current',history?'page':'false');
    if(history){filter='everything';render();}
    (history?$('historyTitle'):$('listenerTitle')).focus();
    window.scrollTo(0,0);
  }
  $('home').onclick=$('back').onclick=()=>navigate(false);
  $('history').onclick=$('all').onclick=()=>navigate(true);
  for(const name of ['everything','matches','ignored'])$(name).onclick=()=>{filter=name;render();};
  $('test').onclick=()=>{
    stop();
    const trip=session.trip;
    show('Test an announcement','<form id="check"><label>English or Hindi transcript<textarea name="text" maxlength="600" required rows="4"></textarea></label><small>Runs a separate test against '+safe(subject())+'. Your journey and history stay unchanged.</small><button class="primary">Check alert</button></form>');
    const form=$('check');
    form.elements.text.value=session===experimental?[prefs.target,profiles[prefs.profile].terms[0]].join(' ').trim():
      'Train '+trip.train+' will now depart from platform '+(trip.platform===12?7:12)+'.';
    form.onsubmit=e=>{
      e.preventDefault();enableTone();
      const text=form.elements.text.value.trim();
      const item=decide(engine,policy,trip,text,options());
      showEvent({...item,text,time:clock(),source:'Text'},item.allow);
    };
  };
  $('edit').onclick=()=>{
    stop();
    const t=session.trip;
    const field=(key,label,attrs='')=>'<label>'+label+'<input name="'+key+'" value="'+safe(t[key])+'" required maxlength="42" '+attrs+'></label>';
    show('Edit trip','<form id="trip">'+field('train','Train number','pattern="[0-9]{5}" inputmode="numeric" title="Enter 5 digits"')+field('name','Train name')+'<div class="pair">'+field('from','From')+field('to','To')+'</div><div class="pair">'+field('platform','Platform','type="number" min="1" max="50"')+field('scheduled','Scheduled departure','type="time"')+'</div><small>Starts a new live trip in this tab. Saving replaces its session history. The demo stays separate.</small><button class="primary">Save trip</button></form>');
    $('trip').onsubmit=e=>{
      e.preventDefault();
      const values=Object.fromEntries(new FormData(e.currentTarget));
      Object.assign(live,fresh({...values,platform:Number(values.platform)}));
      sharing?.reset();
      prefs.profile='railway';prefs.target='';experimental.items=[];
      dismiss();select(live);
    };
  };
  function help(){
    show('How it works','<p><strong>1. Try the demo.</strong> Seven seconds of scripted transcripts show a similar train, a repeat and a Hindi platform change. Each replay resets the demo.</p><p><strong>2. Edit your trip.</strong> Check the five-digit number, then select Live mic. Use Settings for Hindi or English speech.</p><p><strong>3. Keep the page open.</strong> SUNO checks final transcripts for your train. AWS Cedar decides whether to interrupt you. Open a history row to see why.</p><p>This prototype can miss or misread speech. Always verify updates with station staff.</p><button class="primary" id="credits">Credits and software licence</button>');
    $('credits').onclick=()=>show('Credits','<p>AWS Cedar '+safe(engine.getCedarVersion())+' · Apache 2.0 · Cedar contributors. Built with OpenAI Codex and OpenAI image generation.</p><pre style="white-space:pre-wrap">'+safe(license)+'</pre>');
  }
  $('help').onclick=help;
  $('settings').onclick=()=>{
    show('Settings',settingsHTML(prefs));
    $('more').onclick=help;
    bindSettings($('options'),prefs,$,next=>{
      const changed=prefs.profile!==next.profile || prefs.target!==next.target;
      stop();
      Object.assign(prefs,next);
      if(changed){
        experimental.items=[];
        session=activeLive();
        filter='everything';
      }
      dismiss();idle();
    });
  };
  seed();idle();
}
