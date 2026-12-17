const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{randomUUID,createHash,createDecipheriv}=require('node:crypto'),fs=require('node:fs'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),rules=require('../daily-data.js');
const core=import(pathToFileURL(path.join(root,'lib/daily-rewards.mjs')).href);
async function setup(){
  let clock=1000000000,queue=Promise.resolve();const rows=new Map();
  const store={async read(key){return structuredClone(rows.get(key)||null);},async update(key,change){const task=queue.then(()=>{const next=change(structuredClone(rows.get(key)||null));if(next!==null)rows.set(key,structuredClone(next));return structuredClone(rows.get(key)||null);});queue=task.catch(()=>{});return task;}};
  const {createDailyService,createDailyHandler}=await core;
  let service=createDailyService({store,now:()=>clock,random:()=>0});
  const active=async(user='user_test',sessionId=randomUUID())=>{await service.heartbeat(user,{sessionId,active:true});for(let i=0;i<18;i++){clock+=10000;await service.heartbeat(user,{sessionId,active:true});}};
  const handler=createDailyHandler({service,authenticate:async request=>request.headers.get('authorization')?.replace('Bearer ','')||null});
  return {rows,store,get service(){return service;},active,advance:ms=>clock+=ms,now:()=>clock,handler,restart(){service=createDailyService({store,now:()=>clock,random:()=>0});}};
}
test('the exact thirty-day schedule, milestone contents and unlimited reward match the requested balance',()=>{
  assert.deepEqual(rules.schedule,[100,200,{bento:1},300,500,{pack:'common',quantity:3},700,800,{pack:'uncommon',quantity:1},1000,1150,1300,{potion:'gold'},1500,1700,1850,{pack:'rare',quantity:1},2000,2250,2500,{potion:'rainbow'},2750,3000,3250,{pack:'epic',quantity:1},3500,3650,3800,4000,{potion:'shadow',diamonds:2500}].map(value=>typeof value==='number'?{diamonds:value}:value));
  assert.deepEqual(rules.rewardFor(31),{diamonds:1500});assert.deepEqual(rules.rewardFor(400),{diamonds:1500});
});
test('first claim has no waiting period but needs three server-measured active minutes',async()=>{
  const g=await setup(),first=await g.service.read('user_test');assert.equal(first.day,1);assert.equal(first.availableAt,g.now());
  await assert.rejects(g.service.claim('user_test',{requestId:randomUUID()}),/three active/);
  const id=randomUUID();await g.service.heartbeat('user_test',{sessionId:id,active:true});g.advance(179999);
  const missed=await g.service.heartbeat('user_test',{sessionId:id,active:true});assert.equal(missed.activeMs,0);
  await g.active();const claimed=await g.service.claim('user_test',{requestId:randomUUID()});assert.equal(claimed.receipt.reward.diamonds,100);assert.equal(claimed.status.day,2);assert.equal(claimed.status.activeMs,0);
});
test('claim unlocks exactly at twenty-two hours and successful claims restart both timers and playtime',async()=>{
  const g=await setup();await g.active();const first=await g.service.claim('user_test',{requestId:randomUUID()});await g.service.acknowledge('user_test',first.receipt.id);
  await g.active();g.advance(rules.WAIT_MS-rules.ACTIVE_MS-1);
  await assert.rejects(g.service.claim('user_test',{requestId:randomUUID()}),/counting down/);g.advance(1);
  const second=await g.service.claim('user_test',{requestId:randomUUID()});assert.equal(second.receipt.day,2);assert.equal(second.receipt.reward.diamonds,200);assert.equal(second.status.availableAt,g.now()+rules.WAIT_MS);assert.equal(second.status.expiresAt,g.now()+rules.EXPIRE_MS);
});
test('forty-eight-hour boundary is inclusive and one millisecond later resets streak and active requirement',async()=>{
  for(const late of [false,true]){const g=await setup();await g.active();const first=await g.service.claim('user_test',{requestId:randomUUID()});await g.service.acknowledge('user_test',first.receipt.id);await g.active();g.advance(rules.EXPIRE_MS-rules.ACTIVE_MS+(late?1:0));
    const status=await g.service.read('user_test');assert.equal(status.day,late?1:2);assert.equal(status.activeMs,late?0:rules.ACTIVE_MS);
    if(late){await assert.rejects(g.service.claim('user_test',{requestId:randomUUID()}),/three active/);await g.active();}
    const next=await g.service.claim('user_test',{requestId:randomUUID()});assert.equal(next.receipt.day,late?1:2);assert.equal(next.receipt.sequence,2);
  }
});
test('logging in does not extend expiry and account progress survives new sessions, devices and service instances',async()=>{
  const g=await setup();await g.active();const first=await g.service.claim('user_test',{requestId:randomUUID()});await g.service.acknowledge('user_test',first.receipt.id);
  g.advance(40*3600000);const before=await g.service.read('user_test');g.restart();const after=await g.service.read('user_test');assert.equal(after.expiresAt,before.expiresAt);assert.equal(after.day,2);
  g.advance(9*3600000);assert.equal((await g.service.read('user_test')).day,1);assert.equal((await g.service.read('user_other')).day,1);
});
test('inactive observations, stale intervals and overlapping tabs cannot manufacture faster playtime',async()=>{
  const g=await setup(),a=randomUUID(),b=randomUUID();
  await g.service.heartbeat('user_test',{sessionId:a,active:false});g.advance(10000);assert.equal((await g.service.heartbeat('user_test',{sessionId:a,active:false})).activeMs,0);
  await g.service.heartbeat('user_test',{sessionId:a,active:true});await g.service.heartbeat('user_test',{sessionId:b,active:true});
  for(let i=0;i<9;i++){g.advance(10000);await Promise.all([g.service.heartbeat('user_test',{sessionId:a,active:true}),g.service.heartbeat('user_test',{sessionId:b,active:true})]);}
  assert.equal((await g.service.read('user_test')).activeMs,90000);
  const c=randomUUID();await g.service.heartbeat('user_test',{sessionId:c,active:true});g.advance(30000);assert.equal((await g.service.heartbeat('user_test',{sessionId:c,active:true})).activeMs,90000);
});
test('concurrent duplicate claims return one receipt; competing references cannot award twice',async()=>{
  const g=await setup();await g.active();const id=randomUUID();
  const replies=await Promise.all(Array.from({length:8},()=>g.service.claim('user_test',{requestId:id})));assert.ok(replies.every(row=>row.receipt.id===id&&row.receipt.sequence===1));
  await assert.rejects(g.service.claim('user_test',{requestId:randomUUID()}),/previous|saved reward/);
  await g.service.acknowledge('user_test',id);assert.equal((await g.service.claim('user_test',{requestId:id})).receipt.sequence,1);
});
test('all thirty days, free pack rolls and recurring days are stable and recoverable',async()=>{
  const g=await setup();for(let day=1;day<=32;day++){
    await g.active();const response=await g.service.claim('user_test',{requestId:randomUUID()});assert.equal(response.receipt.day,day);assert.deepEqual(response.receipt.reward,rules.rewardFor(day));
    if(response.receipt.reward.pack){assert.equal(response.receipt.results.length,response.receipt.reward.quantity);assert.ok(response.receipt.results.every(keys=>keys.length===3&&keys.every(key=>key===response.receipt.reward.pack+':spoon')));}
    g.restart();assert.equal((await g.service.read('user_test')).pending[0].id,response.receipt.id);await g.service.acknowledge('user_test',response.receipt.id);g.advance(rules.WAIT_MS);
  }
});
const relics=()=>{const c=vm.createContext({window:{},Math});vm.runInContext(fs.readFileSync(path.join(root,'relics.js'),'utf8'),c);return c.window.GameRelics;};
const account='a'.repeat(64),receipt=(day,sequence,extra={})=>({id:randomUUID(),account,day,sequence,reward:rules.rewardFor(day),...extra});
const save=()=>({diamonds:0,potions:{gold:0,rainbow:0,shadow:0},activePotions:{},bento:{ready:0,locked:0,readyTypes:[],lockedTypes:[]},relics:relics().emptySave(),dailyRewards:rules.empty()});
test('receipts survive reload without duplicate diamonds, potions or queued gifts',()=>{
  const s=save(),api=relics(),r=receipt(1,1);assert.equal(rules.applyReceipt(s,r,account,api),true);assert.equal(s.diamonds,100);
  s.dailyRewards=rules.normalize(JSON.parse(JSON.stringify(s.dailyRewards)),api);assert.equal(rules.applyReceipt(s,r,account,api),false);assert.equal(s.diamonds,100);
  assert.throws(()=>rules.applyReceipt(s,{...receipt(2,2),reward:{diamonds:999999}},account,api));
  assert.throws(()=>rules.applyReceipt(s,receipt(2,2),'b'.repeat(64),api));
  rules.applyReceipt(s,receipt(30,2),account,api);assert.equal(s.potions.shadow,1);assert.equal(s.diamonds,2600);assert.deepEqual(s.activePotions,{});
});
test('ready Bento safely waits behind a full inventory and fills the next free slot',()=>{
  const s=save();s.bento.locked=5;s.bento.lockedTypes=Array(5).fill('normal');rules.applyReceipt(s,receipt(3,1),account,relics());assert.equal(s.dailyRewards.bentos,1);assert.equal(s.bento.ready,0);
  s.bento.locked--;s.bento.lockedTypes.pop();assert.equal(rules.fillBentos(s),1);assert.equal(s.bento.ready,1);assert.equal(s.dailyRewards.bentos,0);assert.deepEqual(s.bento.readyTypes,['normal']);assert.equal(rules.fillBentos(s),0);
});
test('three free Common packs preserve nine rolled relics until opened and never charge diamonds',()=>{
  const s=save(),api=relics(),results=Array.from({length:3},()=>Array(3).fill('common:spoon'));
  rules.applyReceipt(s,receipt(6,1,{results}),account,api);assert.equal(s.dailyRewards.packs.length,1);assert.equal(s.relics.items['common:spoon']||0,0);
  s.dailyRewards=rules.normalize(JSON.parse(JSON.stringify(s.dailyRewards)),api);assert.deepEqual(rules.openPacks(s,api).results,results);assert.equal(s.relics.items['common:spoon'],9);assert.equal(s.diamonds,0);assert.equal(rules.openPacks(s,api),null);
});
test('handler requires account authentication, permitted origins and valid input',async()=>{
  const g=await setup(),make=(body,auth='user_test',origin='https://game.test')=>new Request('https://game.test'+rules.route,{method:body?'POST':'GET',headers:{...(auth?{Authorization:'Bearer '+auth}:{}),...(origin?{Origin:origin}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  assert.equal((await g.handler(make(null,''))).status,401);assert.equal((await g.handler(make(null,'user_test','https://evil.test'))).status,403);
  assert.equal((await g.handler(make({action:'claim',requestId:randomUUID()},'user_test',null))).status,403);
  assert.equal((await g.handler(make({action:'heartbeat',active:true,sessionId:'bad'}))).status,400);
  assert.equal((await g.handler(make({action:'claim',requestId:randomUUID()}))).status,409);
});
test('new API responses are encrypted authenticated bytes, including their numeric rules',async()=>{
  const {encodeDaily}=await import(pathToFileURL(path.join(root,'lib/daily-codec.mjs')).href),data=await encodeDaily({diamonds:1500,schedule:rules.schedule}).arrayBuffer(),bytes=Buffer.from(data);
  assert.ok(!bytes.includes(Buffer.from('diamonds')));const key=createHash('sha256').update('eaf-client-daily-v1').digest();
  const decode=value=>{const decipher=createDecipheriv('aes-256-gcm',key,value.subarray(0,12));decipher.setAuthTag(value.subarray(-16));return JSON.parse(Buffer.concat([decipher.update(value.subarray(12,-16)),decipher.final()]));};
  assert.equal(decode(bytes).diamonds,1500);bytes[15]^=1;assert.throws(()=>decode(bytes));
});

test('the actual game receiver saves atomically before delivery and remains idempotent after recovery',()=>{
  const source=fs.readFileSync(path.join(root,'game.js'),'utf8'),start=source.indexOf('  window.GameDailyBridge = {'),end=source.indexOf('\n  window.GameGiveaway =',start),s=save();let fail=true,written;
  const noop=()=>{},context={save:s,saveReloading:false,window:{GameDailyModel:rules,GameRelics:relics(),GameSfx:{play:noop}},
    writeSave:next=>{if(fail)throw Error('Storage unavailable');written=structuredClone(next);return true;},renderDiamonds:noop,renderPotionStatus:noop,shopModal:{classList:{contains:()=>true}}};
  vm.runInNewContext(source.slice(start,end),context);const claim=receipt(1,1);
  assert.throws(()=>context.window.GameDailyBridge.receive(claim,account),/Storage unavailable/);assert.equal(s.diamonds,0);assert.equal(s.dailyRewards.sequence,0);
  fail=false;assert.equal(context.window.GameDailyBridge.receive(claim,account),true);assert.equal(written.diamonds,100);assert.equal(s.diamonds,100);
  assert.equal(context.window.GameDailyBridge.receive(claim,account),false);assert.equal(s.diamonds,100);
});
