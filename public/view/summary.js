import {duration,expected} from '../../core/monitor.js';
const hindiReasons={
  'Another train':'दूसरी गाड़ी','Repeated update':'दोहराई गई सूचना',
  'Unclear announcement':'अस्पष्ट घोषणा','Multiple trains':'एक से अधिक गाड़ियाँ',
  'No clear train number':'गाड़ी संख्या स्पष्ट नहीं है','Trip cancelled':'यात्रा रद्द',
  'Low confidence':'कम भरोसा','No profile match':'प्रोफ़ाइल से मेल नहीं खाता',
  'Profile alerts muted':'प्रोफ़ाइल सूचनाएँ बंद हैं','Emergency denied':'चेतावनी नहीं भेजी गई'
};
export function describe({event:e,reason,applies,previous,next,allow,tier,urgency},hi=false) {
  const p=e.platform, id=e.train;
  if(tier==='medium' && urgency==='informational')
    return ['mute',hi?'अपुष्ट सूचना':'Unconfirmed',hi?'स्टेशन कर्मचारियों से पुष्टि करें':'Please verify with station staff'];
  if(e.kind==='emergency' && allow)
    return ['bell',hi?'आपातकालीन सूचना':'Emergency',hi?'सुरक्षा निर्देश सुनें':'Check the safety instruction below'];
  if(e.kind==='keyword' && allow)
    return ['bell',hi?'घोषणा मिली':'Keyword heard',e.target];
  if(!applies && hi)return ['mute',hindiReasons[reason]??'सूचना नहीं भेजी गई',
    (id?'गाड़ी '+id+' · ':'')+'कोई अलर्ट नहीं'];
  if(!applies) return ['mute',reason==='Another train'?'Other train filtered':reason,
    id?'Train '+id+' · No alert':'No alert sent'];
  if(e.kind==='platform'){
    return ['swap',previous ? (hi?'प्लेटफ़ॉर्म बदला':'Platform changed') : (hi?'प्लेटफ़ॉर्म की सूचना':'Platform announced'),
      (hi?'प्लेटफ़ॉर्म ':'Platform ')+(previous?previous+' → ':'')+p];
  }
  if(e.kind==='delay') return [e.fog?'fog':'clock',hi?'गाड़ी में देरी':(e.fog?'Dense fog delay':'Train delayed'),
    hi?e.minutes+' मिनट की देरी'+(next.scheduled?' · प्रस्थान '+expected(next):''):duration(e.minutes)+' late'+(next.scheduled?' · Departure at '+expected(next):'')];
  if(e.kind==='departure')return ['clock',hi?'प्रस्थान समय बदला':'Departure changed',e.departure];
  if(e.kind==='cancel')return ['close',hi?'गाड़ी रद्द':'Train cancelled',(hi?'गाड़ी संख्या ':'Train ')+id];
  return ['bell',hi?'बोर्डिंग शुरू':'Boarding now',p?(hi?'प्लेटफ़ॉर्म ':'Platform ')+p:(hi?'गाड़ी संख्या ':'Train ')+id];
}
