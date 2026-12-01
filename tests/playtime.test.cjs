const {test}=require('node:test');
const assert=require('node:assert/strict');
const {setup,core}=require('./helpers/playtime.cjs');
test('player time accumulates across browsers and survives a function restart',async()=>{
  const g=await setup(),a=await g.browser(),b=await g.browser();g.advance(60000);
  const results=await Promise.all([a.post({action:'heartbeat',seq:1,intervals:[[0,60000]]}),b.post({action:'heartbeat',seq:1,intervals:[[0,60000]]})]);
  results.forEach(r=>assert.equal(r.status,200));assert.equal((await g.stats()).totalMs,120000);
  g.restart();assert.equal((await g.stats()).totalMs,120000);assert.equal((await g.stats()).totalHours,1/30);
});
test('overlapping tabs, duplicates and out-of-order batches count each browser’s time only once',async()=>{
  const g=await setup(),a=await g.browser(),b=await g.browser(a.cookie);g.advance(60000);
  const first={action:'heartbeat',seq:1,intervals:[[0,30000]]};
  await a.post(first);await a.post(first);
  await b.post({action:'heartbeat',seq:3,intervals:[[20000,60000]]});
  await a.post({action:'heartbeat',seq:2,intervals:[[30000,50000]]});
  assert.equal((await g.stats()).totalMs,60000);
});
test('owner-device exclusion removes its entire contribution without affecting other players',async()=>{
  const g=await setup(),owner=await g.browser(),other=await g.browser();g.advance(60000);
  await owner.post({action:'heartbeat',seq:1,intervals:[[0,60000]]});await other.post({action:'heartbeat',seq:1,intervals:[[0,30000]]});
  assert.equal((await g.stats()).totalMs,90000);
  assert.equal((await owner.post({action:'preference',included:false})).status,200);
  assert.equal((await g.stats()).totalMs,30000);
  const reopened=await g.browser(owner.cookie);assert.equal(reopened.session.included,false);
  g.advance(60000);await owner.post({action:'heartbeat',seq:2,intervals:[[60000,120000]]});assert.equal((await g.stats()).totalMs,30000);
});
test('the server rejects unsigned sessions, cross-site writes and invalid durations',async()=>{
  const g=await setup(),a=await g.browser();g.advance(1000);
  assert.equal((await a.post({action:'heartbeat',seq:1,intervals:[[0,1000]]},'https://other.test')).status,403);
  assert.equal((await a.post({action:'heartbeat',seq:1,intervals:[[0,1000]],token:'forged'})).status,401);
  for(const intervals of [[[0,120001]],[[-1,20]],[[10,2]],[[1.5,2]],[[0,Infinity]]]) assert.equal((await a.post({action:'heartbeat',seq:1,intervals})).status,400);
  assert.equal((await g.stats()).totalMs,0);
});
test('future intervals cannot create hours and expired sessions cannot record time',async()=>{
  const g=await setup(),a=await g.browser();g.advance(1000);
  await a.post({action:'heartbeat',seq:1,intervals:[[0,120000]]});assert.equal((await g.stats()).totalMs,1000);
  g.advance(86400000);assert.equal((await a.post({action:'heartbeat',seq:2,intervals:[[0,1000]]})).status,401);
  assert.equal((await g.stats()).totalMs,1000);
});
test('replayed old intervals remain harmless after recent interval history is pruned',async()=>{
  const g=await setup(),a=await g.browser();g.advance(60000);
  const first={action:'heartbeat',seq:1,intervals:[[0,60000]]};await a.post(first);
  g.advance(700000);await a.post({action:'heartbeat',seq:2,intervals:[[700000,760000]]});
  const before=(await g.stats()).totalMs;await a.post(first);assert.equal((await g.stats()).totalMs,before);
});
test('storage failures return unavailable rather than inventing a zero-hour total',async()=>{
  const {createPlaytimeHandler}=await core;
  const handle=createPlaytimeHandler({store:{started:async()=>{throw Error('offline');},records:async()=>[]},secret:'test-only-'.repeat(5),reportKey:'test-report'});
  assert.equal((await handle(new Request('https://game.test/api/playtime?action=stats',{headers:{authorization:'Bearer test-report'}}))).status,503);
});
