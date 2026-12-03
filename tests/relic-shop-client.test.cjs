const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {setupShop}=require('./helpers/relic-shop.cjs');
const plain=value=>JSON.parse(JSON.stringify(value));
async function boot(options={}){
 const backend=options.backend||await setupShop(),events={},timers=new Map(),storage=options.storage||new Map(),elements=new Map();let clock=0,dirty=false,cloudSave=options.cloudSave||null,saveCount=0;
 const network={dropPurchase:false,dropAck:false,offline:false},requests=[];
 const save=options.save||{diamonds:1000000};
 const window={Clerk:{session:{getToken:async()=> 'alice'}},FoodArcadeStorage:{namespace:'test:',rawGet:()=>JSON.stringify({dirty})},FoodArcadeCloud:{async flush(){if(network.offline)return;cloudSave=plain(save);dirty=false;}}};
 const document={hidden:false,getElementById(id){if(!elements.has(id))elements.set(id,{textContent:''});return elements.get(id);},addEventListener(name,fn){events[name]=fn;}};
 const context={window,document,location:{hostname:'localhost'},performance:{now:()=>clock},Date,crypto:require('node:crypto').webcrypto,AbortController,setTimeout,clearTimeout,setInterval(fn,ms){timers.set(ms,fn);},sessionStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)},fetch:async(url,input={})=>{
  if(network.offline)throw Error('offline');const body=input.body?JSON.parse(input.body):null;requests.push(body||{action:'read'});
  const response=await backend.request('alice',body);
  if((network.dropPurchase&&body?.action==='purchase')||(network.dropAck&&body?.action==='acknowledge')){network.dropPurchase=false;network.dropAck=false;throw Error('connection lost');}
  return response;
 }};
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../relics.js'),'utf8'),context);const relics=window.GameRelics;
 save.relics=options.save?relics.normalize(save.relics):relics.emptySave();
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../relic-shop.js'),'utf8'),context);const shop=window.GameRelicShop;
 shop.setReceiver(receipt=>{const result=relics.applyPurchaseReceipt(save,receipt);saveCount++;dirty=true;return result;},(id,quantity)=>{const pack=relics.packs.find(pack=>pack.id===id);return !!pack&&save.diamonds>=pack.price*quantity;});
 return {backend,shop,save,relics,network,requests,storage,elements,events,get cloudSave(){return cloudSave;},saveCount:()=>saveCount,async tick(ms=1000){clock+=ms;backend.advance(ms);timers.get(1000)();await new Promise(resolve=>setImmediate(resolve));}};
}
test('stock, remaining quantities and countdown are based on the server window',async()=>{
 const g=await boot();await g.shop.refresh();await g.tick();assert.equal(g.elements.get('relic-restock-countdown').textContent,'Restocks in 4:59');
 const common=g.shop.snapshot().shop.packs.find(pack=>pack.id==='common'),before=common.remaining;await g.shop.purchase('common',1);
 assert.equal(g.shop.snapshot().shop.packs.find(pack=>pack.id==='common').remaining,before-1);assert.equal(g.save.diamonds,999750);assert.equal(Object.values(g.save.relics.items).reduce((a,b)=>a+b,0),3);
 assert.equal(g.cloudSave.diamonds,g.save.diamonds);assert.equal((await g.backend.service.read('alice')).pending.length,0);assert.equal(g.storage.size,0);
});
test('refreshing and switching devices keep used stock while every other account has its own allowance',async()=>{
 const a=await boot();await a.shop.refresh();const before=a.shop.snapshot().shop.packs.find(pack=>pack.id==='common').remaining;await a.shop.purchase('common',1);
 const b=await boot({backend:a.backend,save:plain(a.cloudSave)});await b.shop.refresh();assert.equal(b.shop.snapshot().shop.packs.find(pack=>pack.id==='common').remaining,before-1);assert.equal(b.save.diamonds,999750);
 assert.equal((await a.backend.service.read('bob')).packs.find(pack=>pack.id==='common').remaining,before);
});
test('a lost purchase response is recovered without a second stock charge or duplicated relics',async()=>{
 const g=await boot();await g.shop.refresh();const before=g.shop.snapshot().shop.packs.find(pack=>pack.id==='common').remaining;g.network.dropPurchase=true;
 await assert.rejects(g.shop.purchase('common',1),/connection lost/);assert.equal(g.save.diamonds,1000000);
 await g.shop.refresh();assert.equal(g.save.diamonds,999750);assert.equal(g.save.relics.items['common:spoon'],3);assert.equal(g.shop.snapshot().shop.packs.find(pack=>pack.id==='common').remaining,before-1);assert.equal(g.storage.size,0);
 await g.shop.purchase('common',1);assert.equal(g.save.diamonds,999500);assert.equal(g.save.relics.items['common:spoon'],6);assert.equal(g.shop.snapshot().shop.packs.find(pack=>pack.id==='common').remaining,before-2);
});
test('a lost acknowledgement never recharges a saved receipt and does not trap the next purchase',async()=>{
 const g=await boot();await g.shop.refresh();g.network.dropAck=true;await assert.rejects(g.shop.purchase('common',1),/connection lost/);
 assert.equal(g.save.diamonds,999750);await g.shop.refresh();await g.shop.purchase('common',1);assert.equal(g.save.diamonds,999500);assert.equal(g.save.relics.items['common:spoon'],6);
});
test('unavailable shops fail closed and never spend currency or create rewards',async()=>{
 const g=await boot();g.network.offline=true;await assert.rejects(g.shop.refresh(),/offline/);await assert.rejects(g.shop.purchase('common',1));
 assert.equal(g.save.diamonds,1000000);assert.equal(Object.keys(g.save.relics.items).length,0);assert.equal(g.shop.snapshot().shop,null);
});
test('insufficient balance rejects a purchase before asking the server to reserve stock',async()=>{
 const g=await boot();await g.shop.refresh();g.save.diamonds=0;const n=g.requests.length;await assert.rejects(g.shop.purchase('common',1),/Check your diamonds/);assert.equal(g.requests.length,n);
});
test('pending rewards survive a reload into a new device and are acknowledged only after saving',async()=>{
 const first=await boot();await first.shop.refresh();first.network.dropPurchase=true;await assert.rejects(first.shop.purchase('common',1));
 const second=await boot({backend:first.backend});await second.shop.refresh();assert.equal(second.save.diamonds,999750);assert.equal(second.cloudSave.relics.items['common:spoon'],3);assert.equal((await first.backend.service.read('alice')).pending.length,0);
});

test('the countdown automatically fetches the next shared restock and replaces leftovers',async()=>{
 const g=await boot();await g.shop.refresh();const slot=g.shop.snapshot().shop.slot;
 await g.tick(300000);assert.equal(g.shop.snapshot().shop.slot,slot+1);
 assert.deepEqual(plain(g.shop.snapshot().shop.packs),plain((await g.backend.service.read('bob')).packs));
 await g.tick();assert.equal(g.elements.get('relic-restock-countdown').textContent,'Restocks in 4:59');
});
