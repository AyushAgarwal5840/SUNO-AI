const icons={
  audio:'M2 10v4m5-9v14m5-17v20m5-15v10m5-7v4',
  history:'M3 12a9 9 0 1 0 2-5.7L3 9m0-6v6h6m3-2v5l3.5 2',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2.2m0 3h.01',
  settings:'M10 2h4l.6 2.5 2.2 1.2 2.5-.7 2 3.5-1.8 1.8v3.4l1.8 1.8-2 3.5-2.5-.7-2.2 1.2L14 22h-4l-.6-2.5-2.2-1.2-2.5.7-2-3.5 1.8-1.8v-3.4L2.7 8.5l2-3.5 2.5.7 2.2-1.2zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  train:'M5 15V6q0-3 3-3h8q3 0 3 3v9q0 3-3 3H8q-3 0-3-3zM5 7h14M5 12h14M12 7v5m-4 3h.2m7.6 0h.2M8 18l-3 4m11-4 3 4M8 21h8',
  edit:'M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM14 6l4 4',
  route:'M1 12h21m-5-5 5 5-5 5',right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',
  mic:'M8 6a4 4 0 1 1 8 0v6a4 4 0 0 1-8 0zM4 11v1a8 8 0 0 0 16 0v-1m-8 9v2',
  type:'M3 7V4h18v3M12 4v16m-4 0h8',
  play:'M6 4q0-2 2-1l13 8q1 1 0 2L8 21q-2 1-2-1z',stop:'M5 5h14v14H5z',
  fog:'M3 11a4 4 0 0 1 3.5-5.3A6 6 0 0 1 18 7a4 4 0 0 1 3 4M3 14h13m3 0h2M5 18h15M3 22h8m3 0h3',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  shield:'M12 2q4 3 9 3v6q0 7-9 11-9-4-9-11V5q5 0 9-3zm-4 9 3 3 5-5',
  close:'M6 6l12 12M18 6 6 18',
  swap:'M3 7h17l-4-4m5 14H4l4 4',
  mute:'M3 9h4l5-4v14l-5-4H3zm13 1 6 6m0-6-6 6',
  bell:'M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 21h4'
};
export function icon(name){
  return '<svg viewBox="0 0 24 24" aria-hidden="true" class="icon '+name+'"><path d="'+icons[name]+'"/></svg>';
}
export function draw(){
  for (const el of document.querySelectorAll('[data-icon]')) el.outerHTML=icon(el.dataset.icon);
  const waves=document.querySelector('#waves');
  for(let i=-47;i<=47;i++){
    const k=Math.abs(i);
    const height=3+(4+62*Math.exp(-(((k-15)/7)**2))+33*Math.exp(-(((k-31)/5)**2)))*(.27+.73*Math.abs(Math.cos(k*1.77+i*.2)));
    const line=document.createElement('b');
    line.style.cssText='height:'+height+'px;animation-delay:-'+Math.abs(Math.cos(i*7))+'s;opacity:'+Math.min(1,1.45-k/38);
    waves.append(line);
  }
}
