const {test}=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const clone=value=>structuredClone(value);
async function fixture(options={}) {
  const {createPostgresRelicShopStore}=await import('../lib/relic-shop-postgres.mjs');
  const rows=new Map();let reads=0,writes=0,clock=30000000;
  const sql={query:async(text,args=[])=>{
    await Promise.resolve();const [key,payload,imported,revision]=args;
    if(text.startsWith('SELECT revision')){reads++;return rows.has(key)?[clone(rows.get(key))]:[];}
    if(text.startsWith('INSERT')){if(rows.has(key))return [];rows.set(key,{revision:'1',value:JSON.parse(payload),legacy_imported:imported});writes++;return [{revision:'1'}];}
    if(text.startsWith('UPDATE')){const prior=rows.get(key);if(!prior||prior.revision!==revision)return [];const next=String(Number(prior.revision)+1);rows.set(key,{revision:next,value:JSON.parse(payload),legacy_imported:imported});writes++;return [{revision:next}];}
    return [];
  },transaction:async promises=>Promise.all(promises)};
  const make=()=>createPostgresRelicShopStore({sql,now:()=>clock,pause:async()=>{},...options});
  return {rows,make,get reads(){return reads;},get writes(){return writes;},advance(ms){clock+=ms;}};
}
test('Postgres shop persists across service instances and isolates account records',async()=>{
 const g=await fixture(),first=g.make();assert.equal(await first.read('alice'),null);
 await first.update('alice',()=>({purchased:{common:1},receipts:[]}));
 assert.deepEqual(await g.make().read('alice'),{purchased:{common:1},receipts:[]});assert.equal(await first.read('bob'),null);
 const before=g.writes;await first.update('alice',()=>null);assert.equal(g.writes,before);
});
test('conditional SQL writes prevent concurrent overselling and duplicated receipt delivery',async()=>{
 const g=await fixture(),{createRelicShopService}=await import('../lib/relic-shop.mjs');
 const service=()=>createRelicShopService({store:g.make(),secret:'same-test-secret',now:()=>30000000,random:()=>0});
 const view=await service().read('alice'),available=view.packs.find(pack=>pack.id==='common').remaining;
 const attempts=await Promise.allSettled(Array.from({length:available+3},()=>service().purchase('alice',{requestId:randomUUID(),slot:view.slot,packId:'common',quantity:1})));
 assert.equal(attempts.filter(result=>result.status==='fulfilled').length,available);
 const after=await service().read('alice');assert.equal(after.packs.find(pack=>pack.id==='common').remaining,0);assert.equal(after.pending.length,available);
 const input={requestId:randomUUID(),slot:view.slot,packId:'common',quantity:1};
 const [a,b]=await Promise.all([service().purchase('bob',input),service().purchase('bob',input)]);
 assert.deepEqual(a.receipt,b.receipt);assert.equal((await service().read('bob')).pending.length,1);
 await service().acknowledge('bob',input.requestId);assert.equal((await service().read('bob')).pending.length,0);
});
test('suspended archive remains untouched, then pending receipts merge without resetting current purchases',async()=>{
 let legacyReads=0;const oldReceipt={id:randomUUID(),acknowledged:false},newReceipt={id:randomUUID(),acknowledged:true};
 const g=await fixture({legacyResumeAt:30001000,legacy:{async read(){legacyReads++;return {slot:1,purchased:{common:3},receipts:[oldReceipt]};}}}),store=g.make();
 await store.update('alice',()=>({slot:100,purchased:{common:2},receipts:[newReceipt]}));assert.equal(legacyReads,0);
 g.advance(1000);const migrated=await store.read('alice');
 assert.equal(migrated.slot,100);assert.equal(migrated.purchased.common,2);assert.deepEqual(migrated.receipts,[oldReceipt,newReceipt]);
 await g.make().read('alice');assert.equal(legacyReads,1,'archive imports only once across instances');
});
test('a blocked archive cannot bring down Neon; unexpected archive failures remain visible',async()=>{
 let reads=0;const g=await fixture({legacy:{async read(){reads++;throw Error('Failed to fetch blob: 403 Forbidden');}}}),store=g.make();
 assert.equal(await store.read('alice'),null);await store.update('alice',()=>({slot:100,receipts:[]}));
 assert.equal((await store.read('alice')).slot,100);assert.equal(reads,1);
 const broken=await fixture({legacy:{async read(){throw Error('invalid archive data');}}});await assert.rejects(broken.make().read('alice'),/invalid archive/);
});
