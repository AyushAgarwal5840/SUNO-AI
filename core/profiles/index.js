export const profiles={
  railway:{label:'Railway'},
  airport:{label:'Airport',example:'AI 101',terms:['gate','boarding','flight delayed','cancelled']},
  hospital:{label:'Hospital',example:'Token 42',terms:['doctor','room','please proceed','consultation']},
  campus:{label:'Campus',example:'Physics',terms:['class','exam','lecture','room']},
  queue:{label:'Queue',example:'Token 42',terms:['counter','window','now serving']},
  custom:{label:'Custom',example:'Blue group',terms:[]}
};

export function words(value){
  return value.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
}

// Match whole phrases literally. Passenger input is never a regular expression.
export function keywordEvent(profile,target,raw){
  const config=Object.hasOwn(profiles,profile) && profiles[profile];
  const text=' '+words(raw)+' ';
  const phrase=words(target);
  const contains=term=>text.includes(' '+term+' ');
  if(!config?.terms || !phrase || !contains(phrase) ||
    (config.terms.length && !config.terms.some(contains)))
    return {kind:'unknown',train:'',reason:'No profile match'};
  return {kind:'keyword',train:'',profile,target};
}
