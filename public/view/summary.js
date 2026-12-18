import {duration,expected} from '../../core/monitor.js';
export function describe({event:e,reason,applies,previous,next},hi=false) {
  const p=e.platform, id=e.train;
  if(!applies) return ['mute',reason==='Another train'?'Other train filtered':reason,
    id?'Train '+id+' · No alert':'No alert sent'];
  if(e.kind==='platform'){
    return ['swap',previous ? (hi?'प्लेटफ़ॉर्म बदला':'Platform changed') : (hi?'प्लेटफ़ॉर्म की सूचना':'Platform announced'),
      (hi?'प्लेटफ़ॉर्म ':'Platform ')+(previous?previous+' → ':'')+p];
  }
  if(e.kind==='delay') return [e.fog?'fog':'clock',hi?'गाड़ी में देरी':(e.fog?'Dense fog delay':'Train delayed'),
    hi?e.minutes+' मिनट की देरी':duration(e.minutes)+' late'+(next.scheduled?' · Departure at '+expected(next):'')];
  if(e.kind==='cancel')return ['close',hi?'गाड़ी रद्द':'Train cancelled',(hi?'गाड़ी संख्या ':'Train ')+id];
  return ['bell',hi?'बोर्डिंग शुरू':'Boarding now',p?(hi?'प्लेटफ़ॉर्म ':'Platform ')+p:(hi?'गाड़ी संख्या ':'Train ')+id];
}
