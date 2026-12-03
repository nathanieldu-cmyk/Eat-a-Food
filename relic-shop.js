(() => {
  const api=location.hostname==='localhost'||location.hostname==='127.0.0.1'?'/api/relic-shop':'https://eat-a-food-eta.vercel.app/api/relic-shop';
  const listeners=new Set();let current=null,receivedAt=0,loading=null,busy=false,error='',receiver=null,canPurchase=null,recovering=false,retryAt=0;
  const memoryNow=()=>performance.now();
  const serverNow=()=>current?current.serverNow+memoryNow()-receivedAt:Date.now();
  const pendingKey='eatAFoodPendingRelicPurchase';
  function notify(){for(const listener of listeners)listener();}
  function accept(value){current=value;receivedAt=memoryNow();error='';retryAt=0;notify();}
  async function request(body) {
    const token=await window.Clerk?.session?.getToken();if(!token)throw Error('Sign in to load your shop.');
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
    try{
      const response=await fetch(api,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{cache:'no-store'}),signal:controller.signal});
      const value=await response.json();if(!response.ok)throw Error(value.error||'The shop is temporarily unavailable.');return value;
    }finally{clearTimeout(timer);}
  }
  async function durable() {
    if(!window.FoodArcadeCloud)return;
    for(let attempt=0;attempt<5;attempt++){
      await window.FoodArcadeCloud.flush();
      const storage=window.FoodArcadeStorage;
      if(storage){try{const meta=JSON.parse(storage.rawGet(storage.namespace+'cloud-sync')||'null');if(meta?.dirty===false)return;}catch{}}
      await new Promise(resolve=>setTimeout(resolve,400));
    }
    throw Error('Your purchase is saved on this device and is waiting to sync. Reopen the shop to finish.');
  }
  async function deliver(receipt) {
    if(!receiver)throw Error('The shop is still loading.');
    const result=await receiver(receipt);await durable();
    try{const body=JSON.parse(sessionStorage.getItem(pendingKey)||'null');if(body?.requestId===receipt.id)remember(null);}catch{}
    accept(await request({action:'acknowledge',receiptId:receipt.id}));return result;
  }
  async function recoverPending() {
    if(recovering||busy||!receiver||!current?.pending?.length)return;
    recovering=true;notify();
    try{for(const receipt of [...current.pending]){await deliver(receipt);try{const pending=JSON.parse(sessionStorage.getItem(pendingKey)||'null');if(pending?.requestId===receipt.id)remember(null);}catch{}}}
    finally{recovering=false;notify();}
  }
  async function refresh() {
    if(loading)return loading;
    loading=(async()=>{
      try{accept(await request());await recoverPending();return current;}
      catch(reason){error=reason.message;retryAt=memoryNow()+15000;notify();throw reason;}
      finally{loading=null;}
    })();return loading;
  }
  function remember(body){try{if(body)sessionStorage.setItem(pendingKey,JSON.stringify(body));else sessionStorage.removeItem(pendingKey);}catch{}}
  async function purchase(packId,quantity) {
    if(busy||recovering)throw Error('Finish your current purchase first.');
    if(!current||serverNow()>=current.nextRestockAt||current.pending?.length)await refresh();
    if(busy||recovering)throw Error('Finish your current purchase first.');
    if(canPurchase&&!canPurchase(packId,quantity))throw Error('You cannot buy this pack right now. Check your diamonds and finish your run.');
    const row=current?.packs.find(pack=>pack.id===packId);
    if(!row||row.remaining<quantity)throw Error('Not enough packs remain in this restock.');
    busy=true;error='';notify();
    let body;try{body=JSON.parse(sessionStorage.getItem(pendingKey)||'null');}catch{}
    if(!body||body.slot!==current.slot||body.packId!==packId||body.quantity!==quantity)body={action:'purchase',requestId:crypto.randomUUID(),slot:current.slot,packId,quantity};
    remember(body);
    try{
      const value=await request(body);accept(value.shop);
      const result=await deliver(value.receipt);remember(null);return result;
    }catch(reason){error=reason.message;retryAt=memoryNow()+15000;notify();throw reason;}
    finally{busy=false;notify();}
  }
  function snapshot(){return {shop:current,busy:busy||recovering,error,serverNow:serverNow()};}
  window.GameRelicShop={refresh,purchase,snapshot,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},setReceiver(fn,allowed){receiver=fn;canPurchase=allowed;}};
  setInterval(()=>{
    const timer=document.getElementById('relic-restock-countdown');
    if(timer){const remaining=current?Math.max(0,Math.ceil((current.nextRestockAt-serverNow())/1000)):null;timer.textContent=remaining===null?(error?'Shop unavailable. Reopen to retry.':'Loading restock…'):remaining===0?(error?'Shop unavailable. Reopen to retry.':'Restocking…'):'Restocks in '+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');}
    if(current&&serverNow()>=current.nextRestockAt&&!document.hidden&&!loading&&!busy&&!recovering&&memoryNow()>=retryAt)refresh().catch(()=>{});
  },1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&current)refresh().catch(()=>{});});
})();
