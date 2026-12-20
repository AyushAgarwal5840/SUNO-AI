// Preserve direction when a recognizer splits a word or varies the Hindi spelling.
export function railwayPhrases(text){
  return text.replace(/\bplat(?:e)? form\b/g,'platform')
    .replace(/(platform|प्लेटफॉर्म)\s*(number |no |नंबर |संख्या )?0 ([1-9])(?=\s|$)/gu,'$1 $3')
    .replace(/प्लेट\s*फ[़]?(?:ॉ|ा)र्म/gu,'प्लेटफॉर्म')
    .replace(/के स्थान पर|की बजाय|के बदले/g,'की जगह')
    .replace(/\bin lieu of\b/g,'instead of')
    .replace(/\bplatform (?:num|no)\s*[:#]?\s*(?=\d)/g,'platform ')
    .replace(/(platform|प्लेटफॉर्म) (?:uh |um |अं )+(?=\d)/g,'$1 ');
}

export function ambiguous(raw,text){
  if(/[?？]/.test(raw) || /\b(?:might|maybe|possibly|may|could|if|unconfirmed|rumou?r|previously|not|never|no change|expected to change|was cancell?ed|either|or|correction|ignore|disregard|tentative|mock drill)\b/.test(text))return true;
  if(/n['’]t\b|नहीं|नही |संभव|शायद|अफवाह|हो सकती|हो सकता|रद्द थी|कृपया अनदेखा|(?:^| )(?:या|मत|यदि|अगर)(?: |$)/.test(text))return true;
  // Ranges and platform suffixes cannot be represented by a single integer.
  if(/(?:platform|प्लेटफ[़]?ॉर्म)\s*(?:no\.?|number|नंबर|संख्या)?\s*[0-9०-९]{1,2}(?:[a-z]|\s*[-–/]\s*[0-9०-९])/iu.test(raw))return true;
  if(/[0-9०-९]\s*[-–/]\s*[0-9०-९]+\s*(?:minutes?|mins?|hours?|hrs?|मिनट|घंटे)/iu.test(raw))return true;
  if(/(?:platform|प्लेटफॉर्म) (?:number |नंबर )?\d{1,2} (?:\d{1,2}(?: |$)|[a-z](?: |$))/.test(text))return true;
  return /\b(?:between|about|around|approximately) \d+|\d+ (?:to|and) \d+ (?:minutes?|hours?|मिनट|घंटे)|लगभग \d/.test(text);
}
