// One frame is 100 ms of mono 16 kHz audio. Keep pauses inside the same announcement.
export function levels(frame){
  let peak=0,power=0;
  for(const x of frame){peak=Math.max(peak,Math.abs(x));power+=x*x;}
  return {peak,db:Math.round(20*Math.log10(Math.max(.00001,Math.sqrt(power/frame.length))))};
}

export function toPCM(frame){
  const gain=Math.min(24,.88/Math.max(.001,levels(frame).peak));
  const data=new DataView(new ArrayBuffer(frame.length*2));
  for(let i=0;i<frame.length;i++)data.setInt16(i*2,Math.round(frame[i]*gain*32767),true);
  return data.buffer;
}

export function windows(emit){
  let frames=[],voice=0,quiet=0;
  function flush(overlap=false){
    if(voice>=3&&frames.length>=5){
      const audio=new Float32Array(frames.length*1600);
      frames.forEach((f,i)=>audio.set(f,i*1600));
      emit(audio);
    }
    // Only long uninterrupted sound gets an overlap. Never carry across pauses.
    frames=overlap?frames.slice(-60):[];
    voice=0;quiet=0;
  }
  return {flush,push(frame){
    const {db,peak}=levels(frame);
    frames.push(frame);
    if(db>=-58){voice++;quiet=0;}else quiet++;
    if(!voice&&frames.length>6)frames.shift();
    if(quiet>=16&&voice)flush();
    else if(frames.length>=210)flush(true);
    return {db,peak};
  }};
}

export async function recognize(samples,language,signal){
  const lang=language==='hi-IN'?'hi':language==='en-IN'?'en':'auto';
  const res=await fetch('/local/'+lang,{method:'POST',signal,redirect:'error',credentials:'omit',
    headers:{'Content-Type':'application/octet-stream','X-Suno-Audio':'pcm16'},body:toPCM(samples)});
  if(!res.ok)throw Error(res.status===429?'The local recognizer is busy. Try again shortly.':
    'Local recognition failed. Check the server or use browser speech.');
  return res.json();
}

export async function checkRecording(file,lang,signal){
  if(file.size>10*1024*1024)throw Error('Choose a recording smaller than 10 MB.');
  const ctx=new OfflineAudioContext(1,1,16000);
  const decoded=await ctx.decodeAudioData(await file.arrayBuffer()).catch(()=>null);
  if(!decoded||decoded.duration<.5||decoded.duration>25)
    throw Error('Choose a playable audio file between 0.5 and 25 seconds.');
  const samples=new Float32Array(decoded.length);
  for(let i=0;i<decoded.numberOfChannels;i++){
    const channel=decoded.getChannelData(i);
    for(let j=0;j<samples.length;j++)samples[j]+=channel[j]/decoded.numberOfChannels;
  }
  if(levels(samples).db< -64)throw Error('Recording too quiet. Try a louder clip.');
  return recognize(samples,lang,signal);
}

function install(){
  class Frames extends AudioWorkletProcessor{
    constructor(){super();this.frame=new Float32Array(1600);this.index=0;}
    process(inputs){
      const channel=inputs[0]?.[0];
      if(channel)for(const x of channel){
        this.frame[this.index++]=x;
        if(this.index===1600){
          this.port.postMessage(this.frame,[this.frame.buffer]);
          this.frame=new Float32Array(1600);this.index=0;
        }
      }
      return true;
    }
  }
  registerProcessor('suno-station',Frames);
}

export const micOptions={channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false};

export function stationListen(language,onText,onStop,progress,preview,onLevel,deviceId){
  const stats={audio:false,speech:false,missing:0,finals:0};
  const controller=new AbortController();
  let context,stream,worklet,finished=false,ending=false,busy=false,queue=[],peakDb=-100;
  function release(){
    stream?.getTracks().forEach(t=>t.stop());stream=null;
    worklet?.disconnect();worklet=null;
    context?.close().catch(()=>{});context=null;
  }
  function close(message){
    if(finished)return;
    finished=true;release();controller.abort();queue=[];
    onStop(message,stats);
  }
  async function drain(){
    if(busy||finished)return;
    busy=true;
    try{
      while(queue.length&&!finished){
        progress('Transcribing on this computer…');
        const result=await recognize(queue.shift(),language,controller.signal);
        if(finished)return;
        if(!result.text){progress('Sound detected, no words decoded. Check the language and input.');continue;}
        stats.speech=true;stats.finals++;
        if(!Number.isFinite(result.confidence)){
          stats.missing++;preview(result.text,null,false,result.language);
          progress('No recognition score. No alert sent.');continue;
        }
        onText(result.text,result.confidence,result.language);
      }
    }catch(err){close(err.message);return;}
    finally{busy=false;}
    if(ending)close(stats.finals?'':peakDb< -58?'Input too quiet. Select the laptop microphone or move the phone closer.':'Sound detected but no words decoded. Check the language and try a longer clip.');
  }
  const buffer=windows(audio=>{
    if(queue.length>=3)return close('Recognition fell behind. Stop other heavy apps and try again.');
    queue.push(audio);drain();
  });
  const cancel=()=>close('');
  cancel.finish=()=>{
    if(finished||ending)return;
    ending=true;release();buffer.flush();drain();
  };
  async function connect(){
    context=new AudioContext({sampleRate:16000});
    await context.resume();
    if(finished||ending)return;
    if(!context.audioWorklet||context.sampleRate!==16000)throw Error('Use Chrome on this computer or select browser speech.');
    const url=URL.createObjectURL(new Blob(['('+install.toString()+')();'],{type:'text/javascript'}));
    try{await context.audioWorklet.addModule(url);}finally{URL.revokeObjectURL(url);}
    if(finished||ending)return;
    const audio={...micOptions};
    if(deviceId)audio.deviceId={exact:deviceId};
    const device=await navigator.mediaDevices.getUserMedia({audio});
    if(finished||ending){device.getTracks().forEach(t=>t.stop());return;}
    stream=device;
    const track=stream.getAudioTracks()[0];
    track.onended=()=>close('Input disconnected. Select a microphone and restart.');
    const mic=context.createMediaStreamSource(stream);
    const filter=context.createBiquadFilter();filter.type='highpass';filter.frequency.value=115;
    worklet=new AudioWorkletNode(context,'suno-station',{numberOfOutputs:0,channelCount:1,channelCountMode:'explicit'});
    worklet.port.onmessage=({data})=>{
      if(finished||ending)return;
      const {db,peak}=buffer.push(data);
      peakDb=Math.max(peakDb,db);
      if(!finished)onLevel(db,peak,track.label);
    };
    mic.connect(filter).connect(worklet);stats.audio=true;
    progress('Mic connected. Play the announcement, then pause for two seconds.');
  }
  connect().catch(err=>close(err.name==='NotAllowedError'?'Microphone permission denied. Allow it in site settings.':
    err.name==='OverconstrainedError'?'Input not found. Choose the default microphone.':
    'Cannot start this input. Try Chrome, a different microphone or a recording.'));
  return cancel;
}
