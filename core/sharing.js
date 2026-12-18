export function describeUpdate(update){
  switch(update.kind){
    case 'platform':return 'Platform '+update.platform;
    case 'delay':return 'Delay of '+update.minutes+' min';
    case 'departure':return 'Departure at '+update.departure;
    case 'boarding':return 'Boarding'+(update.platform?' on platform '+update.platform:'');
    case 'cancel':return 'Cancelled';
  }
}

// Each participant contributes only its latest value for each kind.
export function compareReports(reports){
  const groups=new Map();
  for(const report of reports){
    const key=report.kind;
    if(!groups.has(key))groups.set(key,new Map());
    const values=groups.get(key);
    const label=describeUpdate(report);
    values.set(label,(values.get(label)??0)+1);
  }
  return Array.from(groups,([kind,values])=>({
    kind,status:values.size>1?'Conflicting reports':values.values().next().value>1?'Matching reports':'Single report',
    counts:Array.from(values,([label,count])=>({label,count}))
  }));
}
