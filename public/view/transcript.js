// Temporary UI only. No logs, storage, network calls, or history writes.
export function transcriptPanel(get){
  const toggle=get('debugSpeech'),panel=get('transcriptPanel');
  const rows=get('speechRows'),draft=get('draftSpeech');
  let entries=[],timer;
  function clear(){
    clearTimeout(timer);entries=[];
    draft.textContent='';rows.replaceChildren();
    panel.hidden=!toggle.checked;
    get('debugHint').textContent='Waiting for speech. Drafts cannot trigger alerts.';
  }
  function off(){toggle.checked=false;clear();}
  function finish(){
    if(!toggle.checked)return;
    draft.textContent='';
    get('debugHint').textContent='Mic off · Clears in 90 seconds or when you leave this tab.';
    timer=setTimeout(off,90000);
    timer.unref?.();
  }
  function show(text,confidence,partial,language,reason){
    if(!toggle.checked)return;
    const sample=text.slice(0,500);
    draft.textContent=partial?'Draft · '+sample:'';
    if(partial)return;
    const score=Number.isFinite(confidence)?Math.round(100*confidence)+'%':'No score';
    const row=document.createElement('div');
    const meta=document.createElement('small');
    meta.textContent=[language,score,reason||'Missing confidence'].filter(Boolean).join(' · ');
    const phrase=document.createElement('p');
    phrase.textContent=sample;phrase.setAttribute('dir','auto');
    row.append(meta);row.append(phrase);
    entries=[row,...entries.slice(0,7)];
    rows.replaceChildren(...entries);
    get('debugHint').textContent='Latest 8 final transcripts · Visible only in this tab.';
  }
  toggle.onchange=clear;
  get('clearSpeech').onclick=off;
  off();
  return {clear,off,finish,show};
}
