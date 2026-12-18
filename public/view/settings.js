import {profiles,words} from '../../core/profiles/index.js';

export function settingsHTML(prefs){
  const tick=(key,label)=>'<label class="tick">'+label+'<input type="checkbox" name="'+key+'" '+(prefs[key]?'checked':'')+'></label>';
  const options=Object.entries(profiles).map(([id,config])=>
    '<option value="'+id+'">'+config.label+(id==='railway'?'':' · Experimental')+'</option>').join('');
  return '<form id="options"><label>Listening profile<select name="profile">'+options+'</select></label>'+
    '<label id="targetField" hidden>Phrase to listen for<input maxlength="60" name="target"><small id="targetHint"></small></label>'+
    '<label>Speech language<select name="language"><option value="en-IN">English (India)</option><option value="hi-IN">हिन्दी (Hindi)</option></select></label>'+
    tick('hi','Show alert summaries in Hindi')+tick('delayAlerts','Notify me about delays and departure times')+
    tick('sound','Alert chime')+tick('vibrate','Vibration on supported devices')+
    tick('sleep','Sleep mode')+
    '<small id="sleepWarning" role="alert" hidden>Sleep mode overrides both app mute settings for critical and emergency alerts. Other alerts stay silent. Live listening dims this page and requests a screen wake lock. Keep the tab open, visible and unlocked. Your device may block sound, vibration or wake lock. Listening can stop.</small>'+
    '<small>Saving stops listening. Changing a profile or phrase clears experimental history. Your railway trip stays separate.</small>'+
    '<button class="primary">Save settings</button><button type="button" id="more">How it works</button></form>';
}

export function bindSettings(form,prefs,get,save){
  const fields=form.elements;
  fields.language.value=prefs.language;
  function update(){
    const config=profiles[fields.profile.value];
    const experimental=!!config.terms;
    get('targetField').hidden=!experimental;
    fields.target.required=experimental;
    fields.target.disabled=!experimental;
    fields.target.placeholder=config.example||'';
    fields.target.value=fields.profile.value===prefs.profile?prefs.target:'';
    fields.target.setCustomValidity('');
    get('targetHint').textContent=experimental
      ? (config.terms.length?'Also requires one of these terms — '+config.terms.join(', ')+'.':'Any announcement containing this exact phrase can alert.')
      : '';
  }
  if(fields.profile){
    fields.profile.value=prefs.profile;
    fields.profile.onchange=update;
    fields.target.oninput=()=>fields.target.setCustomValidity(words(fields.target.value)?'':'Enter a name, number or phrase.');
    fields.sleep.onchange=()=>{get('sleepWarning').hidden=!fields.sleep.checked;};
    fields.sleep.onchange();
    update();
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const next={...prefs};
    for(const key of ['language','profile','target','hi','delayAlerts','sound','vibrate','sleep']){
      if(fields[key])next[key]=['language','profile','target'].includes(key)?fields[key].value.trim():fields[key].checked;
    }
    save(next);
  };
}
