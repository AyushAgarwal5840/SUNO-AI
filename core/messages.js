import {expected} from './time.js';

export function messageFor({event,previous,next,allow,applies,tier,urgency},hi=false,simple=false){
  if(tier==='medium' && urgency==='informational')
    return hi?'अपुष्ट सूचना। कर्मचारियों से पुष्टि करें।':'Unconfirmed. Please verify with staff.';
  if(event.kind==='emergency' && allow && simple)
    return hi?'आपातकाल। सुरक्षा निर्देशों का पालन करें।':'Emergency. Follow the safety announcement.';
  if(event.kind==='emergency' && allow)
    return hi?'सुरक्षा घोषणा पर ध्यान दें और स्थानीय निर्देशों का पालन करें।':'Follow the safety instruction in the announcement below.';
  if(event.kind==='keyword' && allow)
    return hi?'“'+event.target+'” की घोषणा सुनें। कर्मचारियों से पुष्टि करें।':'Check the announcement for “'+event.target+'” with staff.';
  if(!applies)return hi?'कोई नया बदलाव नहीं।':'No new trip update.';
  const p=event.platform;
  if(simple){
    switch(event.kind){
      case 'platform':return hi?'नया प्लेटफ़ॉर्म '+p+'। बोर्ड देखें।':'Platform '+p+'. Check the board.';
      case 'boarding':return hi?'बोर्डिंग शुरू। '+(p?'प्लेटफ़ॉर्म '+p+'।':'बोर्ड देखें।'):
        'Board now. '+(p?'Platform '+p+'.':'Check the board.');
      case 'cancel':return hi?'गाड़ी रद्द। मदद लें।':'Train cancelled. Ask staff for help.';
      case 'delay':return hi?event.minutes+' मिनट देरी। बोर्ड देखें।':event.minutes+' minutes late. Check the board.';
      case 'departure':return hi?'प्रस्थान '+event.departure+'। बोर्ड देखें।':'Departure at '+event.departure+'. Check the board.';
    }
  }
  switch(event.kind){
    case 'platform':
      return hi
        ? (previous?'प्लेटफ़ॉर्म '+previous+' से बदलकर '+p+' हुआ। ':'')+'पुष्टि करके प्लेटफ़ॉर्म '+p+' पर जाएँ।'
        : (previous?'Your platform changed from '+previous+' to '+p+'. ':'')+'Confirm the sign and proceed to platform '+p+'.';
    case 'boarding':
      return hi ? 'बोर्डिंग शुरू है। '+(p?'प्लेटफ़ॉर्म '+p+' पर जाएँ।':'प्लेटफ़ॉर्म की पुष्टि करें।')
        : 'Boarding has started. '+(p?'Go to platform '+p+'.':'Confirm the platform with staff.');
    case 'cancel':
      return hi?'गाड़ी रद्द है। दूसरे विकल्प के लिए पूछताछ करें।':'Your train is cancelled. Ask staff about alternatives.';
    case 'delay':
      return hi ? 'गाड़ी '+event.minutes+' मिनट लेट है। '+(next.scheduled?'संभावित प्रस्थान '+expected(next)+'। ':'')+'बोर्ड देखें।'
        : 'Delayed by '+event.minutes+' minutes. '+(next.scheduled?'Expected departure at '+expected(next)+'. ':'')+'Check the station board.';
    case 'departure':
      return hi?'नया प्रस्थान समय '+event.departure+' है। बोर्ड पर पुष्टि करें।':'Departure is now at '+event.departure+'. Check the station board.';
  }
}
