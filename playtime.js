(() => {
  const key='eatAFoodPlaytimeIncluded',api='/api/playtime';
  let included=true;
  try {included=localStorage.getItem(key)!=='false';} catch {}
  let session,initializing,busy=false,pending=null,queue=[],sequence=0;
  let base=0,last=performance.now(),wasActive=false,wasPresent=false,observedAt=null,observationSent=-1;
  function remember(value) {
    included=value;
    try {localStorage.setItem(key,String(value));} catch {}
    if(!value) {queue=[];pending=null;wasActive=false;wasPresent=false;observedAt=null;}
  }
  const present=()=>included&&!!session&&!document.hidden&&document.hasFocus();
  function active() {
    if(!present()) return false;
    const game=window.GameTutorialApi?.snapshot();
    return !!game?.ready && (game.running||document.getElementById('overlay').classList.contains('hidden'));
  }
  function tick() {
    const now=performance.now(),end=Math.max(0,Math.round(now-base));
    if(wasPresent && now-last<=5000)observedAt=end;
    if(wasActive && now-last<=5000) {
      const start=Math.max(0,Math.round(last-base));
      if(end>start) {
        const previous=queue[queue.length-1];
        if(previous && previous[1]===start) previous[1]=end;
        else queue.push([start,end]);
      }
    }
    last=now;wasPresent=present();wasActive=active();
    if(wasPresent)observedAt=end;
  }
  function recent(intervals) {
    const cutoff=Math.max(0,Math.round(performance.now()-base)-120000);
    return intervals.map(([a,b])=>[Math.max(a,cutoff),b]).filter(([a,b])=>b>a).slice(-120);
  }
  async function start() {
    if(initializing) return initializing;
    initializing=(async()=>{
      const response=await fetch(api+'?action=session',{cache:'no-store'});
      if(!response.ok) throw Error('Tracking unavailable');
      const result=await response.json();
      session=result;base=performance.now();last=base;wasActive=false;wasPresent=false;pending=null;queue=[];observedAt=null;observationSent=-1;
      if(!result.included) remember(false);
      else if(!included) {
        const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'preference',token:session.token,included:false}),keepalive:true});
        if(!response.ok)throw Error('Exclusion unavailable');
      }
      tick();return session;
    })();
    try {return await initializing;} finally {initializing=null;}
  }
  async function flush() {
    tick();if(!included||busy) return;
    if(!session) {try{await start();}catch{};return;}
    if(!pending) {
      queue=recent(queue);
      if(!queue.length && (observedAt===null||observedAt<=observationSent)) return;
      pending={action:'heartbeat',token:session.token,seq:++sequence,intervals:queue,...(observedAt===null?{}:{observedAt})};queue=[];
    }
    busy=true;const sent=pending;
    try {
      const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sent),keepalive:true});
      if(response.status===401) {session=null;pending=null;queue=[];return;}
      if(response.ok && pending===sent) {pending=null;observationSent=Math.max(observationSent,sent.observedAt??-1);}
    } catch { /* Retry the same intervals; the server counts overlaps only once. */ }
    finally {busy=false;}
  }
  function leave() {
    tick();if(!included||!session) return;
    const intervals=recent([...(pending?.intervals||[]),...queue]);
    if(!intervals.length && (observedAt===null||observedAt<=observationSent))return;
    const body=JSON.stringify({action:'heartbeat',token:session.token,seq:++sequence,intervals,...(observedAt===null?{}:{observedAt})});
    if(navigator.sendBeacon) navigator.sendBeacon(api,new Blob([body],{type:'application/json'}));
    else fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});
  }
  window.addEventListener('storage',event=>{if(event.key===key){tick();remember(event.newValue!=='false');}});
  document.addEventListener('visibilitychange',()=>{tick();flush();});
  window.addEventListener('focus',()=>{tick();flush();});window.addEventListener('blur',()=>{tick();flush();});
  window.addEventListener('pagehide',leave);
  setInterval(tick,1000);setInterval(flush,60000);
  start().then(flush).catch(()=>{});
})();
