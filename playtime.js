(() => {
  const key='eatAFoodPlaytimeIncluded';
  const api='/api/playtime';
  const include=document.getElementById('playtime-include');
  const total=document.getElementById('player-hours-total');
  const detail=document.getElementById('player-hours-detail');
  const status=document.getElementById('player-hours-status');
  const dialog=document.getElementById('settings-dialog');
  let included=true;
  try {included=localStorage.getItem(key)!=='false';} catch {}
  include.checked=included;
  let session,initializing,busy=false,pending=null,queue=[],sequence=0;
  let base=0,last=performance.now(),wasActive=false;
  function remember(value) {
    included=value;include.checked=value;
    try {localStorage.setItem(key,String(value));} catch {}
    if(!value) {queue=[];pending=null;wasActive=false;}
  }
  function active() {
    if(!included||!session||document.hidden||!document.hasFocus()) return false;
    const game=window.GameTutorialApi?.snapshot();
    return !!game?.ready && (game.running||document.getElementById('overlay').classList.contains('hidden'));
  }
  function tick() {
    const now=performance.now();
    if(wasActive && now-last<=5000) {
      const start=Math.max(0,Math.round(last-base)),end=Math.round(now-base);
      if(end>start) {
        const previous=queue[queue.length-1];
        if(previous && previous[1]===start) previous[1]=end;
        else queue.push([start,end]);
      }
    }
    last=now;wasActive=active();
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
      session=result; base=performance.now();last=base;wasActive=false;pending=null;queue=[];
      if(!result.included) remember(false);
      else if(!included) await preference(false);
      last=performance.now();wasActive=active();
      return session;
    })();
    try {return await initializing;} finally {initializing=null;}
  }
  async function preference(value) {
    if(!session) await start();
    const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'preference',token:session.token,included:value}),keepalive:true});
    if(!response.ok) throw Error('Preference unavailable');
  }
  async function flush() {
    tick();if(!included||busy) return;
    if(!session) {try{await start();}catch{};return;}
    if(!pending) {
      queue=recent(queue);if(!queue.length) return;
      pending={action:'heartbeat',token:session.token,seq:++sequence,intervals:queue};queue=[];
    }
    busy=true;const sent=pending;
    try {
      const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sent),keepalive:true});
      if(response.status===401) {session=null;pending=null;queue=[];return;}
      if(response.ok && pending===sent) pending=null;
    } catch { /* Retry the same intervals; the server counts overlaps only once. */ }
    finally {busy=false;}
  }
  function leave() {
    tick();if(!included||!session) return;
    const intervals=recent([...(pending?.intervals||[]),...queue]);if(!intervals.length) return;
    const body=JSON.stringify({action:'heartbeat',token:session.token,seq:++sequence,intervals});
    if(navigator.sendBeacon) navigator.sendBeacon(api,new Blob([body],{type:'application/json'}));
    else fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});
  }
  async function refresh() {
    try {
      const response=await fetch(api+'?action=stats',{cache:'no-store'});
      if(!response.ok) throw Error('Statistics unavailable');
      const data=await response.json();
      total.textContent=new Intl.NumberFormat(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}).format(data.totalHours)+' hours';
      detail.textContent='Recorded since '+new Date(data.startedAt).toLocaleDateString()+'. Updates after playtime is recorded.';
    } catch {total.textContent='Temporarily unavailable';detail.textContent='Your game continues normally. Try refreshing the total later.';}
  }
  include.addEventListener('change',async()=>{
    tick();const previous=included,value=include.checked;remember(value);include.disabled=true;
    try {await preference(value);remember(value);status.textContent=value?'This device is included.':'This device is excluded from the total.';await refresh();}
    catch {remember(previous);status.textContent='Could not update this preference. Try again.';}
    finally {include.disabled=false;last=performance.now();wasActive=active();}
  });
  document.getElementById('player-hours-refresh').addEventListener('click',refresh);
  new MutationObserver(()=>{if(dialog.open) refresh();}).observe(dialog,{attributes:true,attributeFilter:['open']});
  window.addEventListener('storage',event=>{if(event.key===key){remember(event.newValue!=='false');tick();}});
  document.addEventListener('visibilitychange',()=>{tick();flush();});
  window.addEventListener('focus',tick);window.addEventListener('blur',()=>{tick();flush();});
  window.addEventListener('pagehide',leave);
  setInterval(tick,1000);setInterval(flush,60000);
  start().catch(()=>{});
})();
