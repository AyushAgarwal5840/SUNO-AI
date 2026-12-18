import {answer,questions} from '../../core/assistant.js';
import {snapshot,timeline} from '../../core/timeline.js';

export function setupTimeline(get,safe,current){
  const field=get('question'), output=get('answer');
  let asked='', owner, lastOrder;
  function respond(question){
    asked=question;
    output.hidden=!question;
    output.textContent=question?answer(question,current()):'';
  }
  get('askForm').onsubmit=e=>{
    e.preventDefault();
    respond(field.value.trim());
  };
  for(const question of questions){
    const button=document.createElement('button');
    button.textContent=question;
    button.onclick=()=>{field.value=question;respond(question);};
    get('suggestions').append(button);
  }
  return function renderTimeline(railway){
    const session=current();
    if(owner!==session.changes || !railway){
      owner=session.changes;
      lastOrder=undefined;
      field.value='';
      respond('');
      get('updates').innerHTML='';
      get('journeyFacts').innerHTML='';
    }
    get('historyTitle').textContent=railway?'Journey timeline':'Announcement history';
    get('journey').hidden=!railway;
    if(!railway || get('log').hidden)return;
    if(asked)respond(asked);
    if(lastOrder===session.order)return;
    lastOrder=session.order;
    const facts=snapshot(session);
    const values=[['Status',facts.status],['Platform',facts.platform],
      [facts.departureLabel,facts.departure],['Last announced delay',facts.delay]];
    get('journeyFacts').innerHTML=values.map(([label,value])=>
      '<div><dt>'+safe(label)+'</dt><dd>'+safe(value)+'</dd></div>').join('');
    const updates=get('updates');
    const rows=timeline(session);
    updates.innerHTML=rows.map(row=>
      '<details><summary><strong>'+safe(row.parts.join(' · '))+'</strong><small>'+
      safe(row.label)+' · '+safe(row.urgency)+' · '+Math.round(row.confidence*100)+'% confidence'+
      (row.sleepId?' · Sleep mode':'')+'</small></summary><p dir="auto">'+safe(row.text)+'</p></details>'
    ).join('') || '<p>No confirmed changes recorded yet.</p>';
  };
}
