export function localVoice(hi,synth=window.speechSynthesis){
  const language=hi?'hi':'en';
  try{
    const voices=synth?.getVoices().filter(v=>v.localService===true &&
      v.lang.toLowerCase().split(/[-_]/)[0]===language)??[];
    return voices.find(v=>v.lang.toLowerCase().replace('_','-')===language+'-in')??voices[0];
  }catch{return undefined;}
}

export function voiceWarning(hi){
  return hi?'हिन्दी की स्थानीय आवाज़ उपलब्ध नहीं है। लिखित सूचना देखें।':
    'No on-device English voice is available. Read the alert on screen.';
}

let active;
export function stopSpeech(){
  if(!active)return;
  active=undefined;
  window.speechSynthesis.cancel();
}

export function speakAlert(message,hi,warn){
  stopSpeech();
  const voice=localVoice(hi);
  if(!voice || !window.SpeechSynthesisUtterance){
    warn(voiceWarning(hi));
    return;
  }
  function failed(){
    active=undefined;
    warn(hi?'आवाज़ उपलब्ध नहीं है। लिखित सूचना देखें।':'Speech failed. Read the alert on screen.');
  }
  try{
    const utterance=new window.SpeechSynthesisUtterance(message);
    utterance.voice=voice;
    utterance.lang=voice.lang;
    utterance.onerror=()=>{if(active===utterance)failed();};
    utterance.onend=()=>{if(active===utterance)active=undefined;};
    active=utterance;
    window.speechSynthesis.speak(utterance);
  }catch{failed();}
}
