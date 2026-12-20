import {ambiguous,railwayPhrases} from './phrases.js';

// Conservative, number-first railway grammar. No inference from similar train names.
const digits = ['zero one two three four five six seven eight nine','शून्य एक दो तीन चार पांच छह सात आठ नौ','zero ek do teen char paanch chhe saat aath nau'];
const numbers = new Map();
digits.forEach(row => row.split(' ').forEach((word, i) => numbers.set(word, String(i))));
for (const row of ['ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty',
  'दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस']) {
  row.split(' ').forEach((word, i) => numbers.set(word, String(i+10)));
}
for (const [word, n] of Object.entries({'पाँच':5,'छः':6,'छे':6,barah:12,baarah:12,panch:5,chaar:4})) numbers.set(word, String(n));

// Restrict cardinal numbers to train cues so a passenger count cannot identify a train.
const hindiTens=[
  'बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस',
  'तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस',
  'चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास',
  'पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ',
  'साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर',
  'सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी',
  'अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सतासी अट्ठासी नवासी',
  'नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे'
];
const cardinal=new Map(numbers);
hindiTens.join(' ').normalize('NFC').split(' ').forEach((word,i)=>cardinal.set(word,String(20+i)));
const tens='twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
function trainCardinals(text){
  const cue=/((?:^|\s)(?:train|गाड़ी|गाडी|ट्रेन)(?: number| no\.?| संख्या| क्रमांक| नंबर| नम्बर)?\s+)([\p{L}\p{M}\d-]+(?: [\p{L}\p{M}\d-]+)?) (?:thousand|हज़?ार) ([\p{L}\p{M}\d]+) (?:hundred|सौ) (?:and )?([\p{L}\p{M}\d-]+)( (?:one|two|three|four|five|six|seven|eight|nine)\b)?/gu;
  return text.replace(cue,(segment,prefix,thousands,hundreds,last,units,offset)=>{
    if(units&&!tens.includes(last))return segment;
    const k=cardinalValue(thousands), h=cardinalValue(hundreds);
    const r=cardinalValue(last+(units||''));
    const suffix=text.slice(offset+segment.length);
    if(!/^[1-9]\d$/.test(k)||!/^[1-9]$/.test(h)||!/^[1-9]\d?$/.test(r)||
       /^ \d/.test(suffix)||cardinal.has(suffix.split(' ')[1]))return segment;
    return prefix+k+h+r.padStart(2,'0');
  });
}
function cardinalValue(value){
  const [first,second,extra]=value.split(/[ -]/);
  if(!tens.includes(first))return cardinal.get(value)??value;
  const unit=second?cardinal.get(second):'0';
  if(extra||!/^\d$/.test(unit))return '';
  return String(tens.indexOf(first)+2)+unit;
}

function normalize(raw) {
  const text=trainCardinals(raw.toLowerCase().normalize('NFC').replace(/[०-९]/g,c => c.charCodeAt(0)-2406))
    .replace(/(?<![\d,])(\d{2}),(\d{3})(?!\d|,\d)/g,'$1$2')
    .replace(/[\p{L}\p{M}]+/gu,word => numbers.get(word) ?? word)
    .replace(/[,।.!?–-]/g,' ').replace(/\s+/g,' ').trim()
    .replace(/(?<!\d)(?:\d ){4,}\d(?!\d)/g,x=>x.replaceAll(' ',''));
  // Only group a complete sequence of five digits following a train cue.
  return railwayPhrases(text.replace(/((?:^|\s)(?:train|गाड़ी|गाडी|ट्रेन)(?: number| no| संख्या| क्रमांक| नंबर| नम्बर)?\s+)(\d+(?: \d+)+)(?=\s|$)/gu,
    (all,prefix,parts,index)=>{
      const tail=text.slice(index+all.length);
      if(/^ (?:passengers?|people|seats?|minutes?|hours?|यात्री|मिनट|घंटे)(?: |$)/u.test(tail))return all;
      const joined=parts.replaceAll(' ','');
      return joined.length===5?prefix+joined:all;
    }));
}
const unknown = {kind:'unknown'};
const safetyInstructions=[
  /^evacuate (?:the )?(?:station|platform(?: \d{1,2})?|train(?: \d{5})?)(?: immediately| now)?$/,
  /^move away from (?:the )?platform edge(?: immediately| now)?$/,
  /^(?:स्टेशन|प्लेटफॉर्म(?: \d{1,2})?|ट्रेन) (?:तुरंत |तत्काल )?खाली करें$/,
  /^(?:तुरंत |तत्काल )(?:स्टेशन|प्लेटफॉर्म|ट्रेन) खाली करें$/,
  /^प्लेटफॉर्म के किनारे से दूर रहें$/
];

