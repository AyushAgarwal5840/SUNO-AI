export const supported = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

// Release even if the passenger stops before the browser resolves the request.
export function holdScreen(onStatus,provider=navigator.wakeLock){
  let lock,ended=false;
  const unavailable=()=>{if(!ended)onStatus('Screen lock unavailable. Keep your phone awake manually.');};
  async function request(){
    try{
      lock=await provider.request('screen');
      if(ended){await lock.release();return;}
      lock.addEventListener('release',unavailable,{once:true});
      onStatus('Screen stays awake while listening');
    }catch{unavailable();}
  }
  request();
  return ()=>{ended=true;lock?.release().catch(()=>{});};
}

export function listen(language,onText,onStop){
  const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognizer=new Recognition();
  recognizer.lang=language;
  recognizer.continuous=true;
  recognizer.interimResults=false;
  let stopped=false;
  const stop=(message)=>{
    if(stopped)return;
    stopped=true;
    recognizer.abort();
    onStop(message);
  };
  recognizer.onresult=({results,resultIndex})=>{
    for(let i=resultIndex;!stopped && i<results.length;i++){
      if(!results[i].isFinal)continue;
      const {transcript,confidence}=results[i][0];
      // Missing microphone scores must never inherit the text demo's default.
      if(!Number.isFinite(confidence))continue;
      onText(transcript.trim(),confidence);
    }
  };
  recognizer.onerror=({error})=>stop({
    'not-allowed':'Mic permission denied. Enable it in the browser or try text.',
    'network':'Speech service unavailable. Check your connection or try text.',
    'no-speech':'No speech heard. Start again when ready.',
    'audio-capture':'No microphone detected. Check your input device.'
  }[error] || 'Speech input stopped. Try again or test with text.');
  recognizer.onend=()=>stop('Speech session ended. Tap Start listening to resume.');
  recognizer.start();
  return ()=>stop('');
}

let ctx;
export function enableTone(){
  try{
    ctx??=new AudioContext();
    ctx.resume().catch(()=>{});
  }catch{} // Visual alerts remain available.
}
export function notify({sound,vibrate,sleep,accessible},urgency){
  const strong=sleep && (urgency==='critical'||urgency==='emergency');
  if(sleep && !strong)return;
  if(strong||vibrate)navigator.vibrate?.(strong||accessible?[700,150,700,150,900]:[300,100,300,100,450]);
  if((strong||sound) && ctx){
    const notes=[[0,659],[.2,880],[.55,659],[.75,988]];
    if(strong)notes.push([1.3,659],[1.55,880],[1.85,988],[2.15,988]);
    for(const [offset,hz] of notes){
      const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+offset;
      o.frequency.value=hz;
      g.gain.setValueAtTime(.001,t);
      g.gain.exponentialRampToValueAtTime(.18,t+.02);
      g.gain.exponentialRampToValueAtTime(.001,t+.36);
      o.connect(g).connect(ctx.destination);
      o.start(t);o.stop(t+.4);
    }
  }
}
