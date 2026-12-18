const {test}=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {setupShop,core}=require('./helpers/relic-shop.cjs');
const loadRelics=()=>{const window={};vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../relics.js'),'utf8'),{window,Math});return window.GameRelics;};
const plain=value=>JSON.parse(JSON.stringify(value));
test('restock specs and every server reward table match the actual six game packs',async()=>{
 const {shopPacks,normalFamilies,secretFamilies}=await core,a=loadRelics();
 assert.deepEqual(shopPacks.map(({id,chance,min,max})=>({id,chance,min,max})),[
 {id:'common',chance:100,min:3,max:10},{id:'uncommon',chance:80,min:2,max:8},{id:'rare',chance:60,min:1,max:5},{id:'epic',chance:40,min:1,max:3},{id:'legendary',chance:15,min:1,max:2},{id:'mythic',chance:5,min:1,max:1}]);
 for(const server of shopPacks){const client=a.packs.find(row=>row.id===server.id);assert.equal(client.price,server.price);assert.deepEqual(Object.fromEntries(client.odds.map(row=>[row.rarity,row.weight])),server.odds);}
 assert.deepEqual(plain(a.definitions.filter(row=>!row.rarities).map(row=>[row.id,row.weight])),normalFamilies);
 assert.deepEqual(plain(a.definitions.filter(row=>row.rarities).map(row=>[row.id,row.weight])),secretFamilies);
});
test('each extra pack has half the quantity weight of the previous amount',async()=>{
 const {weightedQuantity}=await core;
 for(const [min,max]of [[3,10],[2,8],[1,5],[1,3],[1,2],[1,1]]){
  const total=2**(max-min+1)-1,counts={};for(let i=0;i<total;i++){const count=weightedQuantity(min,max,(i+.5)/total);counts[count]=(counts[count]||0)+1;}
  for(let count=min;count<=max;count++)assert.equal(counts[count],2**(max-count));
 }
});
test('all accounts see identical quantities; rolls are stable across requests and service restarts',async()=>{
 const g=await setupShop(),a=await g.service.read('alice'),b=await g.service.read('bob');assert.deepEqual(a.packs,b.packs);assert.equal(a.nextRestockAt-g.now(),300000);
 g.restart();assert.deepEqual((await g.service.read('alice')).packs,a.packs);
 const {stockForSlot}=await core;assert.notDeepEqual(stockForSlot(g.secret,a.slot),stockForSlot(g.secret,a.slot+1));
});
test('presence frequencies follow the requested independent chances across many fixed windows',async()=>{
 const {stockForSlot,shopPacks}=await core,counts=Object.fromEntries(shopPacks.map(pack=>[pack.id,0]));
 for(let slot=0;slot<10000;slot++){const stock=stockForSlot('fixed-test-seed',slot);for(const pack of shopPacks){const n=stock[pack.id];if(n)counts[pack.id]++;assert.ok(n===0||(n>=pack.min&&n<=pack.max));}}
 for(const pack of shopPacks)assert.ok(Math.abs(counts[pack.id]/100-pack.chance)<2,pack.id);
});
test('personal purchases survive refreshes, new devices, and service restarts without affecting others',async()=>{
 const g=await setupShop(),start=await g.service.read('alice');const input={slot:start.slot,packId:'common',quantity:1,requestId:randomUUID()};
 const bought=await g.service.purchase('alice',input),row=result=>result.packs.find(p=>p.id==='common');
 assert.equal(row(bought.shop).remaining,row(start).remaining-1);assert.equal(row(await g.service.read('bob')).remaining,row(start).remaining);
 g.restart();assert.equal(row(await g.service.read('alice')).remaining,row(start).remaining-1);
 assert.equal((await g.service.read('alice')).pending[0].id,input.requestId);
});
test('duplicate purchase requests return identical rewards without consuming more stock',async()=>{
 const g=await setupShop(),start=await g.service.read('alice'),input={slot:start.slot,packId:'common',quantity:1,requestId:randomUUID()};
 const first=await g.service.purchase('alice',input),rolls=g.rolls(),second=await g.service.purchase('alice',input);assert.deepEqual(first,second);assert.equal(g.rolls(),rolls);
 await assert.rejects(g.service.purchase('alice',{...input,quantity:3}),/does not match/);
 await g.service.acknowledge('alice',input.requestId);assert.equal((await g.service.read('alice')).pending.length,0);
 assert.deepEqual((await g.service.purchase('alice',input)).receipt,first.receipt);
});
test('simultaneous devices cannot overspend the final pack or create negative remaining stock',async()=>{
 const g=await setupShop(),start=await g.service.read('alice'),n=start.packs.find(row=>row.id==='common').remaining;
 const results=await Promise.allSettled(Array.from({length:n+4},()=>g.service.purchase('alice',{slot:start.slot,packId:'common',quantity:1,requestId:randomUUID()})));
 assert.equal(results.filter(row=>row.status==='fulfilled').length,n);assert.equal((await g.service.read('alice')).packs.find(row=>row.id==='common').remaining,0);
});
test('new five-minute windows replace leftovers and reject stale purchase quotes',async()=>{
 const g=await setupShop(),old=await g.service.read('alice');await g.service.purchase('alice',{slot:old.slot,packId:'common',quantity:1,requestId:randomUUID()});
 g.advance(300000);const current=await g.service.read('alice'),other=await g.service.read('bob');assert.equal(current.slot,old.slot+1);assert.deepEqual(current.packs,other.packs);
 await assert.rejects(g.service.purchase('alice',{slot:old.slot,packId:'common',quantity:1,requestId:randomUUID()}),/shop restocked/);
 assert.equal(current.pending.length,1,'uncollected rewards survive a restock');
});
test('not-stocked packs and Buy 3 requests with fewer than three remaining never charge stock',async()=>{
 const g=await setupShop();let start=await g.service.read('alice');
 while(start.packs.find(row=>row.id==='mythic').stock){g.advance(300000);start=await g.service.read('alice');}
 await assert.rejects(g.service.purchase('alice',{slot:start.slot,packId:'mythic',quantity:1,requestId:randomUUID()}),/Not enough/);
 const n=start.packs.find(row=>row.id==='common').stock;for(let i=0;i<n-2;i++)await g.service.purchase('alice',{slot:start.slot,packId:'common',quantity:1,requestId:randomUUID()});
 await assert.rejects(g.service.purchase('alice',{slot:start.slot,packId:'common',quantity:3,requestId:randomUUID()}),/Not enough/);
 assert.equal((await g.service.read('alice')).packs.find(row=>row.id==='common').remaining,2);
});
test('Mythic reward boundaries give exactly 97% Mythic and 3% Secret, with three independent rewards',async()=>{
 const {rollPacks,shopPacks}=await core,pack=shopPacks.find(row=>row.id==='mythic');
 for(const [roll,rarity]of [[0,'mythic'],[9699,'mythic'],[9700,'secret'],[9999,'secret']]){let calls=0;const packs=rollPacks(pack,1,limit=>++calls%2?roll:0);assert.equal(calls,6);assert.equal(packs.length,1);assert.equal(packs[0].length,3);assert.ok(packs[0].every(key=>key.startsWith(rarity+':')));}
});
test('a recovered receipt charges and grants exactly once, including after encrypted-save normalization',async()=>{
 const g=await setupShop(),a=loadRelics(),save={diamonds:1000,relics:a.emptySave()},start=await g.service.read('alice');
 const {receipt}=await g.service.purchase('alice',{slot:start.slot,packId:'common',quantity:1,requestId:randomUUID()});
 assert.equal(a.applyPurchaseReceipt(save,receipt).flat().length,3);assert.equal(save.diamonds,750);assert.equal(save.relics.items['common:spoon'],3);
 save.relics=a.normalize(plain(save.relics));assert.equal(a.applyPurchaseReceipt(save,receipt),null);assert.equal(save.diamonds,750);assert.equal(save.relics.items['common:spoon'],3);
 const broken={...receipt,id:randomUUID(),totalCost:0};assert.throws(()=>a.applyPurchaseReceipt(save,broken),/Invalid/);assert.equal(save.diamonds,750);
});
test('insufficient diamonds or malformed receipt results leave currency and inventory untouched',async()=>{
 const g=await setupShop(),a=loadRelics(),save={diamonds:0,relics:a.emptySave()},start=await g.service.read('alice');
 const {receipt}=await g.service.purchase('alice',{slot:start.slot,packId:'common',quantity:1,requestId:randomUUID()});const before=JSON.stringify(save);
 assert.throws(()=>a.applyPurchaseReceipt(save,receipt),/Not enough diamonds/);assert.equal(JSON.stringify(save),before);
 save.diamonds=1000;const invalid={...receipt,results:[['secret:dragon','secret:dragon','secret:dragon']]};assert.throws(()=>a.applyPurchaseReceipt(save,invalid),/Invalid/);assert.equal(save.diamonds,1000);
});
test('API authentication, origin checks, input limits, and server availability fail closed',async()=>{
 const g=await setupShop();assert.equal((await g.request(null)).status,401);assert.equal((await g.request('alice',null,'https://unrelated.test')).status,403);
 for(const origin of ['https://eat-a-food.vercel.app','https://eat-a-food-eta.vercel.app']){const r=await g.request('alice',null,origin);assert.equal(r.status,200);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);}
 const response=await g.request('alice');assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'private, no-store');assert.ok(!JSON.stringify(await response.json()).includes('alice'));
 assert.equal((await g.request('alice',{action:'purchase',requestId:'bad',slot:1,packId:'common',quantity:1})).status,400);
 assert.equal((await g.request('alice',{action:'unknown'})).status,400);
 const {createRelicShopHandler}=await core,unavailable=createRelicShopHandler({service:{read:async()=>{throw Error('offline');}},authenticate:async()=> 'alice'});
 assert.equal((await unavailable(new Request(g.url))).status,503);
});

test('Mythic purchases cost 100000 while older paid-price receipts remain recoverable exactly once',async()=>{
 const {shopPacks}=await core,a=loadRelics();assert.equal(shopPacks.find(pack=>pack.id==='mythic').price,100000);
 const old={id:randomUUID(),slot:1,packId:'mythic',quantity:1,totalCost:150000,results:[['mythic:spoon','mythic:fork','mythic:chili']]};
 const save={diamonds:150000,relics:a.emptySave()};assert.equal(a.applyPurchaseReceipt(save,old).flat().length,3);assert.equal(save.diamonds,0);
 save.relics=a.normalize(plain(save.relics));assert.equal(a.applyPurchaseReceipt(save,old),null);assert.equal(save.diamonds,0);
 const current={...old,id:randomUUID(),totalCost:100000};save.diamonds=100000;assert.equal(a.applyPurchaseReceipt(save,current).flat().length,3);assert.equal(save.diamonds,0);
});
