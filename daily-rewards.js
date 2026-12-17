(() => {
  const rules=window.GameDailyModel,game=window.GameDailyBridge;
  if(!rules||!game)return;
  const local=['localhost','127.0.0.1'].includes(location.hostname),url=(local?'':'https://eat-a-food-eta.vercel.app')+rules.route;
  const button=document.createElement('button');button.className='daily-button';button.type='button';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','daily-dialog');
  document.querySelector('.stage').appendChild(button);
  const style=document.createElement('style');style.textContent=`
    .daily-button{position:absolute;top:12px;right:12px;z-index:30;min-height:44px;padding:9px 13px;border:1px solid #e7bc73;border-radius:12px;background:#372519f5;color:#ffdf9b;font:800 13px Nunito,sans-serif;cursor:pointer;box-shadow:0 2px 0 #130b08;touch-action:manipulation}
    .daily-button:focus-visible,#daily-dialog button:focus-visible{outline:3px solid #9af0da;outline-offset:3px}.daily-button[data-ready=true]{background:#f5c663;color:#38200c}
    #daily-dialog{width:min(760px,calc(100vw - 24px));max-height:calc(100dvh - 24px);margin:auto;box-sizing:border-box;overflow:auto;border:2px solid #bd8f52;border-radius:22px;padding:22px;background:#2d2019;color:#fff0d7;font:700 14px Nunito,sans-serif;box-shadow:0 18px 80px #0009}
    #daily-dialog::backdrop{background:#100a08bb}#daily-dialog h2,#daily-dialog h3{font-family:Fredoka,sans-serif;margin:0}#daily-dialog p{line-height:1.5}
    .daily-heading{display:flex;justify-content:space-between;align-items:center;gap:12px}.daily-hero{margin:18px 0;padding:18px;border:1px solid #c99c58;border-radius:16px;background:linear-gradient(135deg,#674125,#392720)}
    .daily-day{font-size:12px;color:#ffd98e;text-transform:uppercase;letter-spacing:.08em}.daily-reward{font-size:24px;margin:5px 0 10px!important}.daily-progress{width:100%;height:12px;accent-color:#ffd166}.daily-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:12px}
    .daily-rules{color:#d9bfa5;font-size:12px}.daily-status{min-height:22px;color:#a8efc5}.daily-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin:14px 0}.daily-tile{min-width:0;min-height:88px;display:flex;flex-direction:column;justify-content:center;gap:6px;text-align:center;padding:8px 4px;background:#3b2c23;border:1px solid #8b6848;border-radius:10px}.daily-tile span{font-size:11px;line-height:1.35}.daily-tile[data-state=claimed]{opacity:.6;background:#293c2c}.daily-tile[data-state=today]{border:2px solid #ffcf72;background:#654527}.daily-tail{padding:12px;border:1px solid #8b6848;border-radius:12px}.daily-queue:empty{display:none}.daily-queue{padding:12px;background:#403126;border-radius:12px;margin:12px 0}
    @media(max-width:560px){#daily-dialog{padding:16px}.daily-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.daily-button{top:10px;right:10px;font-size:11px;padding:8px 10px}.daily-reward{font-size:21px}}
  `;document.head.appendChild(style);
  const dialog=document.createElement('dialog');dialog.id='daily-dialog';dialog.setAttribute('aria-labelledby','daily-title');
  dialog.innerHTML=`<div class="daily-heading"><h2 id="daily-title">Daily Rewards</h2><button class="btn ghost small" type="button" data-close>Close</button></div><p class="daily-rules">Play 3 active minutes for each reward. Claim again after 22 hours. More than 48 hours between claims resets your streak.</p><section class="daily-hero"><div class="daily-day" data-day></div><h3 class="daily-reward" data-reward></h3><progress class="daily-progress" max="180000" value="0" aria-label="Active play toward this reward"></progress><p data-progress></p><p data-time></p><div class="daily-actions"><button type="button" class="btn primary" data-claim disabled>Loading…</button><button type="button" class="btn ghost small" data-refresh>Refresh</button></div></section><p class="daily-status" role="status" aria-live="polite" data-status></p><section class="daily-queue" data-queue></section><h3>Your reward track</h3><div class="daily-grid" data-grid></div><p class="daily-tail">Day 31 and beyond: <strong>1,500 diamonds</strong> for every daily claim. Keep claiming within 48 hours to continue.</p><p class="daily-rules">Only time in a run with the game visible and focused counts. Playtime can add up across visits. Free potions stay in your inventory until you use them.</p>`;
  document.body.appendChild(dialog);
  const el=selector=>dialog.querySelector(selector),claimButton=el('[data-claim]');
  let current=null,receivedAt=0,flight=false,error='',notice='',retryAt=0,sessionId=crypto.randomUUID(),lastBeat=-Infinity,wasActive=false,lastSentActive=false;
  const clock=()=>current?current.serverNow+performance.now()-receivedAt:0;
  const active=()=>!document.hidden&&document.hasFocus()&&!dialog.open&&game.snapshot().active;
  const remaining=ms=>{const seconds=Math.max(0,Math.ceil(ms/1000)),hours=Math.floor(seconds/3600),minutes=Math.floor(seconds%3600/60);return hours?`${hours}h ${minutes}m`:`${minutes}:${String(seconds%60).padStart(2,'0')}`;};
  function label(reward){const parts=[];if(reward.diamonds)parts.push(`${reward.diamonds.toLocaleString()} diamonds`);if(reward.bento)parts.push('1 ready Bento Box');if(reward.pack)parts.push(`${reward.quantity} ${reward.pack[0].toUpperCase()+reward.pack.slice(1)} ${reward.quantity===1?'Pack':'Packs'}`);if(reward.potion)parts.push(`1 ${{gold:'Gold',rainbow:'Rainbow',shadow:'Shadow'}[reward.potion]} Potion`);return parts.join(' + ');}
  function accept(value){current=value;receivedAt=performance.now();error='';retryAt=0;render();}
  async function request(body){
    const token=await window.Clerk?.session?.getToken();if(!local&&!token)throw Error('Sign in to collect daily rewards.');
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
    try{const response=await fetch(url,{method:body?'POST':'GET',cache:'no-store',credentials:'same-origin',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:controller.signal});
      let value;try{value=await response.json();}catch{throw Error('Daily rewards are temporarily unavailable. Try again.');}if(!response.ok)throw Error(value.error||'Daily rewards are temporarily unavailable.');return value;
    }finally{clearTimeout(timer);}
  }
  async function durable(){
    if(!window.FoodArcadeCloud)return;
    for(let attempt=0;attempt<5;attempt++){
      await window.FoodArcadeCloud.flush();const storage=window.FoodArcadeStorage;
      if(storage){try{if(JSON.parse(storage.rawGet(storage.namespace+'cloud-sync')||'null')?.dirty===false)return;}catch{}}
      await new Promise(resolve=>setTimeout(resolve,400));
    }
    throw Error('Your reward is saved on this device. Reopen Daily Rewards to finish syncing.');
  }
  async function recover(){
    for(const receipt of current?.pending||[]){
      game.receive(receipt,current.account);await durable();
      accept(await request({action:'acknowledge',receiptId:receipt.id}));
      try{sessionStorage.removeItem('eatAFoodDailyClaim');}catch{}
    }
  }
  async function sync(body){
    if(flight)return;flight=true;render();
    try{
      const value=await request(body);accept(value.status||value);
      if(value.receipt){notice=`Day ${value.receipt.day} collected: ${label(value.receipt.reward)}.`;}
      await recover();
    }catch(reason){error=reason.name==='AbortError'?'Connection timed out. Your reward stays saved. Try again.':reason.message;retryAt=performance.now()+15000;}
    finally{flight=false;render();}
  }
  function render(){
    const now=clock(),wait=current?Math.max(0,current.availableAt-now):0,confirmed=current?.activeMs||0;
    const predicted=current&&active()&&lastSentActive?Math.min(10000,Math.max(0,performance.now()-receivedAt)):0;
    const played=Math.min(rules.ACTIVE_MS,confirmed+predicted),ready=!!current&&!wait&&confirmed>=rules.ACTIVE_MS&&!current.pending.length;
    button.textContent='🎁 Daily Rewards'+(ready?' · Ready':'');button.dataset.ready=String(ready);
    el('[data-day]').textContent=current?`Day ${current.day}`:'Your daily reward';
    el('[data-reward]').textContent=current?label(current.reward):'Connecting…';
    el('progress').value=played;
    el('[data-progress]').textContent=confirmed>=rules.ACTIVE_MS?'3 minutes complete!':played>=rules.ACTIVE_MS?'Confirming your playtime…':`Play ${remaining(rules.ACTIVE_MS-played)} more in a run.`;
    el('[data-time]').textContent=!current?'':wait?`Next claim in ${remaining(wait)} · Streak resets in ${remaining(current.expiresAt-now)}`:current.expiresAt?`Claim window open · Streak resets in ${remaining(current.expiresAt-now)}`:'Your first reward is available after 3 active minutes.';
    claimButton.disabled=flight||!ready;claimButton.textContent=flight?'Saving…':ready?'Claim reward':wait?'Counting down':'Play 3 minutes to unlock';
    el('[data-refresh]').disabled=flight;el('[data-status]').textContent=error||notice;
    if(current){const key=current.day+':'+current.lastClaimAt;if(el('[data-grid]').dataset.key!==key){el('[data-grid]').dataset.key=key;el('[data-grid]').innerHTML=current.schedule.map((reward,index)=>`<div class="daily-tile" data-state="${index+1<current.day?'claimed':index+1===current.day?'today':'later'}"><strong>${index+1<current.day?'✓ ':''}Day ${index+1}</strong><span>${label(reward)}</span></div>`).join('');}}
    const saved=game.snapshot();const queue=el('[data-queue]');const queueKey=[saved.queuedBentos,saved.packs,saved.running,flight].join(':');if(queue.dataset.key===queueKey)return;queue.dataset.key=queueKey;queue.replaceChildren();
    if(saved.queuedBentos){const p=document.createElement('p');p.textContent=`${saved.queuedBentos} free Bento Box waiting for inventory space. It will arrive ready to open.`;queue.appendChild(p);}
    if(saved.packs){const open=document.createElement('button');open.className='btn ghost small';open.type='button';open.textContent=`Open free packs (${saved.packs})`;open.disabled=saved.running||flight;open.addEventListener('click',()=>{dialog.close();try{game.openPacks();}catch(reason){error=reason.message;dialog.showModal();render();}});queue.appendChild(open);if(saved.running){const p=document.createElement('p');p.textContent='End your run to open your free packs.';queue.appendChild(p);}}
  }
  button.addEventListener('click',()=>{game.clearControls();dialog.showModal();render();sync();});
  el('[data-close]').addEventListener('click',()=>dialog.close());
  el('[data-refresh]').addEventListener('click',()=>sync());
  claimButton.addEventListener('click',()=>{
    if(claimButton.disabled)return;let saved;try{saved=JSON.parse(sessionStorage.getItem('eatAFoodDailyClaim')||'null');}catch{}
    if(saved?.account!==current.account||saved?.day!==current.day)saved={account:current.account,day:current.day,id:crypto.randomUUID()};
    try{sessionStorage.setItem('eatAFoodDailyClaim',JSON.stringify(saved));}catch{}
    sync({action:'claim',requestId:saved.id});
  });
  function tick(){
    const playing=active();
    if(!playing&&wasActive){const previous=sessionId;sessionId=crypto.randomUUID();lastSentActive=false;if(!flight&&current)sync({action:'heartbeat',sessionId:previous,active:false});}
    if(playing&&!wasActive)lastBeat=-Infinity;
    wasActive=playing;
    if(!flight&&performance.now()>=retryAt){
      if(!current||current.expiresAt!==null&&clock()>current.expiresAt)sync();
      else if(playing&&current.activeMs<rules.ACTIVE_MS&&performance.now()-lastBeat>=8000){lastBeat=performance.now();lastSentActive=true;sync({action:'heartbeat',sessionId,active:true});}
    }
    render();
  }
  window.GameDailyRewards={isOpen:()=>dialog.open};
  setInterval(tick,1000);document.addEventListener('visibilitychange',tick);window.addEventListener('blur',tick);window.addEventListener('focus',tick);
  sync();
})();
