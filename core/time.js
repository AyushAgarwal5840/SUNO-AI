export function expected({scheduled,minutes=0,departure}) {
  if(departure) return departure;
  if(!scheduled) return '—';
  const [h,m]=scheduled.split(':').map(Number);
  const n=h*60+m+minutes;
  return [Math.floor(n/60)%24,n%60].map(a=>String(a).padStart(2,'0')).join(':')+(n>=1440?' +1':'');
}