export function parse(raw) {
  raw=raw.replace(/^\s*(?:(?:ladies and gentlemen|passengers)[,.!]?\s+)?may i have your attention(?:,? please)?(?:[?.!,\s]+|$)/i,'');
  const text = normalize(raw);
  // Match the whole instruction so a mention in a drill or condition stays quiet.
  const instruction=text.replace(/^(?:attention |यात्रीगण कृपया ध्यान दें )/,'')
    .replace(/^(?:emergency |आपातकाल )/,'').replace(/^(?:please |kindly |कृपया )/,'');
  if (!/[?？]/.test(raw) && safetyInstructions.some(pattern=>pattern.test(instruction)))
    return {kind:'emergency',train:''};
  const trains = [...new Set(text.match(/(?<!\d)\d{5}(?!\d)/g) ?? [])];
  if (trains.length !== 1) return {...unknown, train:'', reason:trains.length?'Multiple trains':'No clear train number'};
  return parseUpdate(raw,trains[0],text);
}

export function parseUpdate(raw,train,text=normalize(raw)) {
  const unclear = {...unknown,train,reason:'Unclear announcement'};
  if (ambiguous(raw,text)) return unclear;
  if (/\bcancell?ed\b|रद्द|निरस्त|कैंसिल|कैन्सल/.test(text)) return {train,kind:'cancel'};
  const clock=raw.normalize('NFC').replace(/[०-९]/g,c=>c.charCodeAt(0)-2406).trim();
  const departure=clock.match(/(?:\b(?:will (?:now )?depart at|departure (?:at|changed to))|प्रस्थान समय)\s+([01]?\d|2[0-3]):([0-5]\d)[.!।]?$/i);
  if(departure && clock.match(/:/g)?.length===1 && !/platform|प्लेटफ|boarding|delayed|देरी|\bor\b|या /i.test(clock))
    return {train,kind:'departure',departure:departure[1].padStart(2,'0')+':'+departure[2]};
  const platforms = [...text.matchAll(/(?:\bplatform|प्लेटफ[़]?ॉ?र्म|प्लेटफार्म)\s*(?:number|no|संख्या|नंबर|नम्बर|#)?\s*(\d{1,2})(?!\d)/gu)];
  let target;
  if(platforms.length>0){
    const first=platforms[0];
    const tail=text.slice(first.index+first[0].length);
    const reversed=/(?:instead of|in place of|rather than) $/.test(text.slice(0,first.index));
    if(reversed){
      if(platforms.length!==2 || !/^\s*(?:now |use )?platform/.test(tail))return unclear;
      target=Number(platforms[1][1]);
    }else{
      const fromTo=tail.match(/^\s*(?:to|से|की जगह|के बजाय)\s*(?:platform\s*(?:number|no)?\s*|प्लेटफ[़]?ॉ?र्म\s*(?:संख्या|नंबर)?\s*)?(\d{1,2})(?!\d)/u);
      const instead=tail.match(/^\s*(?:instead of|in place of|rather than)\s*(?:platform\s*(?:number|no)?\s*)?(\d{1,2})(?!\d)/);
      if (platforms.length>2 || (platforms.length===2 && !fromTo && !instead) || /^\s*(?:or|या|and|\/|instead of$|की जगह$|से बदला)/.test(tail)) return unclear;
      target=Number(fromTo?.[1] ?? first[1]);
      if(/\bfrom platform\b/.test(text) && /\b(changed|moved|shifted)\b/.test(text) && !fromTo) return unclear;
    }
    if(!target || target>50)return unclear;
  }
  if (/\b(now boarding|boarding (?:is now open|is open|(?:has )?(?:started|begun))|final (?:boarding )?call|last call for boarding)\b|बोर्डिंग (?:अब )?(?:शुरू|प्रारंभ)|अंतिम बुलावा|चढ़ना शुरू/.test(text))
    return {train,kind:'boarding',platform:target};
  if(target) return {train,kind:'platform',platform:target};
  if (/\b(delay(?:ed)?|late|running behind|behind schedule)\b|देरी|विलंब|विलम्ब|(?:^| )लेट/.test(text)){
    const h = text.match(/(\d{1,2})\s*(?:hours?\b|hrs?\b|घंटे|घण्टे|घंटा)/);
    const m = text.match(/(\d{1,3})\s*(?:minutes?\b|mins?\b|मिनट)/);
    const minutes = Number(h?.[1]??0)*60 + Number(m?.[1]??0);
    if(minutes>0 && minutes<=1440 && !/\d[.:]\d|half|आधा|साढ़े/.test(raw.toLowerCase()))
      return {train,kind:'delay',minutes,fog:/fog|mist|कोहर|धुंध/.test(text)};
  }
  return unclear;
}
